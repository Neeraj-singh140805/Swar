import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../middleware/auth.middleware';

export const engagementRouter = Router();

// GET /api/engagement/me/level - Get current logged-in user's XP and Level progression
engagementRouter.get('/me/level', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = db.getUserLevel(req.user!.id);
    res.json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/engagement/users/:userId/level - Get any user's XP and Level
engagementRouter.get('/users/:userId/level', (req, res: Response) => {
  try {
    const data = db.getUserLevel(req.params.userId);
    res.json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/engagement/activities - Community live activity feed
engagementRouter.get('/activities', (req, res: Response) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
    const activities = db.getCommunityActivities(limit);
    res.json({
      success: true,
      data: activities,
      total: activities.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/engagement/feedback-swap - Feedback swap queue
engagementRouter.get('/feedback-swap', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const data = db.getFeedbackQueue(userId);
    res.json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/feedback-swap - Submit a track for feedback
engagementRouter.post('/feedback-swap', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, genre, audioUrl, description } = req.body;
    if (!title || !audioUrl) {
      res.status(400).json({
        success: false,
        message: 'Please provide track title and audioUrl'
      });
      return;
    }

    const created = db.submitFeedbackItem(req.user!.id, {
      title,
      genre: genre || 'Acoustic',
      audioUrl,
      description
    });

    res.status(201).json({
      success: true,
      message: 'Track submitted to Feedback Swap! Review 2 other tracks to prioritize yours.',
      data: created
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/feedback-swap/:id/review - Submit peer review
engagementRouter.post('/feedback-swap/:id/review', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { ratings, comments } = req.body;
    if (!ratings || !comments || !comments.trim()) {
      res.status(400).json({
        success: false,
        message: 'Please provide rating scores and constructive feedback comments'
      });
      return;
    }

    const updated = db.submitPeerReview(req.params.id, req.user!.id, {
      ratings,
      comments
    });

    res.json({
      success: true,
      message: 'Constructive review submitted! You earned +35 XP towards your level progression.',
      data: updated
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// GET /api/engagement/near-you - Nearby musicians by city
engagementRouter.get('/near-you', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const queryCity = (req.query.city as string) || (req.user as any)?.city || 'Mumbai';
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 6;
    const musicians = db.getMusiciansNearCity(queryCity, req.user?.id, limit);
    res.json({
      success: true,
      city: queryCity,
      data: musicians,
      total: musicians.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/engagement/spotlight - Get Spotlight Artist & Track of the Week
engagementRouter.get('/spotlight', (req, res: Response) => {
  try {
    const data = db.getSpotlightConfig();
    res.json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// PUT /api/engagement/admin/spotlight - Admin: Update Spotlight Artist & Track of the Week
engagementRouter.put('/admin/spotlight', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.user?.role !== 'ADMIN' && req.user?.role !== 'OWNER') {
      res.status(403).json({ success: false, message: 'Admin permissions required' });
      return;
    }

    const { spotlightArtistId, spotlightCustomBio, trackOfTheWeek } = req.body;
    const updated = db.updateSpotlightConfig({
      spotlightArtistId,
      spotlightCustomBio,
      trackOfTheWeek
    });

    res.json({
      success: true,
      message: 'Spotlight and Track of the Week updated successfully!',
      data: updated
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// --- Phase 3 & 4: Opportunities Board ---

// GET /api/engagement/opportunities
engagementRouter.get('/opportunities', (req, res: Response) => {
  try {
    const { instrument, genre, status } = req.query as { instrument?: string; genre?: string; status?: string };
    const data = db.getOpportunities({ instrument, genre, status });
    res.json({
      success: true,
      data,
      total: data.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/opportunities
engagementRouter.post('/opportunities', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, instruments, genres, deadline, budget } = req.body;
    if (!title || !description || !deadline) {
      res.status(400).json({ success: false, message: 'Title, description and deadline are required' });
      return;
    }
    const data = db.createOpportunity(req.user!.id, {
      title,
      description,
      instruments: instruments || [],
      genres: genres || [],
      deadline,
      budget
    });
    res.status(201).json({
      success: true,
      data,
      message: 'Opportunity posted successfully'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/opportunities/:id/respond
engagementRouter.post('/opportunities/:id/respond', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { message, role, sampleUrl, proposedFee } = req.body;
    if (!message || !role) {
      res.status(400).json({ success: false, message: 'Message and role are required' });
      return;
    }
    const data = db.respondToOpportunity(req.params.id, req.user!.id, {
      message,
      role,
      sampleUrl,
      proposedFee
    });
    res.status(201).json({
      success: true,
      data,
      message: 'Proposal submitted to opportunity host'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// PUT /api/engagement/opportunities/:id/close
engagementRouter.put('/opportunities/:id/close', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const data = db.closeOpportunity(req.params.id, req.user!.id);
    res.json({
      success: true,
      data,
      message: 'Opportunity closed'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// --- Phase 3 & 4: Listening Parties ---

// GET /api/engagement/listening-parties
engagementRouter.get('/listening-parties', (req, res: Response) => {
  try {
    const data = db.getListeningParties();
    res.json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/listening-parties
engagementRouter.post('/listening-parties', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, trackTitle, trackAudioUrl, trackCoverUrl, scheduledAt } = req.body;
    if (!title || !trackTitle || !trackAudioUrl) {
      res.status(400).json({ success: false, message: 'Title, trackTitle and trackAudioUrl are required' });
      return;
    }
    const data = db.createListeningParty(req.user!.id, {
      title,
      trackTitle,
      trackAudioUrl,
      trackCoverUrl,
      scheduledAt: scheduledAt || new Date().toISOString()
    });
    res.status(201).json({
      success: true,
      data,
      message: 'Listening party scheduled'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/listening-parties/:id/reactions
engagementRouter.post('/listening-parties/:id/reactions', (req, res: Response) => {
  try {
    const { emoji } = req.body;
    if (!emoji) {
      res.status(400).json({ success: false, message: 'Emoji is required' });
      return;
    }
    const data = db.addListeningPartyReaction(req.params.id, emoji);
    res.json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/engagement/listening-parties/:id/chat
engagementRouter.post('/listening-parties/:id/chat', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      res.status(400).json({ success: false, message: 'Message text is required' });
      return;
    }
    const data = db.addListeningPartyChat(req.params.id, {
      userId: req.user!.id,
      username: req.user!.username,
      text: text.trim()
    });
    res.status(201).json({
      success: true,
      data
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});
