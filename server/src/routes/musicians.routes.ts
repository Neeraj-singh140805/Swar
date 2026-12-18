import { Router, Response } from 'express';
import { db } from '../db/database';
import { optionalAuth, requireAuth, AuthenticatedRequest } from '../middleware/auth.middleware';
import { DiscoverFilterParams } from '../../../shared/types';

export const musiciansRouter = Router();

// Get available filter options (locations, languages)
musiciansRouter.get('/filter-options', (req, res: Response) => {
  try {
    const options = db.getAvailableFilterOptions();
    res.json({
      success: true,
      data: options
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Discover musicians with multi-facet filters & search
musiciansRouter.get('/', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const {
      query,
      profession,
      genre,
      experience,
      location,
      language,
      availability,
      remoteOnly,
      sortBy
    } = req.query;

    const params: DiscoverFilterParams = {
      query: query ? String(query) : undefined,
      profession: profession ? String(profession) : undefined,
      genre: genre ? String(genre) : undefined,
      experience: experience ? String(experience) : undefined,
      location: location ? String(location) : undefined,
      language: language ? String(language) : undefined,
      availability: availability ? String(availability) : undefined,
      remoteOnly: remoteOnly === 'true',
      sortBy: (sortBy as any) || 'relevance'
    };

    const currentUserId = req.user?.id;
    const { profiles, total } = db.getMusicians(params, currentUserId);

    res.json({
      success: true,
      data: profiles,
      total
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get user's favourited musicians
musiciansRouter.get('/me/favourites', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const favourites = db.getUserFavourites(req.user!.id);
    res.json({
      success: true,
      data: favourites,
      total: favourites.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get detailed musician profile by username
musiciansRouter.get('/explore/:username', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { username } = req.params;
    const currentUserId = req.user?.id;
    const profile = db.getMusicianByUsername(username, currentUserId);

    if (!profile) {
      res.status(404).json({ success: false, message: `Musician @${username} not found` });
      return;
    }

    res.json({
      success: true,
      data: profile
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get detailed musician profile by ID
musiciansRouter.get('/:id', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user?.id;
    const profile = db.getMusicianById(id, currentUserId);

    if (!profile) {
      res.status(404).json({ success: false, message: 'Musician not found' });
      return;
    }

    res.json({
      success: true,
      data: profile
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Follow / Unfollow artist
musiciansRouter.post('/:id/follow', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUserId = req.params.id;
    const followerId = req.user!.id;

    const result = await db.toggleFollowAsync(followerId, targetUserId);
    res.json({
      success: true,
      message: result.isFollowing ? 'Followed artist' : 'Unfollowed artist',
      data: result
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Favourite / Unfavourite artist
musiciansRouter.post('/:id/favourite', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetUserId = req.params.id;
    const userId = req.user!.id;

    const result = await db.toggleFavouriteAsync(userId, targetUserId);
    res.json({
      success: true,
      message: result.isFavourited ? 'Saved to favourites' : 'Removed from favourites',
      data: result
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// Report artist
musiciansRouter.post('/:id/report', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const targetId = req.params.id;
    const reporterId = req.user!.id;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      res.status(400).json({ success: false, message: 'Please provide a reason for the report' });
      return;
    }

    const report = db.createReport(reporterId, targetId, reason.trim());
    res.json({
      success: true,
      message: 'Report submitted. Our moderation team will review this shortly.',
      data: report
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
