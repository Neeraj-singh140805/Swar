import { Badge, Challenge, Contest, Entry, LeaderboardRow, Season } from './types';

export const MOCK_BADGES: Record<string, Badge> = {
  stageWinner: {
    id: 'badge-stage-winner',
    name: 'Stage Champion',
    description: 'Finished 1st in an official SWAR weekly challenge',
    iconName: 'Trophy',
    category: 'CHALLENGE',
    points: 500,
    tier: 'gold'
  },
  ragaMaster: {
    id: 'badge-raga-master',
    name: 'Raga Innovator',
    description: 'Blended microtonal classical ragas with contemporary production',
    iconName: 'Music',
    category: 'CHALLENGE',
    points: 300,
    tier: 'gold'
  },
  tihaiPrecision: {
    id: 'badge-tihai-precision',
    name: 'Tihai Precision',
    description: 'Locked 3 complex rhythmic cadences into a collaborative master',
    iconName: 'Flame',
    category: 'COLLABORATION',
    points: 200,
    tier: 'silver'
  },
  stemWizard: {
    id: 'badge-stem-wizard',
    name: 'Stem Wizard',
    description: 'Released 10+ master quality stems into the collective library',
    iconName: 'Sparkles',
    category: 'COMMUNITY',
    points: 250,
    tier: 'gold'
  },
  tenCollabs: {
    id: 'badge-10-collabs',
    name: '10-Collab Club',
    description: 'Successfully released 10 mutual master collaborations',
    iconName: 'Users',
    category: 'COLLABORATION',
    points: 400,
    tier: 'diamond'
  },
  risingStar: {
    id: 'badge-rising-star',
    name: 'Rising Star',
    description: 'Top 10 leaderboard climber this season',
    iconName: 'TrendingUp',
    category: 'STREAK',
    points: 150,
    tier: 'bronze'
  },
  communityFavorite: {
    id: 'badge-community-fav',
    name: 'Community Voice',
    description: 'Received over 200 peer votes across weekly challenges',
    iconName: 'Heart',
    category: 'COMMUNITY',
    points: 200,
    tier: 'silver'
  }
};

export const MOCK_SEASONS: Season[] = [
  {
    id: 'season-2026-monsoon',
    name: 'Season 2: Monsoon Resonance',
    year: 2026,
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: '2026-12-31T23:59:59.000Z',
    isActive: true
  },
  {
    id: 'season-2026-spring',
    name: 'Season 1: First Swara',
    year: 2026,
    startDate: '2026-01-01T00:00:00.000Z',
    endDate: '2026-05-31T23:59:59.000Z',
    isActive: false
  }
];

// Deadlines: challenge 1 is set to 16.5 hours from NOW so it triggers the marigold <24h state!
const now = new Date();
const deadlineUnder24h = new Date(now.getTime() + 16.5 * 60 * 60 * 1000).toISOString();
const deadlineIn4Days = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000).toISOString();
const pastDateOneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
const pastDateTwoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();

export const MOCK_CHALLENGES: Challenge[] = [
  {
    id: 'challenge-bhairav-dusk',
    title: 'Bhairav at Dusk: Ambient Raga Fusion',
    tagline: 'Flip morning raga vocal stems into an expansive sunset ambient landscape',
    brief: 'Raag Bhairav is traditionally awakened at dawn with sharp komal Rishabh and Dhaivat gamakas. Your challenge is to invert that solemn dawn aura into a deep, atmospheric dusk twilight sonic poem. Use Ishaan Verma’s uncompressed 24-bit vocal alaap stem, add your own instrument or beats, and keep the master under 4 minutes.',
    rules: [
      'Must incorporate at least 30 seconds of the provided Ishaan Verma Bhairav stem.',
      'Total submission length between 2:00 and 4:30 minutes.',
      'Audio format: 24-bit WAV or uncompressed 320kbps MP3.',
      'Original instrumentation, live acoustics or analog synth sound design welcome.',
      'Peer votes are weighted by collaborative experience level.'
    ],
    genre: 'Ambient / Classical Fusion',
    instrument: 'Vocals & Synth',
    coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    status: 'LIVE',
    startDate: pastDateOneWeekAgo,
    endDate: deadlineUnder24h, // Live under 24 hours!
    reward: {
      badge: MOCK_BADGES.stageWinner,
      points: 500,
      spotlight: 'Hero spotlight on SWAR homepage + Stem bundle inclusion'
    },
    stemPackUrl: '/stems/bhairav-dusk-pack.zip',
    stemPackName: 'SWAR_Bhairav_Alaap_24bit_Stems.zip',
    stemPackSize: '42.8 MB',
    stemCount: 4,
    entriesCount: 19,
    votesCount: 342,
    featured: true
  },
  {
    id: 'challenge-tabla-chop-124',
    title: 'The 124 BPM Tabla Chop: Leftfield Beats',
    tagline: 'Slice Devraj Gill’s Teentaal acoustic recordings into hard-hitting broken beats',
    brief: 'Acoustic Indian percussion has intricate polyrhythmic micro-dynamics. Devraj Gill recorded high-velocity Bayan drags and Dayan strokes at 124 BPM in a resonant wooden chamber. Re-sample, chop, reverse, and saturate them into a kinetic dancefloor or lo-fi head-nodder.',
    rules: [
      'Use at least two rhythmic phrases from the Teentaal stem pack.',
      'Tempo must remain between 120 and 128 BPM.',
      'All original bass, chords, or vocal chops must be cleared or self-composed.',
      'Maximum track length 3:30 minutes.'
    ],
    genre: 'Electronic / Beats',
    instrument: 'Tabla & Percussion',
    coverUrl: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
    status: 'LIVE',
    startDate: pastDateOneWeekAgo,
    endDate: deadlineIn4Days,
    reward: {
      badge: MOCK_BADGES.tihaiPrecision,
      points: 350,
      spotlight: 'Release via SWAR Sounds Collective EP'
    },
    stemPackUrl: '/stems/tabla-124-pack.zip',
    stemPackName: 'Devraj_Teentaal_124BPM_Stems.zip',
    stemPackSize: '36.4 MB',
    stemCount: 3,
    entriesCount: 14,
    votesCount: 218,
    featured: false
  },
  {
    id: 'challenge-sufi-voices-upcoming',
    title: 'Sufi Echoes: Urdu Nazm & Acoustic Cello',
    tagline: 'Compose an introspective acoustic suite around Tara Sen’s Urdu spoken verses',
    brief: 'Exploring loneliness and the monsoon in Awadh. Tara Sen has recorded three stanzas of original nazm poetry with delicate rhythmic cadence. Pair her voice with acoustic strings, piano, or esraj.',
    rules: [
      'Keep vocal clarity pristine with minimum vocal pitch-correction.',
      'Acoustic or neo-classical arrangement.',
      'Submissions open this Friday.'
    ],
    genre: 'Poetic Folk / Acoustic',
    instrument: 'Lyrics & Cello',
    coverUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
    status: 'UPCOMING',
    startDate: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    endDate: new Date(now.getTime() + 10 * 24 * 60 * 60 * 1000).toISOString(),
    reward: {
      badge: MOCK_BADGES.ragaMaster,
      points: 400,
      spotlight: 'Live performance slot at SWAR Baithak Delhi'
    },
    entriesCount: 0,
    votesCount: 0,
    featured: false
  },
  {
    id: 'challenge-monsoon-malhar-past',
    title: 'Monsoon Malhar: 48-Hour Stem Flip',
    tagline: 'The legendary flash contest celebrating rain, thunderstorms, and Raag Megh',
    brief: 'Over 48 hours, 38 producers and instrumentalists across Mumbai, Bengaluru, and Kolkata flipped Ananya Iyer’s drenched violin phrases into cinematic soundtracks.',
    rules: [
      'Complete in 48 hours.',
      'Must feature Ananya’s Megh Malhar theme.'
    ],
    genre: 'Cinematic Classical',
    instrument: 'Violin & Orchestral',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    status: 'PAST',
    startDate: pastDateTwoWeeksAgo,
    endDate: pastDateOneWeekAgo,
    reward: {
      badge: MOCK_BADGES.stageWinner,
      points: 500,
      spotlight: 'Vinyl pressing on SWAR 001'
    },
    entriesCount: 38,
    votesCount: 890,
    featured: false,
    winners: [
      {
        rank: 1,
        entryId: 'entry-past-1',
        artistId: 'user-kabir',
        artistName: 'Kabir Mehta',
        artistUsername: 'kabir_producer',
        avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
        entryTitle: 'Thunder Over Malabar (Monsoon Rework)',
        audioUrl: '',
        pointsWon: 500
      },
      {
        rank: 2,
        entryId: 'entry-past-2',
        artistId: 'user-ananya',
        artistName: 'Ananya Iyer',
        artistUsername: 'ananya_strings',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
        entryTitle: 'Megh Raindance in 7/8',
        audioUrl: '',
        pointsWon: 300
      },
      {
        rank: 3,
        entryId: 'entry-past-3',
        artistId: 'user-devraj',
        artistName: 'Devraj Gill',
        artistUsername: 'devraj_beats',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
        entryTitle: 'Bayan Tremors (Live Lo-Fi)',
        audioUrl: '',
        pointsWon: 150
      }
    ]
  }
];

export const MOCK_CONTESTS: Contest[] = [
  {
    id: 'contest-indie-anthem-2026',
    title: 'The All-India Indie Collective Anthem 2026',
    sponsorName: 'Sennheiser & Soundcraft',
    sponsorLogo: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=150&q=80',
    heroImage: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    description: 'An open pan-Indian invitation to build a definitive 6-artist collective single. Six finalists from different disciplines (Vocal, Strings, Beats, Lyrics, Mixing, Production) will collaborate remotely on a shared DAW session, mentored by veteran independent producers.',
    eligibility: 'All verified musicians on SWAR with at least 1 completed profile stem and 1 accepted proposal.',
    prizes: [
      {
        rank: 'Winner Collective (6 Artists)',
        reward: '₹2,50,000 Studio Production Grant + 500 Ltd Edition 12" Vinyl Pressings',
        description: 'Co-credited master release with 50/50 publishing and global DSP distribution.'
      },
      {
        rank: 'Runners-up (6 Artists)',
        reward: 'Sennheiser MK4 Studio Condenser Mics + Soundcraft Notepad Mixers',
        description: 'Hardware gear bundle delivered to each collaborator.'
      },
      {
        rank: 'Community Choice',
        reward: 'SWAR Golden Ears Plaque + 1,000 Leaderboard Points',
        description: 'Elected purely by peer voting across the collective.'
      }
    ],
    timeline: [
      { phase: 'Registrations & Solo Auditions', date: 'June 1 – June 28', status: 'ACTIVE' },
      { phase: 'Peer Shortlisting & Matchmaking', date: 'July 1 – July 10', status: 'UPCOMING' },
      { phase: '48-Hour Live Collab Studio', date: 'July 15 – July 17', status: 'UPCOMING' },
      { phase: 'Master Release & Vinyl Showcase', date: 'August 15', status: 'UPCOMING' }
    ],
    status: 'OPEN',
    registeredCount: 142,
    deadline: '2026-06-28T23:59:59.000Z',
    rules: [
      'Collaborations must be executed via the SWAR studio multitrack workspace.',
      'Equal 50/50 royalty split contract signed between all participating finalists.',
      'Zero ghost producers: stems must be provided with complete DAW session snapshots.'
    ],
    submissionFormat: 'Multi-stem master package + 24-bit WAV preview.'
  },
  {
    id: 'contest-raag-to-reel',
    title: 'Raag to Reel: Cinematic Film Scoring Sprint',
    sponsorName: 'NFDC & Waves Audio',
    heroImage: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80',
    description: 'Score a 3-minute psychological thriller sequence set in the backwaters of Kerala, using traditional Carnatic instrumentation mixed with high-tension analog synth bass.',
    eligibility: 'Open to composers, violinists, and sound designers.',
    prizes: [
      {
        rank: '1st Place',
        reward: '₹1,00,000 + Waves Mercury Plugin Suite Bundle',
        description: 'Scoring contract for an upcoming NFDC independent short.'
      },
      {
        rank: '2nd Place',
        reward: '₹50,000 + Waves Abbey Road Collection',
        description: 'Featured showcase in Film Sound India.'
      }
    ],
    timeline: [
      { phase: 'Brief & Video Cut Released', date: 'July 1', status: 'UPCOMING' },
      { phase: 'Score Submissions Close', date: 'July 21', status: 'UPCOMING' },
      { phase: 'Jury Panel Deliberation', date: 'July 28', status: 'UPCOMING' }
    ],
    status: 'OPEN',
    registeredCount: 88,
    deadline: '2026-07-21T23:59:59.000Z',
    rules: [
      'Synced to the provided 24fps reference video cut.',
      'Audio mixing at standard -14 LUFS integrated.'
    ],
    submissionFormat: 'Stereo audio master synced to MP4 picture.'
  }
];

export const MOCK_ENTRIES: Record<string, Entry[]> = {};

export const MOCK_LEADERBOARD: LeaderboardRow[] = [];
