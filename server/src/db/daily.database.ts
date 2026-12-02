import fs from 'fs';
import path from 'path';
import { 
  DailyQuiz, 
  DailyMicroChallenge, 
  QuizAttempt, 
  DailyEntry, 
  UserStreak, 
  GenerationLog, 
  DailySettings,
  StreakBadge,
  QuestionCategory,
  QuestionDifficulty
} from '../../../shared/types';
import { AI_CONTENT_CONFIG } from '../config/aiContent.config';
import { db } from './database';
import { getFallbackFixture } from '../services/dailyFallbackFixtures';

interface DailyDataState {
  quizzes: DailyQuiz[];
  challenges: DailyMicroChallenge[];
  attempts: QuizAttempt[];
  entries: DailyEntry[];
  streaks: Record<string, UserStreak>; // userId -> UserStreak
  logs: GenerationLog[];
  settings: DailySettings;
}

const DAILY_DATA_PATH = process.env.VERCEL
  ? path.join('/tmp', 'swar-data', 'swar-daily-data.json')
  : path.resolve(__dirname, '../../swar-daily-data.json');

export class DailyDatabase {
  private state: DailyDataState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): DailyDataState {
    const defaultState: DailyDataState = {
      quizzes: [],
      challenges: [],
      attempts: [],
      entries: [],
      streaks: {},
      logs: [],
      settings: {
        reviewMode: 'REVIEW_FIRST',
        activeGenres: [...AI_CONTENT_CONFIG.defaultActiveGenres],
        allowedCategories: [...AI_CONTENT_CONFIG.categories],
        allowedDifficulties: [...AI_CONTENT_CONFIG.difficulties],
        isPaused: false,
        dailyGenerationLimit: 25,
        claudeModel: AI_CONTENT_CONFIG.defaultModel
      }
    };

    try {
      if (fs.existsSync(DAILY_DATA_PATH)) {
        const raw = fs.readFileSync(DAILY_DATA_PATH, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          quizzes: parsed.quizzes || [],
          challenges: parsed.challenges || [],
          attempts: parsed.attempts || [],
          entries: parsed.entries || [],
          streaks: parsed.streaks || {},
          logs: parsed.logs || [],
          settings: { ...defaultState.settings, ...(parsed.settings || {}) }
        };
      }
    } catch (err) {
      console.warn('[DailyDatabase] Failed to load swar-daily-data.json, initializing fresh state:', err);
    }

    return defaultState;
  }

  private saveState(): void {
    try {
      const dir = path.dirname(DAILY_DATA_PATH);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(DAILY_DATA_PATH, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error('[DailyDatabase] Error saving swar-daily-data.json:', err);
    }
  }

  // =========================================================================
  // QUIZZES
  // =========================================================================

  public getTodayQuiz(genre: string, dateStr: string, isAdmin = false): DailyQuiz | undefined {
    let quiz = this.state.quizzes.find(q => 
      q.date === dateStr && 
      q.genre.toLowerCase() === genre.toLowerCase() &&
      (isAdmin ? true : (q.status === 'APPROVED' || q.status === 'AUTO_PUBLISHED'))
    );

    // If no approved quiz exists for today and user is playing, fallback to previous approved or curated fixture
    if (!quiz && !isAdmin) {
      const pastApproved = this.state.quizzes
        .filter(q => q.genre.toLowerCase() === genre.toLowerCase() && (q.status === 'APPROVED' || q.status === 'AUTO_PUBLISHED'))
        .sort((a, b) => b.date.localeCompare(a.date))[0];

      if (pastApproved) {
        quiz = { ...pastApproved, isFallback: true };
      } else {
        const fixture = getFallbackFixture(genre);
        quiz = {
          id: `quiz-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}`,
          date: dateStr,
          genre,
          status: 'APPROVED',
          model: 'Curated Fallback',
          generatedAt: new Date().toISOString(),
          questions: fixture.quizQuestions,
          isFallback: true
        };
        this.state.quizzes.unshift(quiz);
        this.saveState();
      }
    }

    if (!quiz) return undefined;

    // For non-admin playing the quiz, strip the correctAnswerIndex
    if (!isAdmin) {
      return {
        ...quiz,
        questions: quiz.questions.map(q => {
          const { correctAnswerIndex, ...safeQuestion } = q;
          return safeQuestion as any;
        })
      };
    }

    return quiz;
  }

  public getRawQuiz(id: string): DailyQuiz | undefined {
    const quiz = this.state.quizzes.find(q => q.id === id);
    if (quiz) return quiz;

    // Parse potential dynamic fallback quiz id
    const match = id.match(/^quiz-(\d{4}-\d{2}-\d{2})-(.+)$/);
    if (match) {
      const date = match[1];
      const genre = match[2];
      const fixture = getFallbackFixture(genre);
      return {
        id,
        date,
        genre,
        status: 'APPROVED',
        model: 'Curated Fallback',
        generatedAt: new Date().toISOString(),
        questions: fixture.quizQuestions,
        isFallback: true
      };
    }
    return undefined;
  }

  public saveQuiz(quiz: DailyQuiz): void {
    const idx = this.state.quizzes.findIndex(q => q.id === quiz.id);
    if (idx >= 0) {
      this.state.quizzes[idx] = quiz;
    } else {
      this.state.quizzes.unshift(quiz);
    }
    this.saveState();
  }

  public updateQuiz(id: string, updates: Partial<DailyQuiz>): DailyQuiz | undefined {
    const quiz = this.state.quizzes.find(q => q.id === id);
    if (!quiz) return undefined;
    Object.assign(quiz, updates);
    this.saveState();
    return quiz;
  }

  public approveQuiz(id: string): DailyQuiz | undefined {
    const quiz = this.state.quizzes.find(q => q.id === id);
    if (!quiz) return undefined;
    quiz.status = 'APPROVED';
    this.saveState();
    return quiz;
  }

  public rejectQuiz(id: string): DailyQuiz | undefined {
    const quiz = this.state.quizzes.find(q => q.id === id);
    if (!quiz) return undefined;
    quiz.status = 'REJECTED';
    this.saveState();
    return quiz;
  }

  public flagQuestionWrong(quizId: string, questionId: string, reason: string): boolean {
    let quiz = this.state.quizzes.find(q => q.id === quizId);
    if (!quiz) {
      quiz = this.getRawQuiz(quizId);
      if (quiz) {
        this.state.quizzes.unshift(quiz);
      }
    }
    if (!quiz) return false;
    const q = quiz.questions.find(item => item.id === questionId);
    if (!q) return false;
    q.isFlaggedWrong = true;
    q.flagReason = reason;
    this.saveState();
    return true;
  }

  public getPastQuestions(genre: string, days = 30): Array<{ question: string; category: string }> {
    const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    const relevant = this.state.quizzes.filter(q => 
      q.genre.toLowerCase() === genre.toLowerCase() && q.date >= cutoff
    );
    const result: Array<{ question: string; category: string }> = [];
    relevant.forEach(q => {
      q.questions.forEach(item => {
        result.push({ question: item.question, category: item.category });
      });
    });
    return result;
  }

  // =========================================================================
  // MICRO-CHALLENGES
  // =========================================================================

  public getTodayChallenge(genre: string, dateStr: string, isAdmin = false): DailyMicroChallenge | undefined {
    let challenge = this.state.challenges.find(c => 
      c.date === dateStr && 
      c.genre.toLowerCase() === genre.toLowerCase() &&
      (isAdmin ? true : (c.status === 'APPROVED' || c.status === 'AUTO_PUBLISHED'))
    );

    if (!challenge && !isAdmin) {
      const pastApproved = this.state.challenges
        .filter(c => c.genre.toLowerCase() === genre.toLowerCase() && (c.status === 'APPROVED' || c.status === 'AUTO_PUBLISHED'))
        .sort((a, b) => b.date.localeCompare(a.date))[0];

      if (pastApproved) {
        challenge = { ...pastApproved, isFallback: true };
      } else {
        const fixture = getFallbackFixture(genre);
        challenge = {
          id: `challenge-${dateStr}-${genre.toLowerCase().replace(/\s+/g, '-')}`,
          date: dateStr,
          genre,
          status: 'APPROVED',
          model: 'Curated Fallback',
          generatedAt: new Date().toISOString(),
          title: fixture.microChallenge.title,
          instructions: fixture.microChallenge.instructions,
          constraints: fixture.microChallenge.constraints,
          submissionType: fixture.microChallenge.submissionType,
          deadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
          isFallback: true
        };
        this.state.challenges.unshift(challenge);
        this.saveState();
      }
    }

    return challenge;
  }

  public getRawChallenge(id: string): DailyMicroChallenge | undefined {
    const challenge = this.state.challenges.find(c => c.id === id);
    if (challenge) return challenge;

    const match = id.match(/^challenge-(\d{4}-\d{2}-\d{2})-(.+)$/);
    if (match) {
      const date = match[1];
      const genre = match[2];
      const fixture = getFallbackFixture(genre);
      return {
        id,
        date,
        genre,
        status: 'APPROVED',
        model: 'Curated Fallback',
        generatedAt: new Date().toISOString(),
        title: fixture.microChallenge.title,
        instructions: fixture.microChallenge.instructions,
        constraints: fixture.microChallenge.constraints,
        submissionType: fixture.microChallenge.submissionType,
        deadline: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
        isFallback: true
      };
    }
    return undefined;
  }

  public saveChallenge(challenge: DailyMicroChallenge): void {
    const idx = this.state.challenges.findIndex(c => c.id === challenge.id);
    if (idx >= 0) {
      this.state.challenges[idx] = challenge;
    } else {
      this.state.challenges.unshift(challenge);
    }
    this.saveState();
  }

  public updateChallenge(id: string, updates: Partial<DailyMicroChallenge>): DailyMicroChallenge | undefined {
    const challenge = this.state.challenges.find(c => c.id === id);
    if (!challenge) return undefined;
    Object.assign(challenge, updates);
    this.saveState();
    return challenge;
  }

  public approveChallenge(id: string): DailyMicroChallenge | undefined {
    const challenge = this.state.challenges.find(c => c.id === id);
    if (!challenge) return undefined;
    challenge.status = 'APPROVED';
    this.saveState();
    return challenge;
  }

  public rejectChallenge(id: string): DailyMicroChallenge | undefined {
    const challenge = this.state.challenges.find(c => c.id === id);
    if (!challenge) return undefined;
    challenge.status = 'REJECTED';
    this.saveState();
    return challenge;
  }

  public getPastChallengeTitles(genre: string, days = 30): string[] {
    const cutoff = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    return this.state.challenges
      .filter(c => c.genre.toLowerCase() === genre.toLowerCase() && c.date >= cutoff)
      .map(c => c.title);
  }

  // =========================================================================
  // REVIEW QUEUE (ADMIN)
  // =========================================================================

  public getPendingReviewItems(): { quizzes: DailyQuiz[]; challenges: DailyMicroChallenge[] } {
    return {
      quizzes: this.state.quizzes.filter(q => q.status === 'PENDING_REVIEW'),
      challenges: this.state.challenges.filter(c => c.status === 'PENDING_REVIEW')
    };
  }

  public getAllContent(statusFilter?: string): { quizzes: DailyQuiz[]; challenges: DailyMicroChallenge[] } {
    if (!statusFilter || statusFilter === 'ALL') {
      return {
        quizzes: this.state.quizzes,
        challenges: this.state.challenges
      };
    }
    return {
      quizzes: this.state.quizzes.filter(q => q.status === statusFilter),
      challenges: this.state.challenges.filter(c => c.status === statusFilter)
    };
  }

  // =========================================================================
  // QUIZ ATTEMPTS & STREAKS
  // =========================================================================

  public getUserQuizAttempt(userId: string, quizId: string, dateStr: string): QuizAttempt | undefined {
    return this.state.attempts.find(a => 
      a.userId === userId && 
      (a.quizId === quizId || a.date === dateStr)
    );
  }

  public recordQuizAttempt(attempt: QuizAttempt): void {
    this.state.attempts.push(attempt);
    this.saveState();
  }

  public getUserStreak(userId: string): UserStreak {
    if (!this.state.streaks[userId]) {
      this.state.streaks[userId] = {
        userId,
        currentStreak: 0,
        longestStreak: 0,
        lastActiveDate: '',
        completedDates: [],
        badges: [],
        totalQuizPoints: 0,
        totalChallengePoints: 0
      };
      this.saveState();
    }
    return this.state.streaks[userId];
  }

  public updateUserStreak(
    userId: string, 
    todayUtcDate: string, 
    quizPointsWon: number,
    source: 'QUIZ' | 'CHALLENGE' = 'QUIZ'
  ): { streak: UserStreak; newBadge?: StreakBadge } {
    const streak = this.getUserStreak(userId);

    if (source === 'QUIZ') {
      streak.totalQuizPoints += quizPointsWon;
    } else {
      streak.totalChallengePoints += quizPointsWon;
    }

    let newBadge: StreakBadge | undefined;

    // Check if user already marked today as active
    if (streak.lastActiveDate === todayUtcDate) {
      this.saveState();
      return { streak, newBadge };
    }

    const yesterdayUtc = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

    if (streak.lastActiveDate === yesterdayUtc) {
      streak.currentStreak += 1;
    } else if (!streak.lastActiveDate) {
      streak.currentStreak = 1;
    } else {
      // Missed a day! Reset streak to 1
      streak.currentStreak = 1;
    }

    if (streak.currentStreak > streak.longestStreak) {
      streak.longestStreak = streak.currentStreak;
    }

    streak.lastActiveDate = todayUtcDate;
    if (!streak.completedDates.includes(todayUtcDate)) {
      streak.completedDates.push(todayUtcDate);
    }

    // Check streak milestones (3, 7, 30 days)
    for (const milestone of AI_CONTENT_CONFIG.streakMilestones) {
      if (streak.currentStreak >= milestone.days) {
        const alreadyEarned = streak.badges.some(b => b.days === milestone.days);
        if (!alreadyEarned) {
          const badge: StreakBadge = {
            id: milestone.id,
            name: milestone.name,
            days: milestone.days,
            earnedAt: new Date().toISOString()
          };
          streak.badges.push(badge);
          newBadge = badge;
        }
      }
    }

    this.saveState();
    return { streak, newBadge };
  }

  // =========================================================================
  // DAILY ENTRIES & VOTING
  // =========================================================================

  public saveDailyEntry(entry: DailyEntry): void {
    // Check if user already submitted an entry for this challenge
    const existingIdx = this.state.entries.findIndex(e => 
      e.challengeId === entry.challengeId && e.userId === entry.userId
    );
    if (existingIdx >= 0) {
      this.state.entries[existingIdx] = entry;
    } else {
      this.state.entries.unshift(entry);
    }
    this.saveState();
  }

  public getDailyEntries(challengeId: string): DailyEntry[] {
    return this.state.entries.filter(e => e.challengeId === challengeId);
  }

  public voteDailyEntry(entryId: string, userId: string): { success: boolean; newVotesCount: number; message?: string } {
    const entry = this.state.entries.find(e => e.id === entryId);
    if (!entry) return { success: false, newVotesCount: 0, message: 'Entry not found' };

    // No self-voting!
    if (entry.userId === userId) {
      return { success: false, newVotesCount: entry.votesCount, message: 'You cannot vote for your own creative submission.' };
    }

    if (!entry.voterUserIds) entry.voterUserIds = [];

    if (entry.voterUserIds.includes(userId)) {
      return { success: false, newVotesCount: entry.votesCount, message: 'You have already voted for this entry.' };
    }

    entry.voterUserIds.push(userId);
    entry.votesCount += 1;
    this.saveState();

    return { success: true, newVotesCount: entry.votesCount };
  }

  // =========================================================================
  // LEADERBOARD (DAILY TAB)
  // =========================================================================

  public getDailyLeaderboard(): Array<{
    userId: string;
    username: string;
    artistName: string;
    avatarUrl?: string;
    totalPoints: number;
    currentStreak: number;
    longestStreak: number;
    badgesCount: number;
  }> {
    const userRecords = db.getAllUsers();
    const map = new Map<string, { username: string; artistName: string; avatarUrl?: string }>();
    userRecords.forEach(u => {
      map.set(u.user.id, {
        username: u.user.username,
        artistName: u.user.fullName || u.user.username,
        avatarUrl: u.user.avatarUrl
      });
    });

    const rows: Array<any> = [];
    Object.values(this.state.streaks).forEach(st => {
      const uInfo = map.get(st.userId) || { username: `artist_${st.userId.slice(-4)}`, artistName: 'Musician' };
      const totalPoints = (st.totalQuizPoints || 0) + (st.totalChallengePoints || 0);
      if (totalPoints > 0 || st.currentStreak > 0) {
        rows.push({
          userId: st.userId,
          username: uInfo.username,
          artistName: uInfo.artistName,
          avatarUrl: uInfo.avatarUrl,
          totalPoints,
          currentStreak: st.currentStreak,
          longestStreak: st.longestStreak,
          badgesCount: st.badges.length
        });
      }
    });

    return rows.sort((a, b) => b.totalPoints - a.totalPoints || b.currentStreak - a.currentStreak);
  }

  // =========================================================================
  // SETTINGS & AUDIT LOGS
  // =========================================================================

  public getSettings(): DailySettings {
    return this.state.settings;
  }

  public updateSettings(settings: Partial<DailySettings>): DailySettings {
    Object.assign(this.state.settings, settings);
    this.saveState();
    return this.state.settings;
  }

  public logGeneration(log: Omit<GenerationLog, 'id' | 'timestamp'>): void {
    const entry: GenerationLog = {
      id: `genlog-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...log
    };
    this.state.logs.unshift(entry);
    if (this.state.logs.length > 500) {
      this.state.logs = this.state.logs.slice(0, 500);
    }
    this.saveState();
  }

  public getGenerationLogs(limit = 100): GenerationLog[] {
    return this.state.logs.slice(0, limit);
  }

  public getTokenStats(): { totalTokens: number; totalCostEstimate: string; callsToday: number } {
    const today = new Date().toISOString().slice(0, 10);
    const todayLogs = this.state.logs.filter(l => l.timestamp.startsWith(today));
    const totalTokens = this.state.logs.reduce((acc, curr) => acc + (curr.tokensUsed || 0), 0);
    // Rough estimate for Claude 3.5 Sonnet (~$3 per million input, ~$15 per million output, blended ~$0.005 / 1k)
    const cost = (totalTokens / 1000) * 0.005;
    return {
      totalTokens,
      totalCostEstimate: `$${cost.toFixed(4)}`,
      callsToday: todayLogs.length
    };
  }
}

export const dailyDb = new DailyDatabase();
