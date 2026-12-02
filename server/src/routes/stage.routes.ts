import { Router, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { requireAuth, requireRole, optionalAuth, AuthenticatedRequest } from '../middleware/auth.middleware';
import { db } from '../db/database';

export const stageRouter = Router();

const STAGE_DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'swar-data', 'swar-stage-data.json')
  : path.resolve(__dirname, '../../swar-stage-data.json');

interface StageState {
  challenges: any[];
  contests: any[];
  entries: Record<string, any[]>; // challengeId -> Entry[]
  votes: Record<string, string[]>; // entryId -> userId[]
  seasons?: any[];
}

function computeChallengeStatus(c: any): 'DRAFT' | 'UPCOMING' | 'LIVE' | 'PAST' {
  if (c.status === 'DRAFT') return 'DRAFT';
  if (c.status === 'CLOSED' || c.status === 'PAST') return 'PAST';

  const nowUtc = Date.now();
  const startUtc = new Date(c.startAt || c.startDate || nowUtc).getTime();
  const endUtc = new Date(c.endAt || c.endDate).getTime();

  if (!isNaN(startUtc) && nowUtc < startUtc) {
    return 'UPCOMING';
  }
  if (!isNaN(endUtc) && nowUtc > endUtc) {
    return 'PAST';
  }
  return 'LIVE';
}

function normalizeChallenge(c: any, isAdmin: boolean) {
  const computedStatus = computeChallengeStatus(c);
  const startAt = c.startAt || c.startDate || new Date().toISOString();
  const endAt = c.endAt || c.endDate;

  return {
    ...c,
    title: c.title,
    brief: c.brief || c.tagline || '',
    tagline: c.tagline || c.brief?.slice(0, 80) || '',
    startAt,
    endAt,
    startDate: startAt,
    endDate: endAt,
    status: computedStatus,
    tags: Array.isArray(c.tags) && c.tags.length > 0
      ? c.tags
      : [c.genre, c.instrument].filter(Boolean),
    reward: c.reward || {
      badge: {
        id: `badge-${c.id}`,
        name: `${c.title} Champion`,
        description: `Won 1st place in ${c.title}`,
        iconName: 'Trophy',
        category: 'CHALLENGE',
        points: 500,
        tier: 'gold'
      },
      points: 500,
      spotlight: 'Hero spotlight on SWAR homepage'
    },
    entriesCount: c.entriesCount || 0,
    votesCount: c.votesCount || 0
  };
}

function loadStageData(): StageState {
  try {
    if (fs.existsSync(STAGE_DATA_FILE)) {
      const raw = fs.readFileSync(STAGE_DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.entries)) {
        const entriesMap: Record<string, any[]> = {};
        for (const entry of parsed.entries) {
          const cId = entry.challengeId || 'general';
          if (!entriesMap[cId]) entriesMap[cId] = [];
          entriesMap[cId].push(entry);
        }
        parsed.entries = entriesMap;
      }
      return parsed;
    }
  } catch (err) {
    console.warn('[Stage] Could not read swar-stage-data.json, initializing defaults:', err);
  }

  // Initial default official challenges
  const now = new Date();
  const deadlineIn1Day = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
  const deadlineIn5Days = new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const defaultState: StageState = {
    challenges: [
      {
        id: 'challenge-bhairav-ambient',
        title: 'Bhairav at Dusk: Ambient Raga Fusion',
        tagline: 'Flip morning raga vocal stems into an expansive sunset ambient landscape',
        brief: 'Raag Bhairav is traditionally awakened at dawn with sharp komal Rishabh and Dhaivat gamakas. Your challenge is to invert that solemn dawn aura into a deep, atmospheric dusk twilight sonic poem. Add your own acoustic instruments or modular synths, and keep the master under 4 minutes.',
        rules: [
          'Total submission length between 2:00 and 4:30 minutes.',
          'Audio format: 24-bit WAV or uncompressed 320kbps MP3.',
          'Original instrumentation, live acoustics or analog synth sound design welcome.',
          'Peer votes are weighted by collaborative experience level.'
        ],
        genre: 'Ambient / Classical Fusion',
        instrument: 'Vocals & Synth',
        coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
        status: 'LIVE',
        startDate: pastDate,
        endDate: deadlineIn1Day,
        reward: {
          badge: {
            id: 'badge-stage-winner',
            name: 'Stage Champion',
            description: 'Finished 1st in an official SWAR weekly challenge',
            iconName: 'Trophy',
            category: 'CHALLENGE',
            points: 500,
            tier: 'gold'
          },
          points: 500,
          spotlight: 'Hero spotlight on SWAR homepage + Stem bundle inclusion'
        },
        stemPackUrl: '/stems/bhairav-dusk-pack.zip',
        stemPackName: 'SWAR_Bhairav_Alaap_24bit_Stems.zip',
        stemPackSize: '42.8 MB',
        stemCount: 4,
        entriesCount: 0,
        votesCount: 0,
        featured: true
      },
      {
        id: 'challenge-tabla-chop-124',
        title: 'The 124 BPM Tabla Chop: Leftfield Beats',
        tagline: 'Slice acoustic Indian percussion recordings into hard-hitting broken beats',
        brief: 'Acoustic Indian percussion has intricate polyrhythmic micro-dynamics. Re-sample, chop, reverse, and saturate high-velocity percussion into a kinetic dancefloor or lo-fi head-nodder.',
        rules: [
          'Tempo must remain between 120 and 128 BPM.',
          'All original bass, chords, or vocal chops must be cleared or self-composed.',
          'Maximum track length 3:30 minutes.'
        ],
        genre: 'Electronic / Beats',
        instrument: 'Tabla & Percussion',
        coverUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
        status: 'LIVE',
        startDate: pastDate,
        endDate: deadlineIn5Days,
        reward: {
          badge: {
            id: 'badge-tihai-precision',
            name: 'Tihai Precision',
            description: 'Locked 3 complex rhythmic cadences into a collaborative master',
            iconName: 'Flame',
            category: 'COLLABORATION',
            points: 350,
            tier: 'silver'
          },
          points: 350,
          spotlight: 'Release via SWAR Sounds Collective EP'
        },
        stemPackUrl: '/stems/tabla-124-pack.zip',
        stemPackName: 'SWAR_Teentaal_124BPM_Stems.zip',
        stemPackSize: '36.4 MB',
        stemCount: 3,
        entriesCount: 0,
        votesCount: 0,
        featured: false
      }
    ],
    contests: [
      {
        id: 'contest-indie-renaissance-2026',
        title: 'The Great Indian Indie Master 2026',
        subtitle: 'National Co-Writing Championship presented by SWAR & Vintage Studio Gear',
        brief: 'Form a duo or trio across two Indian states. Combine one regional language vocal with contemporary electronic or jazz fusion arrangements. Winners get full studio vinyl press run and distribution.',
        rules: [
          'Teams must consist of at least 2 verified musicians from different cities.',
          'Lyrics in any official regional Indian language or English/Hindustani bilingual.',
          'Master delivered at -14 LUFS, 24-bit 48kHz WAV with separate stems.',
          'Exclusive publishing rights remain 100% with creators.'
        ],
        prizes: [
          { rank: '1st Place', reward: '₹1,50,000 Production Grant + 500 Vinyl Pressing + Studio Feature' },
          { rank: '2nd Place', reward: '₹75,000 Gear Voucher + SWAR Spotlight + EP Release' },
          { rank: '3rd Place', reward: '₹35,000 Gear Voucher + 1-Year Studio Subscription' }
        ],
        timeline: [
          { phase: 'Submissions Open', date: 'Feb 1, 2026', status: 'COMPLETED' },
          { phase: 'Peer Auditions & Voting', date: 'Mar 15, 2026', status: 'ACTIVE' },
          { phase: 'Grand Jury Deliberation', date: 'Apr 2, 2026', status: 'UPCOMING' },
          { phase: 'Winners Gala & Vinyl Cut', date: 'Apr 20, 2026', status: 'UPCOMING' }
        ],
        eligibility: 'All verified musicians on SWAR. Free entry.',
        sponsorName: 'Vintage Audio Labs',
        coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80',
        status: 'OPEN',
        deadline: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        entriesCount: 0,
        badge: {
          id: 'badge-indie-grandmaster',
          name: 'Indie Grandmaster',
          description: 'Official Winner of the National Indie Master Championship',
          iconName: 'Crown',
          category: 'CHALLENGE',
          points: 1000,
          tier: 'diamond'
        }
      }
    ],
    entries: {},
    votes: {}
  };

  saveStageData(defaultState);
  return defaultState;
}

function saveStageData(data: StageState) {
  try {
    const dir = path.dirname(STAGE_DATA_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(STAGE_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('[Stage] Failed to save stage data:', err);
  }
}

// 1. GET /api/stage/challenges & GET /api/challenges
stageRouter.get('/challenges', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const data = loadStageData();
  const { status, genre, instrument, search } = req.query as Record<string, string>;

  const isAdmin = !!(req.user && (req.user.role === 'ADMIN' || req.user.role === 'OWNER'));

  // Normalize challenges with dynamically calculated UTC status
  let list = data.challenges.map(c => normalizeChallenge(c, isAdmin));

  // Regular users NEVER see draft challenges
  if (!isAdmin) {
    list = list.filter(c => c.status !== 'DRAFT');
  }

  // Filter by requested status
  if (status && status !== 'ALL') {
    list = list.filter(c => {
      if (status === 'SCHEDULED' || status === 'UPCOMING') {
        return c.status === 'UPCOMING';
      }
      if (status === 'CLOSED' || status === 'PAST') {
        return c.status === 'PAST';
      }
      return c.status === status;
    });
  }

  if (genre && genre !== 'ALL') {
    list = list.filter(c => c.genre.toLowerCase().includes(genre.toLowerCase()));
  }
  if (instrument && instrument !== 'ALL') {
    list = list.filter(c => c.instrument.toLowerCase().includes(instrument.toLowerCase()));
  }
  if (search && search.trim()) {
    const q = search.toLowerCase();
    list = list.filter(c => 
      c.title.toLowerCase().includes(q) ||
      c.brief.toLowerCase().includes(q) ||
      (c.tags && c.tags.some((t: string) => t.toLowerCase().includes(q)))
    );
  }

  res.json({ challenges: list });
});

// 2. GET /api/stage/challenges/:id & GET /api/challenges/:id
stageRouter.get('/challenges/:id', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const data = loadStageData();
  const found = data.challenges.find(c => c.id === req.params.id);
  if (!found) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const isAdmin = !!(req.user && (req.user.role === 'ADMIN' || req.user.role === 'OWNER'));
  const challenge = normalizeChallenge(found, isAdmin);

  // Hidden draft check for non-admins
  if (challenge.status === 'DRAFT' && !isAdmin) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const entries = data.entries[challenge.id] || [];
  res.json({ challenge, entries });
});

// 3. POST /api/stage/challenges/:id/entries (Authenticated user submit entry)
stageRouter.post('/challenges/:id/entries', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const challenge = data.challenges.find(c => c.id === req.params.id);
  if (!challenge) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const { title, audioUrl, description, duration } = req.body;
  if (!title) {
    res.status(400).json({ message: 'Entry title is required' });
    return;
  }

  const user = req.user!;
  const newEntry = {
    id: `entry-${Date.now()}`,
    challengeId: challenge.id,
    challengeTitle: challenge.title,
    artistId: user.id,
    artistName: user.fullName || user.username,
    artistUsername: user.username,
    artistAvatar: (user as any).avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user.fullName || user.username)}`,
    title,
    audioUrl: audioUrl || '',
    duration: duration || '03:15',
    waveform: [0.2, 0.4, 0.6, 0.8, 0.95, 0.7, 0.85, 0.6, 0.75, 0.9, 0.65, 0.5, 0.7, 0.8, 0.65, 0.4, 0.3, 0.2],
    description: description || 'Submitted entry for community review and votes.',
    votesCount: 1, // Author starts with 1 self-vote
    createdAt: new Date().toISOString()
  };

  if (!data.entries[challenge.id]) {
    data.entries[challenge.id] = [];
  }
  data.entries[challenge.id].unshift(newEntry);
  challenge.entriesCount = data.entries[challenge.id].length;

  // Record initial self-vote
  if (!data.votes[newEntry.id]) {
    data.votes[newEntry.id] = [];
  }
  data.votes[newEntry.id].push(user.id);

  saveStageData(data);

  res.status(201).json({ entry: newEntry, message: 'Entry submitted successfully!' });
});

// 4. POST /api/stage/entries/:id/vote (Authenticated user vote)
stageRouter.post('/entries/:id/vote', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const entryId = req.params.id;
  const userId = req.user!.id;

  if (!data.votes[entryId]) {
    data.votes[entryId] = [];
  }

  if (data.votes[entryId].includes(userId)) {
    res.status(400).json({ success: false, message: 'You have already voted for this entry.' });
    return;
  }

  data.votes[entryId].push(userId);

  // Update vote count on entry
  for (const cId in data.entries) {
    const entry = data.entries[cId].find((e: any) => e.id === entryId);
    if (entry) {
      entry.votesCount = data.votes[entryId].length;
      break;
    }
  }

  saveStageData(data);
  res.json({ success: true, votesCount: data.votes[entryId].length });
});

// 5. GET /api/stage/contests & GET /api/contests
stageRouter.get('/contests', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const data = loadStageData();
  const { status } = req.query as Record<string, string>;
  const isAdmin = !!(req.user && (req.user.role === 'ADMIN' || req.user.role === 'OWNER'));

  const nowUtc = Date.now();
  let list = data.contests.map(c => {
    let computedStatus = c.status || 'OPEN';
    if (c.status !== 'DRAFT') {
      const deadlineUtc = new Date(c.deadline).getTime();
      if (!isNaN(deadlineUtc) && nowUtc > deadlineUtc) {
        computedStatus = 'CLOSED';
      } else {
        computedStatus = 'OPEN';
      }
    }
    return {
      ...c,
      status: computedStatus
    };
  });

  if (!isAdmin) {
    list = list.filter(c => c.status !== 'DRAFT');
  }

  if (status && status !== 'ALL') {
    list = list.filter(c => c.status === status);
  }

  res.json({ contests: list });
});

// 6. GET /api/stage/contests/:id & GET /api/contests/:id
stageRouter.get('/contests/:id', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');

  const data = loadStageData();
  const contest = data.contests.find(c => c.id === req.params.id);
  if (!contest) {
    res.status(404).json({ message: 'Contest not found' });
    return;
  }
  const isAdmin = !!(req.user && (req.user.role === 'ADMIN' || req.user.role === 'OWNER'));
  if (contest.status === 'DRAFT' && !isAdmin) {
    res.status(404).json({ message: 'Contest not found' });
    return;
  }
  res.json({ contest });
});

// 7. GET /api/stage/leaderboard (Reads real registered users and computed points from db!)
stageRouter.get('/leaderboard', (req, res) => {
  // Query real registered users and profiles
  const profiles = db.getMusicians({}).profiles;
  const stageData = loadStageData();

  const currentSeason = stageData.seasons?.[0] || {
    id: 'season-2026-spring',
    name: 'Season 1: Foundation',
    year: 2026,
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-06-30T23:59:59.000Z',
    isActive: true
  };

  const rows = profiles.map((p) => {
    // Calculate real points from completed collabs, entries and peer votes
    let entryCount = 0;
    let votesReceived = 0;
    if (stageData.entries) {
      for (const cId in stageData.entries) {
        const userEntries = (stageData.entries[cId] || []).filter((e: any) => e.artistId === p.userId || e.artistId === p.id);
        entryCount += userEntries.length;
        votesReceived += userEntries.reduce((sum: number, e: any) => sum + (e.votesCount || 0), 0);
      }
    }
    const completedCollabs = p.completedCollaborationsCount || 0;
    const points = completedCollabs * 100 + entryCount * 50 + votesReceived * 20;

    return {
      artistId: p.userId || p.id,
      artistName: p.fullName || p.username,
      username: p.username,
      avatarUrl: p.avatarUrl || null,
      primaryProfession: p.primaryProfession || 'Musician',
      points,
      completedCollabs,
      challengesWon: 0,
      badges: (p as any).badges || [],
      seasonId: currentSeason.id
    };
  });

  // Sort by points descending, then collabs descending
  rows.sort((a, b) => b.points - a.points || b.completedCollabs - a.completedCollabs);

  // Assign ranks
  const rankedRows = rows.map((r, idx) => ({
    ...r,
    rank: idx + 1,
    previousRank: idx + 1
  }));

  res.json({
    rows: rankedRows,
    currentSeason,
    seasons: stageData.seasons || [currentSeason]
  });
});

// 8. GET /api/stage/entries/my (Current user entries)
stageRouter.get('/entries/my', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const userId = req.user!.id;

  const myEntries: any[] = [];
  for (const cId in data.entries) {
    const list = data.entries[cId].filter((e: any) => e.artistId === userId);
    myEntries.push(...list);
  }

  res.json({ entries: myEntries });
});

// =========================================================================
// ADMIN & OWNER ONLY ENDPOINTS (Guarded by requireRole('ADMIN', 'OWNER'))
// =========================================================================

// POST /api/stage/challenges & POST /api/challenges - Create Challenge (Defaults to DRAFT)
stageRouter.post('/challenges', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const body = req.body;

  const deadline = body.endAt || body.endDate;
  if (!body.title || !body.genre || !deadline) {
    res.status(400).json({ message: 'Title, genre, and end date (endAt/endDate) are required.' });
    return;
  }

  const startAt = body.startAt || body.startDate || new Date().toISOString();
  const endAt = deadline;
  const status = body.status || 'DRAFT'; // Newly created challenge is a draft by default

  const newChallenge = {
    id: `challenge-${Date.now()}`,
    title: body.title,
    tagline: body.tagline || body.brief?.slice(0, 80) || '',
    brief: body.brief || body.tagline || '',
    rules: Array.isArray(body.rules) ? body.rules : (body.rules ? [body.rules] : []),
    genre: body.genre,
    instrument: body.instrument || 'All Instruments',
    coverUrl: body.coverUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    status,
    startAt,
    endAt,
    startDate: startAt,
    endDate: endAt,
    tags: Array.isArray(body.tags) 
      ? body.tags 
      : (typeof body.tags === 'string' 
          ? body.tags.split(',').map((t: string) => t.trim()).filter(Boolean) 
          : [body.genre, body.instrument].filter(Boolean)),
    reward: body.reward || {
      badge: {
        id: `badge-${Date.now()}`,
        name: `${body.title} Champion`,
        description: `Won 1st place in ${body.title}`,
        iconName: 'Trophy',
        category: 'CHALLENGE',
        points: 500,
        tier: 'gold'
      },
      points: 500,
      spotlight: 'Hero spotlight on SWAR homepage'
    },
    stemPackUrl: body.stemPackUrl || '',
    stemPackName: body.stemPackName || '',
    stemPackSize: body.stemPackSize || '',
    stemCount: body.stemCount || 0,
    entriesCount: 0,
    votesCount: 0,
    featured: !!body.featured
  };

  data.challenges.unshift(newChallenge);
  saveStageData(data);

  const normalized = normalizeChallenge(newChallenge, true);
  res.status(201).json({ challenge: normalized, message: `Challenge created as ${status}.` });
});

// POST /api/stage/challenges/:id/publish & POST /api/challenges/:id/publish - Publish a Draft Challenge
stageRouter.post('/challenges/:id/publish', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const challenge = data.challenges.find(c => c.id === req.params.id);
  if (!challenge) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const nowUtc = Date.now();
  const startUtc = new Date(challenge.startAt || challenge.startDate || nowUtc).getTime();
  const targetStatus = (!isNaN(startUtc) && startUtc > nowUtc) ? 'UPCOMING' : 'LIVE';

  challenge.status = targetStatus;
  saveStageData(data);

  const normalized = normalizeChallenge(challenge, true);
  res.json({ challenge: normalized, message: `Challenge published successfully! Status is now ${targetStatus}.` });
});

// PUT /api/stage/challenges/:id - Update Challenge
stageRouter.put('/challenges/:id', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const idx = data.challenges.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const body = req.body;
  const startAt = body.startAt || body.startDate || data.challenges[idx].startAt || data.challenges[idx].startDate;
  const endAt = body.endAt || body.endDate || data.challenges[idx].endAt || data.challenges[idx].endDate;

  data.challenges[idx] = {
    ...data.challenges[idx],
    ...body,
    id: data.challenges[idx].id, // keep immutable id
    startAt,
    endAt,
    startDate: startAt,
    endDate: endAt,
    tags: Array.isArray(body.tags) 
      ? body.tags 
      : (typeof body.tags === 'string' 
          ? body.tags.split(',').map((t: string) => t.trim()).filter(Boolean) 
          : data.challenges[idx].tags)
  };

  saveStageData(data);
  const normalized = normalizeChallenge(data.challenges[idx], true);
  res.json({ challenge: normalized, message: 'Challenge updated successfully.' });
});

// DELETE /api/stage/challenges/:id - Delete Challenge
stageRouter.delete('/challenges/:id', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const idx = data.challenges.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  data.challenges.splice(idx, 1);
  delete data.entries[req.params.id];

  saveStageData(data);
  res.json({ success: true, message: 'Challenge deleted.' });
});

// POST /api/stage/challenges/:id/status - Update Challenge Status
stageRouter.post('/challenges/:id/status', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const challenge = data.challenges.find(c => c.id === req.params.id);
  if (!challenge) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const { status } = req.body;
  if (!['DRAFT', 'LIVE', 'UPCOMING', 'PAST', 'CLOSED', 'SCHEDULED'].includes(status)) {
    res.status(400).json({ message: 'Invalid status' });
    return;
  }

  challenge.status = (status === 'SCHEDULED' ? 'UPCOMING' : status === 'CLOSED' ? 'PAST' : status);
  saveStageData(data);
  const normalized = normalizeChallenge(challenge, true);
  res.json({ challenge: normalized, message: `Challenge status updated to ${challenge.status}.` });
});

// POST /api/stage/challenges/:id/winners - Announce Winners & Distribute Points
stageRouter.post('/challenges/:id/winners', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const challenge = data.challenges.find(c => c.id === req.params.id);
  if (!challenge) {
    res.status(404).json({ message: 'Challenge not found' });
    return;
  }

  const { winners } = req.body; // Array of { rank: 1|2|3, entryId: string, pointsWon: number }
  if (!Array.isArray(winners)) {
    res.status(400).json({ message: 'Winners must be an array.' });
    return;
  }

  challenge.status = 'PAST';
  challenge.winners = winners;
  saveStageData(data);

  res.json({ challenge, message: 'Winners announced and challenge closed.' });
});

// POST /api/stage/contests - Create Contest
stageRouter.post('/contests', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const body = req.body;

  if (!body.title || !body.deadline) {
    res.status(400).json({ message: 'Title and deadline are required.' });
    return;
  }

  const newContest = {
    id: `contest-${Date.now()}`,
    title: body.title,
    subtitle: body.subtitle || '',
    brief: body.brief || '',
    rules: Array.isArray(body.rules) ? body.rules : (body.rules ? [body.rules] : []),
    prizes: body.prizes || [],
    timeline: body.timeline || [],
    eligibility: body.eligibility || 'All verified musicians on SWAR.',
    sponsorName: body.sponsorName || 'SWAR Collective',
    coverUrl: body.coverUrl || 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1200&q=80',
    status: body.status || 'OPEN',
    deadline: body.deadline,
    entriesCount: 0,
    badge: body.badge || {
      id: `badge-${Date.now()}`,
      name: `${body.title} Winner`,
      description: `Official winner of ${body.title}`,
      iconName: 'Crown',
      category: 'CHALLENGE',
      points: 1000,
      tier: 'diamond'
    }
  };

  data.contests.unshift(newContest);
  saveStageData(data);

  res.status(201).json({ contest: newContest, message: 'Contest created successfully by admin.' });
});

// PUT /api/stage/contests/:id - Update Contest
stageRouter.put('/contests/:id', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const idx = data.contests.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ message: 'Contest not found' });
    return;
  }

  data.contests[idx] = {
    ...data.contests[idx],
    ...req.body,
    id: data.contests[idx].id
  };

  saveStageData(data);
  res.json({ contest: data.contests[idx], message: 'Contest updated successfully.' });
});

// DELETE /api/stage/contests/:id - Delete Contest
stageRouter.delete('/contests/:id', requireAuth, requireRole('ADMIN', 'OWNER'), (req: AuthenticatedRequest, res: Response) => {
  const data = loadStageData();
  const idx = data.contests.findIndex(c => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ message: 'Contest not found' });
    return;
  }

  data.contests.splice(idx, 1);
  saveStageData(data);
  res.json({ success: true, message: 'Contest deleted.' });
});
