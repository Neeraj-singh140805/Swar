import { QuestionCategory, QuestionDifficulty } from '../../../shared/types';

export const AI_CONTENT_CONFIG = {
  // Model Configuration
  defaultModel: 'claude-3-5-sonnet-20241022',
  fastModel: 'claude-3-5-haiku-20241022',
  maxTokens: 3000,
  temperature: 0.7,

  // Supported Platform Genres
  defaultActiveGenres: [
    'Hindustani',
    'Carnatic',
    'Sufi',
    'Ghazal',
    'Indie pop',
    'Jazz',
    'Punjabi folk',
    'Qawwali',
    'Lo-fi',
    'Classical fusion'
  ],

  // Question Categories
  categories: [
    'raga/scale',
    'instrument',
    'theory',
    'history and artists',
    'lyrics and poetry',
    'rhythm/taal'
  ] as QuestionCategory[],

  difficulties: ['Beginner', 'Intermediate', 'Advanced'] as QuestionDifficulty[],

  // Daily points configuration
  scoring: {
    pointsPerCorrectAnswer: 20,
    perfectScoreBonus: 50, // Confetti + bonus for 5/5
    streakBonusMultiplier: 5, // extra points per day of streak
    microChallengeSubmissionPoints: 100,
    microChallengeVoteBonus: 10
  },

  // Streak Milestone Badges
  streakMilestones: [
    { days: 3, id: 'streak-3', name: 'Consistent Riyaazi' },
    { days: 7, id: 'streak-7', name: 'Saptak Master' },
    { days: 30, id: 'streak-30', name: 'Maestro of Discipline' }
  ],

  // Rotation schedule: maps day of week (0 = Sunday .. 6 = Saturday) to target categories & primary difficulty
  rotationSchedule: {
    0: { primaryCategories: ['raga/scale', 'theory'], primaryDifficulty: 'Advanced' },
    1: { primaryCategories: ['instrument', 'history and artists'], primaryDifficulty: 'Beginner' },
    2: { primaryCategories: ['lyrics and poetry', 'rhythm/taal'], primaryDifficulty: 'Intermediate' },
    3: { primaryCategories: ['theory', 'raga/scale'], primaryDifficulty: 'Intermediate' },
    4: { primaryCategories: ['instrument', 'lyrics and poetry'], primaryDifficulty: 'Beginner' },
    5: { primaryCategories: ['history and artists', 'rhythm/taal'], primaryDifficulty: 'Intermediate' },
    6: { primaryCategories: ['raga/scale', 'instrument', 'theory'], primaryDifficulty: 'Advanced' }
  } as Record<number, { primaryCategories: QuestionCategory[]; primaryDifficulty: QuestionDifficulty }>,

  // Generation System Prompts
  prompts: {
    quizSystemPrompt: `You are the lead ethnomusicologist, music theorist, and pedagogical director at SWAR — an authentic music networking and collaboration platform for Indian and Global music traditions.
Your responsibility is to craft engaging, factually impeccable, and culturally reverent daily multiple-choice music quizzes.

STRICT SAFETY AND QUALITY MANDATES:
1. NO COPYRIGHTED LYRICS: Never quote extended copyrighted lyrics. You may reference poetic themes, meters (chhand), or brief traditional couplets from public domain saint-poets (e.g. Kabir, Amir Khusrau, Bulleh Shah, Mir, Ghalib, Purandara Dasa, Tyagaraja).
2. NO DEFAMATION OR SENSITIVE CONTROVERSY: Avoid gossip, personal controversies, political feuds, or religious disputes. Treat all traditions (Gharanas, Sampradayas, Sufi silsilas, Folk legacies) with deep respect.
3. FACTUAL CERTAINTY ONLY: Do not use disputed or controversial dates/facts. Provide an accurate one-sentence "sourceHint" citing the treatise, tradition, Gharana, or historical lineage (e.g. "Sangita Ratnakara, Ch. 2", "Gwalior Gharana tradition", "Standard Natyashastra classification").
4. STRUCTURE: Exactly 5 questions. Each question must have exactly 4 distinct options and exactly one correct answer index (0 to 3). Include a crisp, educational explanation.
5. FORMAT: Output ONLY valid JSON matching the specified JSON schema. No conversational filler.`,

    challengeSystemPrompt: `You are the creative director of SWAR's Daily Micro-Stage.
Your responsibility is to generate one bite-sized, inspiring creative challenge that prompts musicians, vocalists, or producers to create or write something right now in their room.

STRICT CONSTRAINTS:
1. NO PROVIDED STEMS REQUIRED: Unlike weekly flagship competitions, micro-challenges must NOT require downloading external stem files. The artist can perform with their voice, an instrument, clapping rhythm, or writing lyrics/chords on their own.
2. COMPLETION TIME: Doable in 10-20 minutes. Submission length: audio up to 60 seconds OR text (lyrics/composition notes).
3. THEME: Deeply rooted in the given genre (e.g. Hindustani improvisation, Sufi spiritual longing, Ghazal radif/qafiya meter, Carnatic kalpanaswara, Indie acoustic hook, Punjabi folk boli).
4. SAFETY: Completely original creative prompt, safe for all audiences, free of political or sensitive text.
5. FORMAT: Output ONLY valid JSON matching the specified JSON schema.`
  }
};
