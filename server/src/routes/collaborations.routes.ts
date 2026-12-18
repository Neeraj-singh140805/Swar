import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.middleware';
import { CollabRequestStatus, CompensationType } from '../../../shared/types';
import { MatcherService } from '../services/matcher.service';

export const collaborationsRouter = Router();

// Create new collaboration request
collaborationsRouter.post('/request', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      recipientId,
      projectTitle,
      projectConcept,
      targetGenre,
      roleRequested,
      collaborationType,
      compensationType,
      budget,
      deadline,
      expectedContribution,
      referenceLink,
      attachments,
      timeline
    } = req.body;

    if (!recipientId || !projectTitle || !projectConcept || !roleRequested) {
      res.status(400).json({
        success: false,
        message: 'Please provide recipientId, projectTitle, projectConcept, and roleRequested'
      });
      return;
    }

    const request = await db.createCollabRequestAsync({
      senderId: req.user!.id,
      recipientId,
      projectTitle: projectTitle.trim(),
      projectConcept: projectConcept.trim(),
      targetGenre: targetGenre ? targetGenre.trim() : 'Independent',
      roleRequested: roleRequested.trim(),
      collaborationType: collaborationType || 'REMOTE',
      compensationType: (compensationType as CompensationType) || 'ROYALTY_SPLIT',
      budget: budget ? String(budget).trim() : undefined,
      deadline: deadline ? String(deadline).trim() : undefined,
      expectedContribution: expectedContribution ? String(expectedContribution).trim() : undefined,
      referenceLink: referenceLink ? referenceLink.trim() : undefined,
      attachments: Array.isArray(attachments) ? attachments : [],
      timeline: timeline ? timeline.trim() : undefined
    });

    res.status(201).json({
      success: true,
      message: 'Collaboration proposal sent successfully!',
      data: request
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Get user's sent & received collaboration requests
collaborationsRouter.get('/requests', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { sent, received } = db.getCollabRequests(req.user!.id);
    res.json({
      success: true,
      data: {
        sent,
        received
      }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update collaboration request status (Accept, Decline, Cancel)
collaborationsRouter.put('/requests/:id/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requestId = req.params.id;
    const { status, responseMessage } = req.body;

    if (!status || !['ACCEPTED', 'DECLINED', 'CANCELLED'].includes(status)) {
      res.status(400).json({
        success: false,
        message: 'Status must be ACCEPTED, DECLINED, or CANCELLED'
      });
      return;
    }

    const updated = await db.updateCollabRequestStatusAsync(
      requestId,
      req.user!.id,
      status as CollabRequestStatus,
      responseMessage
    );

    res.json({
      success: true,
      message: `Collaboration request marked as ${status.toLowerCase()}`,
      data: updated
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/collaborations/requests/:id - Fetch full collab room details
collaborationsRouter.get('/requests/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const request = db.getCollabRequestById(req.params.id, req.user!.id);
    if (!request) {
      res.status(404).json({ success: false, message: 'Collaboration request not found' });
      return;
    }
    res.json({ success: true, data: request });
  } catch (err: any) {
    res.status(403).json({ success: false, message: err.message });
  }
});

// POST /api/collaborations/requests/:id/stems - Upload/Add stem to Collab Room
collaborationsRouter.post('/requests/:id/stems', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { name, role, version, url, size, bpm, key } = req.body;
    if (!name || !url) {
      res.status(400).json({ success: false, message: 'Stem name and audio URL are required' });
      return;
    }
    const updated = await db.addCollabStemAsync(req.params.id, req.user!.id, {
      name,
      role: role || 'Stem',
      version,
      url,
      size,
      bpm: bpm ? Number(bpm) : undefined,
      key: key || undefined
    });
    res.json({ success: true, message: 'Stem added to project', data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/collaborations/requests/:id/comments/:commentId - Update comment (resolve / reply)
collaborationsRouter.put('/requests/:id/comments/:commentId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { resolved, reply } = req.body;
    const updated = await db.updateCollabCommentAsync(req.params.id, req.params.commentId, req.user!.id, { resolved, reply });
    res.json({ success: true, message: 'Comment updated', data: updated });
  } catch (err: any) {
    const statusCode = typeof err.message === 'string' && err.message.toLowerCase().includes('unauthorized') ? 403 : 400;
    res.status(statusCode).json({ success: false, message: err.message });
  }
});

// POST /api/collaborations/requests/:id/comments - Add timecoded comment to waveform
collaborationsRouter.post('/requests/:id/comments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { timecodeSec, text } = req.body;
    if (typeof timecodeSec !== 'number' || !text?.trim()) {
      res.status(400).json({ success: false, message: 'Valid timecodeSec (number) and text are required' });
      return;
    }
    const updated = await db.addCollabCommentAsync(req.params.id, req.user!.id, {
      timecodeSec,
      text: text.trim()
    });
    res.json({ success: true, message: 'Timecoded note dropped on timeline', data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/collaborations/requests/:id/chat - Send chat message in Collab Room
collaborationsRouter.post('/requests/:id/chat', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { text } = req.body;
    if (!text?.trim()) {
      res.status(400).json({ success: false, message: 'Chat message text is required' });
      return;
    }
    const updated = await db.addCollabChatMessageAsync(req.params.id, req.user!.id, text.trim());
    res.json({ success: true, message: 'Message sent', data: updated });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/collaborations/requests/:id/split-sheet/sign - Sign 50/50 Split Sheet Agreement
collaborationsRouter.post('/requests/:id/split-sheet/sign', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await db.signCollabSplitSheetAsync(req.params.id, req.user!.id);
    res.json({
      success: true,
      message: '50/50 Split Sheet Agreement successfully signed and recorded',
      data: updated
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/collaborations/matches - Weekly Collab Matcher recommendations
collaborationsRouter.get('/matches', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const matches = MatcherService.getMatchesForUser(req.user!.id, false);
    res.json({
      success: true,
      data: matches
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/collaborations/matches/refresh - "Find matches now" on-demand refresh
collaborationsRouter.post('/matches/refresh', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const matches = MatcherService.getMatchesForUser(req.user!.id, true);
    res.json({
      success: true,
      message: 'Weekly collab matches recomputed successfully',
      data: matches
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
