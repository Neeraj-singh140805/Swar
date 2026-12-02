import { Router, Request, Response } from 'express';
import { dailyDb } from '../db/daily.database';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.middleware';
import { db } from '../db/database';
import { DailyEntry, QuizAttempt } from '../../../shared/types';
import jwt from 'jsonwebtoken';

export const dailyRouter = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'swar-super-secret-key-production-ready-2026';

// Helper to optionally extract user from token if present without failing
function getOptionalUser(req: Request): any {
  try {
    let token = req.cookies?.swar_token;
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET) as any;
      if (decoded && decoded.id) {
        return db.findUserById(decoded.id);
      }
    }
  } catch {
    // Ignore invalid/expired token for optional endpoints
  }
  return undefined;
}

/**
 * GET /api/daily/today?genre=Hindustani
 * Returns today's quiz (questions with options, category, difficulty, but WITHOUT correctAnswerIndex)
 * and micro-challenge for the specified genre.
 */
dailyRouter.get('/today', (req: Request, res: Response) => {
  try {
    const genre = (req.query.genre as string) || 'Hindustani';
    const todayStr = new Date().toISOString().slice(0, 10);
    const user = getOptionalUser(req);

    // Get today's quiz (non-admin view strips correctAnswerIndex)
    const quiz = dailyDb.getTodayQuiz(genre, todayStr, false);
    const challenge = dailyDb.getTodayChallenge(genre, todayStr, false);

    let userAttempt: QuizAttempt | undefined;
    let hasAttemptedToday = false;
    let userStreak = null;

    if (user) {
      userStreak = dailyDb.getUserStreak(user.id);
      if (quiz) {
        userAttempt = dailyDb.getUserQuizAttempt(user.id, quiz.id, todayStr);
        if (userAttempt) {
          hasAttemptedToday = true;
        }
      }
    }

    // Check challenge entries count
    const entriesCount = challenge ? dailyDb.getDailyEntries(challenge.id).length : 0;
    let hasSubmittedTodayChallenge = false;
    if (user && challenge) {
      const entries = dailyDb.getDailyEntries(challenge.id);
      hasSubmittedTodayChallenge = entries.some(e => e.userId === user.id);
    }

    res.json({
      success: true,
      data: {
        date: todayStr,
        genre,
        quiz: quiz ? {
          ...quiz,
          questions: quiz.questions.map(q => {
            if (q.isFlaggedWrong) {
              return {
                ...q,
                question: '[Question hidden while undergoing curator review]',
                options: ['Option A', 'Option B', 'Option C', 'Option D'] as [string, string, string, string],
                explanation: 'Under review'
              };
            }
            return q;
          })
        } : null,
        challenge,
        challengeEntriesCount: entriesCount,
        hasAttemptedToday,
        userAttempt: userAttempt || null,
        hasSubmittedTodayChallenge,
        userStreak
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to load daily content' });
  }
});

/**
 * POST /api/daily/quiz/:id/attempt
 * Submit quiz answers, verify on server, compute score, award points & streak.
 */
dailyRouter.post('/quiz/:id/attempt', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const quizId = req.params.id;
    const user = req.user!;
    const { answers, genre } = req.body;
    const todayStr = new Date().toISOString().slice(0, 10);

    if (!answers || typeof answers !== 'object') {
      res.status(400).json({ success: false, message: 'Please provide your answers object.' });
      return;
    }

    const rawQuiz = dailyDb.getRawQuiz(quizId);
    if (!rawQuiz) {
      res.status(404).json({ success: false, message: 'Quiz not found.' });
      return;
    }

    // Check if user already completed this quiz today
    const existingAttempt = dailyDb.getUserQuizAttempt(user.id, quizId, todayStr);
    if (existingAttempt) {
      res.status(400).json({
        success: false,
        message: 'You have already completed this daily quiz today. Return tomorrow for new questions!',
        attempt: existingAttempt
      });
      return;
    }

    // Verify answers server-side
    let score = 0;
    const evaluatedAnswers: Array<{ questionId: string; selectedIndex: number; isCorrect: boolean }> = [];
    const breakdown = rawQuiz.questions.map(q => {
      const selectedIndex = answers[q.id];
      const isCorrect = typeof selectedIndex === 'number' && selectedIndex === q.correctAnswerIndex;
      if (isCorrect) score++;

      evaluatedAnswers.push({
        questionId: q.id,
        selectedIndex: typeof selectedIndex === 'number' ? selectedIndex : -1,
        isCorrect
      });

      return {
        questionId: q.id,
        question: q.question,
        category: q.category,
        difficulty: q.difficulty,
        options: q.options,
        selectedAnswer: typeof selectedIndex === 'number' ? selectedIndex : -1,
        correctAnswerIndex: q.correctAnswerIndex,
        isCorrect,
        explanation: q.explanation,
        sourceHint: q.sourceHint
      };
    });

    const isPerfectScore = score === rawQuiz.questions.length && rawQuiz.questions.length > 0;
    const streakBonus = isPerfectScore ? 25 : 0;
    const pointsEarned = (score * 10) + streakBonus;

    // Update streak and points
    const streakResult = dailyDb.updateUserStreak(user.id, todayStr, pointsEarned, 'QUIZ');

    const attempt: QuizAttempt = {
      id: `attempt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      username: user.username,
      quizId,
      date: todayStr,
      genre: genre || rawQuiz.genre,
      answers: evaluatedAnswers,
      score,
      pointsEarned,
      streakBonus,
      completedAt: new Date().toISOString()
    };

    dailyDb.recordQuizAttempt(attempt);

    res.json({
      success: true,
      data: {
        score,
        totalQuestions: rawQuiz.questions.length,
        pointsEarned,
        isPerfectScore,
        streak: streakResult.streak,
        newBadge: streakResult.newBadge,
        breakdown
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to submit quiz' });
  }
});

/**
 * GET /api/daily/streak
 * Returns user's streak, calendar, and milestones.
 */
dailyRouter.get('/streak', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const streak = dailyDb.getUserStreak(req.user!.id);
    res.json({ success: true, data: streak });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/daily/challenge/:id/entries
 * Submit an entry (audio or text) to today's micro-challenge.
 */
dailyRouter.post('/challenge/:id/entries', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const challengeId = req.params.id;
    const user = req.user!;
    const { audioUrl, textContent, type } = req.body;
    const todayStr = new Date().toISOString().slice(0, 10);

    const rawChallenge = dailyDb.getRawChallenge(challengeId);
    if (!rawChallenge) {
      res.status(404).json({ success: false, message: 'Challenge not found.' });
      return;
    }

    const content = audioUrl || textContent;
    if (!content) {
      res.status(400).json({ success: false, message: 'Please provide either audio recording/file or text submission.' });
      return;
    }

    const fullUser = db.findUserById(user.id);
    const entry: DailyEntry = {
      id: `dentry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      challengeId,
      date: todayStr,
      genre: rawChallenge.genre,
      userId: user.id,
      username: user.username,
      artistName: user.fullName,
      avatarUrl: fullUser?.avatarUrl,
      type: (type === 'text' || (!audioUrl && textContent)) ? 'text' : 'audio',
      content,
      submittedAt: new Date().toISOString(),
      votesCount: 0,
      voterUserIds: []
    };

    dailyDb.saveDailyEntry(entry);

    // Micro-challenge completion also awards 25 points and advances daily streak!
    const streakResult = dailyDb.updateUserStreak(user.id, todayStr, 25, 'CHALLENGE');

    res.status(201).json({
      success: true,
      message: 'Your entry was submitted successfully! +25 points earned.',
      data: {
        entry,
        streak: streakResult.streak,
        newBadge: streakResult.newBadge
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to submit entry' });
  }
});

/**
 * GET /api/daily/challenge/:id/entries
 * Get peer entries for today's micro-challenge with vote counts.
 */
dailyRouter.get('/challenge/:id/entries', (req: Request, res: Response) => {
  try {
    const challengeId = req.params.id;
    const user = getOptionalUser(req);
    const entries = dailyDb.getDailyEntries(challengeId);

    const formatted = entries.map(e => ({
      ...e,
      hasVoted: user ? (e.voterUserIds || []).includes(user.id) : false,
      isOwner: user ? e.userId === user.id : false,
      voterUserIds: undefined // keep voter list private
    }));

    res.json({
      success: true,
      data: formatted
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to get entries' });
  }
});

/**
 * POST /api/daily/entries/:id/vote
 * Cast a peer vote for a micro-challenge submission.
 */
dailyRouter.post('/entries/:id/vote', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const entryId = req.params.id;
    const userId = req.user!.id;

    const result = dailyDb.voteDailyEntry(entryId, userId);
    if (!result.success) {
      res.status(400).json({ success: false, message: result.message || 'Could not vote' });
      return;
    }

    res.json({
      success: true,
      message: 'Vote recorded!',
      data: {
        newVotesCount: result.newVotesCount
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to vote' });
  }
});

/**
 * POST /api/daily/quiz/report-question
 * Flag a question as factually incorrect or ambiguous.
 */
dailyRouter.post('/quiz/report-question', (req: Request, res: Response) => {
  try {
    const { quizId, questionId, reason } = req.body;
    if (!quizId || !questionId || !reason) {
      res.status(400).json({ success: false, message: 'Please provide quizId, questionId, and reason.' });
      return;
    }

    const flagged = dailyDb.flagQuestionWrong(quizId, questionId, reason);
    if (!flagged) {
      res.status(404).json({ success: false, message: 'Question or quiz not found.' });
      return;
    }

    res.json({
      success: true,
      message: 'Question reported successfully. It has been temporarily quarantined for curator review.'
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to report question' });
  }
});

/**
 * GET /api/daily/leaderboard
 * Real user streak & daily quiz points leaderboard.
 */
dailyRouter.get('/leaderboard', (req: Request, res: Response) => {
  try {
    const leaderboard = dailyDb.getDailyLeaderboard();
    res.json({
      success: true,
      data: leaderboard
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to get leaderboard' });
  }
});
