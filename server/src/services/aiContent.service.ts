import { 
  DailyQuiz, 
  DailyMicroChallenge, 
  QuizQuestion, 
  DailyContentStatus 
} from '../../../shared/types';
import { AI_CONTENT_CONFIG } from '../config/aiContent.config';
import { dailyDb } from '../db/daily.database';
import { FALLBACK_GENRE_FIXTURES, getGenericFallbackFixture } from './dailyFallbackFixtures';

export class AIContentService {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.ANTHROPIC_API_KEY || '';
  }

  public getApiKey(): string {
    return this.apiKey || process.env.ANTHROPIC_API_KEY || '';
  }

  /**
   * Generates both Daily Quiz and Daily Micro-Challenge for a specific genre and date
   */
  public async generateDailyContentForGenre(
    genre: string, 
    dateStr: string = new Date().toISOString().slice(0, 10), 
    force = false
  ): Promise<{ quiz: DailyQuiz; challenge: DailyMicroChallenge }> {
    // 1. Check if already generated for this date and genre
    const existingQuiz = dailyDb.getTodayQuiz(genre, dateStr, true);
    const existingChallenge = dailyDb.getTodayChallenge(genre, dateStr, true);

    if (existingQuiz && existingChallenge && !force) {
      dailyDb.logGeneration({
        genre,
        contentType: 'BOTH',
        model: existingQuiz.model || 'cached',
        status: 'CACHED',
        tokensUsed: 0
      });
      return { quiz: existingQuiz, challenge: existingChallenge };
    }

    const settings = dailyDb.getSettings();
    if (settings.isPaused) {
      throw new Error('Daily AI content generation is currently paused by administrator.');
    }

    // 2. Fetch past 30 days of questions and challenges for deduplication
    const pastQuestions = dailyDb.getPastQuestions(genre, 30);
    const pastTitles = dailyDb.getPastChallengeTitles(genre, 30);

    const targetStatus: DailyContentStatus = settings.reviewMode === 'AUTO_PUBLISH' 
      ? 'AUTO_PUBLISHED' 
      : 'PENDING_REVIEW';

    // 3. Compute day-of-week rotation
    const dateObj = new Date(`${dateStr}T00:00:00Z`);
    const dayOfWeek = isNaN(dateObj.getDay()) ? 0 : dateObj.getDay();
    const rotation = AI_CONTENT_CONFIG.rotationSchedule[dayOfWeek] || AI_CONTENT_CONFIG.rotationSchedule[0];

    // 4. Generate Quiz
    let quiz: DailyQuiz;
    try {
      quiz = await this.generateQuizWithClaude(genre, dateStr, targetStatus, rotation, pastQuestions);
    } catch (err: any) {
      console.warn(`[AIContentService] Claude quiz generation failed for ${genre}:`, err.message);
      quiz = this.createFallbackQuiz(genre, dateStr, targetStatus, err.message);
    }

    // 5. Generate Micro-Challenge
    let challenge: DailyMicroChallenge;
    try {
      challenge = await this.generateChallengeWithClaude(genre, dateStr, targetStatus, pastTitles);
    } catch (err: any) {
      console.warn(`[AIContentService] Claude challenge generation failed for ${genre}:`, err.message);
      challenge = this.createFallbackChallenge(genre, dateStr, targetStatus, err.message);
    }

    // 6. Save both items in database
    dailyDb.saveQuiz(quiz);
    dailyDb.saveChallenge(challenge);

    return { quiz, challenge };
  }

  /**
   * Calls Anthropic Claude Messages API to generate 5 multiple-choice questions
   */
  private async generateQuizWithClaude(
    genre: string,
    dateStr: string,
    status: DailyContentStatus,
    rotation: { primaryCategories: string[]; primaryDifficulty: string },
    pastQuestions: Array<{ question: string; category: string }>
  ): Promise<DailyQuiz> {
    const key = this.getApiKey();
    if (!key) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not configured.');
    }

    const model = dailyDb.getSettings().claudeModel || AI_CONTENT_CONFIG.defaultModel;
    const negativeQuestions = pastQuestions.slice(0, 20).map(q => `- "${q.question}"`).join('\n');

    const promptUserMessage = `Generate an authentic, highly engaging 5-question Daily Quiz for the genre: "${genre}".
Target Date (UTC): ${dateStr}
Primary rotation categories for today: ${rotation.primaryCategories.join(', ')}
Primary difficulty target: ${rotation.primaryDifficulty}

Avoid repeating or closely paraphrasing any of these recent questions from the last 30 days:
${negativeQuestions || 'None recorded yet.'}

SPECIFIC JSON SCHEMA REQUIREMENTS:
Output JSON with a top-level key "questions", containing an array of exactly 5 question objects.
Each question object MUST strictly follow this schema:
{
  "question": "string (the question prompt)",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctAnswerIndex": integer between 0 and 3,
  "explanation": "string (educational context explaining why the answer is correct)",
  "difficulty": "Beginner" | "Intermediate" | "Advanced",
  "category": "raga/scale" | "instrument" | "theory" | "history and artists" | "lyrics and poetry" | "rhythm/taal",
  "sourceHint": "string (one-sentence reference to a treatise, Gharana, historic composer, or canon)"
}

Output ONLY the JSON object. Do not wrap in markdown quotes if possible, or use standard \`\`\`json markdown code blocks.`;

    // Attempt up to 2 retries
    let attempt = 0;
    let lastError = '';

    while (attempt < 2) {
      attempt++;
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model,
            max_tokens: AI_CONTENT_CONFIG.maxTokens,
            temperature: AI_CONTENT_CONFIG.temperature,
            system: AI_CONTENT_CONFIG.prompts.quizSystemPrompt,
            messages: [
              { role: 'user', content: promptUserMessage }
            ]
          })
        });

        if (!res.ok) {
          const errBody = await res.text();
          throw new Error(`Claude API HTTP ${res.status}: ${errBody}`);
        }

        const data: any = await res.json();
        const textContent = data.content?.[0]?.text || '';
        const parsed = this.cleanAndParseJson(textContent);

        if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length < 5) {
          throw new Error('Generated quiz response did not contain 5 questions.');
        }

        // Validate and sanitize each question
        const validatedQuestions: QuizQuestion[] = parsed.questions.slice(0, 5).map((q: any, idx: number) => {
          if (!q.question || !Array.isArray(q.options) || q.options.length !== 4) {
            throw new Error(`Question ${idx + 1} has invalid options or missing prompt.`);
          }
          const correctIdx = typeof q.correctAnswerIndex === 'number' && q.correctAnswerIndex >= 0 && q.correctAnswerIndex <= 3 
            ? q.correctAnswerIndex 
            : 0;

          return {
            id: `q-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`,
            question: String(q.question).trim(),
            options: [String(q.options[0]), String(q.options[1]), String(q.options[2]), String(q.options[3])],
            correctAnswerIndex: correctIdx,
            explanation: String(q.explanation || 'Authentic musical tradition fact.').trim(),
            difficulty: ['Beginner', 'Intermediate', 'Advanced'].includes(q.difficulty) ? q.difficulty : 'Intermediate',
            category: AI_CONTENT_CONFIG.categories.includes(q.category) ? q.category : 'theory',
            sourceHint: String(q.sourceHint || `${genre} tradition canon`).trim()
          };
        });

        // Moderation pass
        this.runModerationCheck(JSON.stringify(validatedQuestions));

        const tokenUsage = {
          promptTokens: data.usage?.input_tokens || 0,
          completionTokens: data.usage?.output_tokens || 0,
          totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
        };

        dailyDb.logGeneration({
          genre,
          contentType: 'QUIZ',
          model,
          status: 'SUCCESS',
          tokensUsed: tokenUsage.totalTokens
        });

        return {
          id: `quiz-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}`,
          date: dateStr,
          genre,
          status,
          model,
          generatedAt: new Date().toISOString(),
          questions: validatedQuestions,
          tokenUsage
        };
      } catch (err: any) {
        lastError = err.message;
        console.warn(`[AIContentService] Attempt ${attempt} failed for quiz (${genre}): ${err.message}`);
      }
    }

    throw new Error(`Failed to generate valid quiz after ${attempt} attempts: ${lastError}`);
  }

  /**
   * Calls Anthropic Claude Messages API to generate a Daily Micro-Challenge
   */
  private async generateChallengeWithClaude(
    genre: string,
    dateStr: string,
    status: DailyContentStatus,
    pastTitles: string[]
  ): Promise<DailyMicroChallenge> {
    const key = this.getApiKey();
    if (!key) {
      throw new Error('ANTHROPIC_API_KEY environment variable is not configured.');
    }

    const model = dailyDb.getSettings().claudeModel || AI_CONTENT_CONFIG.defaultModel;
    const negativeTitles = pastTitles.slice(0, 20).map(t => `- "${t}"`).join('\n');

    const promptUserMessage = `Generate an inspiring, bite-sized Daily Micro-Challenge for musicians in the genre: "${genre}".
Target Date (UTC): ${dateStr}

Do not repeat or copy any of these recent challenge titles from the last 30 days:
${negativeTitles || 'None recorded yet.'}

SPECIFIC JSON SCHEMA REQUIREMENTS:
Output JSON with this exact structure:
{
  "title": "string (catchy, inspiring title, 3-6 words)",
  "instructions": "string (clear 2-3 sentence creative prompt for singing, playing an instrument, or writing lyrics)",
  "constraints": {
    "durationMaxSec": 60,
    "language": "string or empty",
    "keyOrRaga": "string (specific scale, key, or raga if relevant)",
    "notes": "string (advice on tone, expression, or rhythm)"
  },
  "submissionType": "audio" | "text" | "both"
}

Output ONLY the JSON object.`;

    let attempt = 0;
    let lastError = '';

    while (attempt < 2) {
      attempt++;
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-api-key': key,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model,
            max_tokens: 1500,
            temperature: AI_CONTENT_CONFIG.temperature,
            system: AI_CONTENT_CONFIG.prompts.challengeSystemPrompt,
            messages: [
              { role: 'user', content: promptUserMessage }
            ]
          })
        });

        if (!res.ok) {
          const errBody = await res.text();
          throw new Error(`Claude API HTTP ${res.status}: ${errBody}`);
        }

        const data: any = await res.json();
        const textContent = data.content?.[0]?.text || '';
        const parsed = this.cleanAndParseJson(textContent);

        if (!parsed || !parsed.title || !parsed.instructions) {
          throw new Error('Generated micro-challenge did not contain title or instructions.');
        }

        this.runModerationCheck(JSON.stringify(parsed));

        const tokenUsage = {
          promptTokens: data.usage?.input_tokens || 0,
          completionTokens: data.usage?.output_tokens || 0,
          totalTokens: (data.usage?.input_tokens || 0) + (data.usage?.output_tokens || 0)
        };

        const deadline = new Date(`${dateStr}T23:59:59Z`).toISOString();

        dailyDb.logGeneration({
          genre,
          contentType: 'CHALLENGE',
          model,
          status: 'SUCCESS',
          tokensUsed: tokenUsage.totalTokens
        });

        return {
          id: `challenge-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}`,
          date: dateStr,
          genre,
          status,
          model,
          generatedAt: new Date().toISOString(),
          title: String(parsed.title).trim(),
          instructions: String(parsed.instructions).trim(),
          constraints: {
            durationMaxSec: parsed.constraints?.durationMaxSec || 60,
            language: parsed.constraints?.language || '',
            keyOrRaga: parsed.constraints?.keyOrRaga || '',
            notes: parsed.constraints?.notes || ''
          },
          submissionType: ['audio', 'text', 'both'].includes(parsed.submissionType) ? parsed.submissionType : 'both',
          deadline,
          tokenUsage
        };
      } catch (err: any) {
        lastError = err.message;
        console.warn(`[AIContentService] Attempt ${attempt} failed for challenge (${genre}): ${err.message}`);
      }
    }

    throw new Error(`Failed to generate valid challenge after ${attempt} attempts: ${lastError}`);
  }

  /**
   * High-quality fallback when Claude API key is absent or unreachable
   */
  public createFallbackQuiz(
    genre: string, 
    dateStr: string, 
    status: DailyContentStatus,
    reason: string
  ): DailyQuiz {
    const fixture = FALLBACK_GENRE_FIXTURES[genre] || getGenericFallbackFixture(genre);

    dailyDb.logGeneration({
      genre,
      contentType: 'QUIZ',
      model: 'curated-fallback',
      status: 'FALLBACK',
      tokensUsed: 0,
      error: reason
    });

    return {
      id: `quiz-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}`,
      date: dateStr,
      genre,
      status,
      model: 'Curated Riyaaz Archive (Fallback)',
      generatedAt: new Date().toISOString(),
      questions: fixture.quizQuestions.map((q, idx) => ({
        ...q,
        id: `fb-q-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}-${idx + 1}`
      })),
      isFallback: true
    };
  }

  /**
   * High-quality fallback for Micro-Challenge
   */
  public createFallbackChallenge(
    genre: string, 
    dateStr: string, 
    status: DailyContentStatus,
    reason: string
  ): DailyMicroChallenge {
    const fixture = FALLBACK_GENRE_FIXTURES[genre] || getGenericFallbackFixture(genre);
    const deadline = new Date(`${dateStr}T23:59:59Z`).toISOString();

    dailyDb.logGeneration({
      genre,
      contentType: 'CHALLENGE',
      model: 'curated-fallback',
      status: 'FALLBACK',
      tokensUsed: 0,
      error: reason
    });

    return {
      id: `challenge-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}`,
      date: dateStr,
      genre,
      status,
      model: 'Curated Stage Prompt (Fallback)',
      generatedAt: new Date().toISOString(),
      title: fixture.microChallenge.title,
      instructions: fixture.microChallenge.instructions,
      constraints: fixture.microChallenge.constraints,
      submissionType: fixture.microChallenge.submissionType,
      deadline,
      isFallback: true
    };
  }

  /**
   * Parses JSON out of potential markdown fences or surrounding prose
   */
  private cleanAndParseJson(text: string): any {
    try {
      return JSON.parse(text);
    } catch {
      // Strip ```json ... ``` blocks
      const match = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (match && match[1]) {
        try {
          return JSON.parse(match[1]);
        } catch {}
      }

      // Try finding first { and last }
      const firstBrace = text.indexOf('{');
      const lastBrace = text.lastIndexOf('}');
      if (firstBrace >= 0 && lastBrace > firstBrace) {
        const substr = text.substring(firstBrace, lastBrace + 1);
        try {
          return JSON.parse(substr);
        } catch {}
      }
    }
    return null;
  }

  /**
   * Lightweight server-side moderation pass on generated content
   */
  private runModerationCheck(content: string): void {
    const lower = content.toLowerCase();
    const sensitiveWords = ['defamation', 'scandal', 'political party', 'offensive slurs'];
    for (const word of sensitiveWords) {
      if (lower.includes(word)) {
        throw new Error(`Content moderation alert: flagged sensitive concept "${word}".`);
      }
    }
  }
}

export const aiContentService = new AIContentService();
