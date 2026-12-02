import { Router, Response } from 'express';
import { requireAdminSession, AdminAuthenticatedRequest } from '../middleware/adminAuth.middleware';
import { adminDb } from '../db/admin.database';
import { dailyDb } from '../db/daily.database';
import { aiContentService } from '../services/aiContent.service';
import { dailyScheduler } from '../services/dailyScheduler';

export const adminAiContentRouter = Router();

// Strictly guard all AI Content routes with Admin Session verification
adminAiContentRouter.use(requireAdminSession);

function getAdminIp(req: AdminAuthenticatedRequest): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.ip || req.socket.remoteAddress || '127.0.0.1';
}

/**
 * GET /api/admin/ai-content/queue
 * Returns quizzes and challenges pending curator review, or filtered by status
 */
adminAiContentRouter.get('/queue', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const status = req.query.status as string;
    let items;
    if (status && status !== 'ALL') {
      items = dailyDb.getAllContent(status);
    } else {
      items = dailyDb.getPendingReviewItems();
    }

    const settings = dailyDb.getSettings();
    const tokenStats = dailyDb.getTokenStats();

    res.json({
      success: true,
      data: {
        ...items,
        settings,
        tokenStats
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Failed to load AI content queue' });
  }
});

/**
 * POST /api/admin/ai-content/generate
 * Trigger manual generation for a specific genre right now
 */
adminAiContentRouter.post('/generate', async (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const { genre, force } = req.body;
    if (!genre) {
      res.status(400).json({ success: false, message: 'Genre is required.' });
      return;
    }

    const result = await aiContentService.generateDailyContentForGenre(genre, undefined, Boolean(force));

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_CONTENT_GENERATE',
      targetType: 'SETTINGS',
      targetId: genre,
      ip: getAdminIp(req),
      details: JSON.stringify({
        genre,
        quizId: result.quiz.id,
        challengeId: result.challenge.id,
        model: result.quiz.model,
        isFallback: result.quiz.isFallback
      })
    });

    res.json({
      success: true,
      message: `Generated daily content for ${genre} successfully.`,
      data: result
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Generation failed' });
  }
});

/**
 * POST /api/admin/ai-content/generate-all
 * Triggers batch generation for all configured active genres
 */
adminAiContentRouter.post('/generate-all', async (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const { force } = req.body;
    const result = await dailyScheduler.runDailyGeneration(Boolean(force));

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_CONTENT_BATCH_GENERATE',
      targetType: 'SETTINGS',
      targetId: 'ALL_ACTIVE_GENRES',
      ip: getAdminIp(req),
      details: JSON.stringify(result)
    });

    res.json({
      success: true,
      message: 'Batch generation completed.',
      data: result
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message || 'Batch generation failed' });
  }
});

/**
 * POST /api/admin/ai-content/quiz/:id/approve
 */
adminAiContentRouter.post('/quiz/:id/approve', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const quiz = dailyDb.approveQuiz(req.params.id);
    if (!quiz) {
      res.status(404).json({ success: false, message: 'Quiz not found' });
      return;
    }

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_QUIZ_APPROVED',
      targetType: 'SETTINGS',
      targetId: quiz.id,
      ip: getAdminIp(req),
      details: JSON.stringify({ genre: quiz.genre, date: quiz.date })
    });

    res.json({ success: true, message: 'Quiz approved and published!', data: quiz });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/admin/ai-content/quiz/:id/reject
 */
adminAiContentRouter.post('/quiz/:id/reject', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const quiz = dailyDb.rejectQuiz(req.params.id);
    if (!quiz) {
      res.status(404).json({ success: false, message: 'Quiz not found' });
      return;
    }

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_QUIZ_REJECTED',
      targetType: 'SETTINGS',
      targetId: quiz.id,
      ip: getAdminIp(req),
      details: JSON.stringify({ genre: quiz.genre, date: quiz.date })
    });

    res.json({ success: true, message: 'Quiz rejected.', data: quiz });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/admin/ai-content/quiz/:id
 * Edit quiz metadata or questions before approval
 */
adminAiContentRouter.put('/quiz/:id', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const quiz = dailyDb.updateQuiz(req.params.id, req.body);
    if (!quiz) {
      res.status(404).json({ success: false, message: 'Quiz not found' });
      return;
    }

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_QUIZ_UPDATED',
      targetType: 'SETTINGS',
      targetId: quiz.id,
      ip: getAdminIp(req),
      details: JSON.stringify({ genre: quiz.genre })
    });

    res.json({ success: true, message: 'Quiz updated.', data: quiz });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/admin/ai-content/challenge/:id/approve
 */
adminAiContentRouter.post('/challenge/:id/approve', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const challenge = dailyDb.approveChallenge(req.params.id);
    if (!challenge) {
      res.status(404).json({ success: false, message: 'Challenge not found' });
      return;
    }

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_CHALLENGE_APPROVED',
      targetType: 'CHALLENGE',
      targetId: challenge.id,
      ip: getAdminIp(req),
      details: JSON.stringify({ title: challenge.title, genre: challenge.genre })
    });

    res.json({ success: true, message: 'Challenge approved and published!', data: challenge });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/admin/ai-content/challenge/:id/reject
 */
adminAiContentRouter.post('/challenge/:id/reject', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const challenge = dailyDb.rejectChallenge(req.params.id);
    if (!challenge) {
      res.status(404).json({ success: false, message: 'Challenge not found' });
      return;
    }

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_CHALLENGE_REJECTED',
      targetType: 'CHALLENGE',
      targetId: challenge.id,
      ip: getAdminIp(req),
      details: JSON.stringify({ title: challenge.title, genre: challenge.genre })
    });

    res.json({ success: true, message: 'Challenge rejected.', data: challenge });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/admin/ai-content/challenge/:id
 * Edit challenge prompt or constraints before approval
 */
adminAiContentRouter.put('/challenge/:id', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const challenge = dailyDb.updateChallenge(req.params.id, req.body);
    if (!challenge) {
      res.status(404).json({ success: false, message: 'Challenge not found' });
      return;
    }

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_CHALLENGE_UPDATED',
      targetType: 'CHALLENGE',
      targetId: challenge.id,
      ip: getAdminIp(req),
      details: JSON.stringify({ title: challenge.title })
    });

    res.json({ success: true, message: 'Challenge updated.', data: challenge });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/admin/ai-content/settings
 */
adminAiContentRouter.get('/settings', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const settings = dailyDb.getSettings();
    res.json({ success: true, data: settings });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * PUT /api/admin/ai-content/settings
 */
adminAiContentRouter.put('/settings', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const updated = dailyDb.updateSettings(req.body);

    adminDb.logAudit({
      adminName: req.admin?.adminName || 'Admin',
      action: 'AI_SETTINGS_UPDATED',
      targetType: 'SETTINGS',
      targetId: 'AI_DAILY_CONFIG',
      ip: getAdminIp(req),
      details: JSON.stringify(updated)
    });

    res.json({ success: true, message: 'AI Content settings updated.', data: updated });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/admin/ai-content/logs
 */
adminAiContentRouter.get('/logs', (req: AdminAuthenticatedRequest, res: Response) => {
  try {
    const logs = dailyDb.getGenerationLogs(100);
    const tokenStats = dailyDb.getTokenStats();
    res.json({ success: true, data: { logs, tokenStats } });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
