import { Router, Response } from 'express';
import { db } from '../db/database';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.middleware';

export const relayRouter = Router();

// GET /api/relay-tracks - Get all relay tracks
relayRouter.get('/', (req, res: Response) => {
  try {
    const status = req.query.status as any;
    const tracks = db.getRelayTracks(status);
    res.json({
      success: true,
      data: tracks,
      total: tracks.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/relay-tracks/:id - Get single relay track details
relayRouter.get('/:id', (req, res: Response) => {
  try {
    const track = db.getRelayTrackById(req.params.id);
    if (!track) {
      res.status(404).json({ success: false, message: 'Relay track not found' });
      return;
    }
    res.json({ success: true, data: track });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/relay-tracks - Start a new relay track with 8-bar starter loop
relayRouter.post('/', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, genre, bpm, scaleOrRaga, maxLayers, turnDurationHours, starterLayer } = req.body;

    if (!title || !genre || !starterLayer?.title || !starterLayer?.instrument || !starterLayer?.audioUrl) {
      res.status(400).json({
        success: false,
        message: 'Please provide title, genre, starterLayer (title, instrument, audioUrl)'
      });
      return;
    }

    const created = db.createRelayTrack({
      creatorId: req.user!.id,
      title,
      genre,
      bpm: parseInt(bpm, 10) || 120,
      scaleOrRaga,
      maxLayers: maxLayers ? parseInt(maxLayers, 10) : 4,
      turnDurationHours: turnDurationHours ? parseInt(turnDurationHours, 10) : 48,
      starterLayer
    });

    res.status(201).json({
      success: true,
      message: 'Relay track initiated successfully! Now open for collaborators.',
      data: created
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

// POST /api/relay-tracks/:id/layers - Add next layer to a relay track
relayRouter.post('/:id/layers', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, instrument, audioUrl, duration } = req.body;

    if (!title || !instrument || !audioUrl) {
      res.status(400).json({
        success: false,
        message: 'Please provide layer title, instrument, and audioUrl'
      });
      return;
    }

    const updated = db.addRelayTrackLayer(req.params.id, req.user!.id, {
      title,
      instrument,
      audioUrl,
      duration
    });

    res.json({
      success: true,
      message: updated.status === 'COMPLETED'
        ? 'Final layer added! Track is now fully assembled and released with collective credits!'
        : 'Layer successfully added to relay track!',
      data: updated
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});
