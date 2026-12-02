import fs from 'fs';
import path from 'path';

const dataFilePath = path.resolve(__dirname, '../../swar-data.json');

const fictionalMusicians = [
  {
    user: {
      id: "user-ishaan-vocal",
      email: "ishaan.verma@swar.music",
      fullName: "Ishaan Verma",
      username: "ishaan_vocal",
      role: "USER",
      country: "India",
      city: "New Delhi",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      createdAt: "2026-11-15T10:00:00.000Z",
      isDemoAccount: false,
      isVerified: true
    },
    profile: {
      id: "profile-ishaan-vocal",
      userId: "user-ishaan-vocal",
      fullName: "Ishaan Verma",
      username: "ishaan_vocal",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      coverUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80",
      tagline: "Bridging Kirana Gharana classical ragas with ambient indie acoustics.",
      bio: "Trained under the Kirana Gharana tradition for 14 years. I craft original vocal lines, classical alaaps, and Sufi devotional melodies for contemporary indie and cinematic projects.",
      primaryProfession: "Singer & Vocalist",
      professions: ["Singer & Vocalist", "Composer", "Songwriter"],
      genres: ["Hindustani", "Sufi", "Indie"],
      skills: ["Khayal", "Alaap", "Harmonium", "Tarana", "Vocal Improvisation"],
      experienceLevel: "MASTER",
      yearsOfExperience: 14,
      country: "India",
      city: "New Delhi",
      languages: ["Hindi", "Urdu", "English"],
      availability: "AVAILABLE",
      remoteAvailable: true,
      isDemoAccount: false,
      isVerified: true,
      socialLinks: {},
      portfolio: [
        {
          id: "track-ishaan-1",
          type: "AUDIO",
          title: "Raag Yaman in Midnight Echoes",
          genre: "Hindustani Ambient",
          duration: "03:42",
          audioKey: "classical_vocal_alaap",
          description: "Night raga improvisations over analog tape delay and warm droning tanpura."
        },
        {
          id: "track-ishaan-2",
          type: "AUDIO",
          title: "Sufi Cadence in Rain",
          genre: "Sufi Fusion",
          duration: "04:10",
          audioKey: "sufi_fusion_vocals",
          description: "Urdu poetic nazm woven with acoustic guitar chords and organic percussion."
        }
      ],
      endorsements: [],
      achievements: ["Sangeet Ratna Fellow", "SWAR Featured Artist"],
      completedCollaborationsCount: 8,
      followersCount: 1420,
      followingCount: 38,
      collaborationPreferences: {
        seekingProfessions: ["Music Producer", "Acoustic Guitarist"],
        preferredDAW: "Logic Pro",
        workingStyle: "Spiritual, spontaneous and dedicated to pure intonation.",
        compensationPreference: "50/50 Master & Publishing Splits"
      },
      updatedAt: new Date().toISOString()
    }
  },
  {
    user: {
      id: "user-ananya-strings",
      email: "ananya.iyer@swar.music",
      fullName: "Ananya Iyer",
      username: "ananya_strings",
      role: "USER",
      country: "India",
      city: "Chennai",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      createdAt: "2026-11-16T12:00:00.000Z",
      isDemoAccount: false,
      isVerified: true
    },
    profile: {
      id: "profile-ananya-strings",
      userId: "user-ananya-strings",
      fullName: "Ananya Iyer",
      username: "ananya_strings",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      coverUrl: "https://images.unsplash.com/photo-1465847899084-d164df4dedc6?auto=format&fit=crop&w=1200&q=80",
      tagline: "Carnatic gamakas woven with contemporary electronic basslines and ambient soundscapes.",
      bio: "Classical South Indian acoustic and electric violinist. Exploring microtonal ornamentation, algorithmic delays, and organic textures for indie and neo-classical records.",
      primaryProfession: "Violinist",
      professions: ["Violinist", "Composer"],
      genres: ["Carnatic", "Fusion", "Ambient"],
      skills: ["Carnatic Violin", "Electric 5-String", "Bowed Textures", "String Arrangements"],
      experienceLevel: "ADVANCED",
      yearsOfExperience: 11,
      country: "India",
      city: "Chennai",
      languages: ["Tamil", "English", "Hindi"],
      availability: "AVAILABLE",
      remoteAvailable: true,
      isDemoAccount: false,
      isVerified: true,
      socialLinks: {},
      portfolio: [
        {
          id: "track-ananya-1",
          type: "AUDIO",
          title: "Kalyani Awakening (Violin & Sub-Bass)",
          genre: "Carnatic Ambient",
          duration: "03:18",
          audioKey: "violin_carnatic_ambient",
          description: "Intricate Carnatic glides over warm modular synth drones."
        }
      ],
      endorsements: [],
      achievements: ["All India Radio Gold Artist", "Independent Film Score Contributor"],
      completedCollaborationsCount: 12,
      followersCount: 980,
      followingCount: 42,
      collaborationPreferences: {
        seekingProfessions: ["Beat Maker", "Electronic Producer"],
        preferredDAW: "Ableton Live",
        workingStyle: "Detail-oriented with focus on emotional dynamics and acoustic clarity.",
        compensationPreference: "Open to co-writes & royalty splits"
      },
      updatedAt: new Date().toISOString()
    }
  },
  {
    user: {
      id: "user-devraj-beats",
      email: "devraj.gill@swar.music",
      fullName: "Devraj Gill",
      username: "devraj_beats",
      role: "USER",
      country: "India",
      city: "Chandigarh",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      createdAt: "2026-11-17T08:00:00.000Z",
      isDemoAccount: false,
      isVerified: true
    },
    profile: {
      id: "profile-devraj-beats",
      userId: "user-devraj-beats",
      fullName: "Devraj Gill",
      username: "devraj_beats",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      coverUrl: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80",
      tagline: "Deep acoustic dholak and tabla cadences driven by modern analog drum machines.",
      bio: "Rhythm designer fusing traditional Punjabi folk percussion with underground hip-hop swing. Recorded live in Chandigarh with custom mic placements.",
      primaryProfession: "Drummer & Percussionist",
      professions: ["Drummer & Percussionist", "Beat Maker", "Music Producer"],
      genres: ["Punjabi Folk", "Hip-Hop", "Electronic"],
      skills: ["Dholak", "Tabla", "808 Programming", "Live Percussion Stems"],
      experienceLevel: "ADVANCED",
      yearsOfExperience: 9,
      country: "India",
      city: "Chandigarh",
      languages: ["Punjabi", "Hindi", "English"],
      availability: "AVAILABLE",
      remoteAvailable: true,
      isDemoAccount: false,
      isVerified: true,
      socialLinks: {},
      portfolio: [
        {
          id: "track-devraj-1",
          type: "AUDIO",
          title: "Punjab Groove 124 (Analog & Acoustic Stems)",
          genre: "Folk Hip-Hop",
          duration: "02:54",
          audioKey: "percussion_dholak_tabla",
          description: "Live swinging dholak swing syncopated with punchy tape-saturated bass drums."
        }
      ],
      endorsements: [],
      achievements: ["Featured Beatmaker 2026"],
      completedCollaborationsCount: 15,
      followersCount: 1150,
      followingCount: 50,
      collaborationPreferences: {
        seekingProfessions: ["Lyricist", "Singer & Vocalist"],
        preferredDAW: "FL Studio & Ableton",
        workingStyle: "Heavy groove, live swing, dynamic stems ready to drop into any DAW.",
        compensationPreference: "50/50 Splits"
      },
      updatedAt: new Date().toISOString()
    }
  },
  {
    user: {
      id: "user-tara-songwriter",
      email: "tara.sen@swar.music",
      fullName: "Tara Sen",
      username: "tara_songwriter",
      role: "USER",
      country: "India",
      city: "Mumbai",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
      createdAt: "2026-11-17T15:00:00.000Z",
      isDemoAccount: false,
      isVerified: false
    },
    profile: {
      id: "profile-tara-songwriter",
      userId: "user-tara-songwriter",
      fullName: "Tara Sen",
      username: "tara_songwriter",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
      coverUrl: "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1200&q=80",
      tagline: "Poetic bilingual lyricism and fingerstyle acoustic storytelling.",
      bio: "Independent songwriter and guitarist based out of Bandra. Writing intimate narratives on urban life, longing, and monsoons in Hindustani and English.",
      primaryProfession: "Songwriter",
      professions: ["Songwriter", "Lyricist", "Guitarist"],
      genres: ["Indie", "Pop", "Acoustic"],
      skills: ["Fingerstyle Acoustic Guitar", "Poetic Lyrics", "Vocal Harmonies"],
      experienceLevel: "INTERMEDIATE",
      yearsOfExperience: 5,
      country: "India",
      city: "Mumbai",
      languages: ["Hindi", "English", "Bengali"],
      availability: "AVAILABLE",
      remoteAvailable: true,
      isDemoAccount: false,
      isVerified: false,
      socialLinks: {},
      portfolio: [
        {
          id: "track-tara-1",
          type: "AUDIO",
          title: "Bilingual Monsoons (Acoustic Demo)",
          genre: "Indie Acoustic",
          duration: "03:15",
          audioKey: "acoustic_guitar_fingerstyle",
          description: "Intimate acoustic guitar in DADGAD tuning with warm vocal harmonies."
        }
      ],
      endorsements: [],
      achievements: ["Community Member - Profile Activated"],
      completedCollaborationsCount: 4,
      followersCount: 620,
      followingCount: 65,
      collaborationPreferences: {
        seekingProfessions: ["Music Producer", "Violinist"],
        preferredDAW: "GarageBand & Logic",
        workingStyle: "Collaborative, warm, lyrical focus.",
        compensationPreference: "Revenue splits & co-writes"
      },
      updatedAt: new Date().toISOString()
    }
  },
  {
    user: {
      id: "user-marcus-keys",
      email: "marcus.sterling@swar.music",
      fullName: "Marcus Sterling",
      username: "marcus_keys",
      role: "USER",
      country: "United Kingdom",
      city: "London",
      avatarUrl: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80",
      createdAt: "2026-11-18T09:00:00.000Z",
      isDemoAccount: false,
      isVerified: true
    },
    profile: {
      id: "profile-marcus-keys",
      userId: "user-marcus-keys",
      fullName: "Marcus Sterling",
      username: "marcus_keys",
      avatarUrl: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80",
      coverUrl: "https://images.unsplash.com/photo-1520523839898-5071270509ba?auto=format&fit=crop&w=1200&q=80",
      tagline: "Modal jazz harmonies, Fender Rhodes textures, and lush synthesizer chords.",
      bio: "Keyboardist and sound designer fascinated by Eastern modal scales and raga structures. Looking to exchange Rhodes chords and analog synth beds with Indian instrumentalists.",
      primaryProfession: "Pianist & Keyboardist",
      professions: ["Pianist & Keyboardist", "Music Producer", "Composer"],
      genres: ["Jazz", "Neo-Soul", "Electronic"],
      skills: ["Fender Rhodes", "Moog Synthesizer", "Modal Harmony", "Neo-Soul Voicings"],
      experienceLevel: "PROFESSIONAL",
      yearsOfExperience: 10,
      country: "United Kingdom",
      city: "London",
      languages: ["English", "French"],
      availability: "OPEN_TO_COLLAB",
      remoteAvailable: true,
      isDemoAccount: false,
      isVerified: true,
      socialLinks: {},
      portfolio: [
        {
          id: "track-marcus-1",
          type: "AUDIO",
          title: "Blue Hour (Fender Rhodes & Synth Bed)",
          genre: "Neo-Soul Jazz",
          duration: "03:30",
          audioKey: "lofi_electric_piano",
          description: "Warm Rhodes chords layered over lush Prophet-6 analog pads."
        }
      ],
      endorsements: [],
      achievements: ["Royal Academy of Music Alum"],
      completedCollaborationsCount: 18,
      followersCount: 1650,
      followingCount: 88,
      collaborationPreferences: {
        seekingProfessions: ["Singer & Vocalist", "Violinist"],
        preferredDAW: "Ableton Live & Pro Tools",
        workingStyle: "Exploratory, musically rich, open to cross-continental remote sessions.",
        compensationPreference: "50/50 Splits"
      },
      updatedAt: new Date().toISOString()
    }
  }
];

const newCollabRequests = [
  {
    id: "collab-req-ishaan-ananya",
    senderId: "user-ishaan-vocal",
    sender: {
      id: "user-ishaan-vocal",
      fullName: "Ishaan Verma",
      username: "ishaan_vocal",
      avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
      profession: "Singer & Vocalist"
    },
    recipientId: "user-ananya-strings",
    recipient: {
      id: "user-ananya-strings",
      fullName: "Ananya Iyer",
      username: "ananya_strings",
      avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
      profession: "Violinist"
    },
    projectTitle: "Midnight Yaman & Kalyani Dialogue",
    projectConcept: "Fusing North Indian Yaman vocal alaap with South Indian Kalyani violin gamakas over ambient modular synth textures.",
    targetGenre: "Hindustani & Carnatic Fusion",
    roleRequested: "Violinist",
    collaborationType: "REMOTE",
    compensationType: "ROYALTY_SPLIT",
    budget: "50% Master / 50% Publishing",
    expectedContribution: "Solo violin takes, improvised call-and-response stems, and harmonic string layers.",
    attachments: [],
    timeline: "2-3 weeks",
    status: "ACCEPTED",
    createdAt: "2026-11-18T14:20:00.000Z",
    updatedAt: "2026-11-18T16:00:00.000Z"
  },
  {
    id: "collab-req-devraj-tara",
    senderId: "user-devraj-beats",
    sender: {
      id: "user-devraj-beats",
      fullName: "Devraj Gill",
      username: "devraj_beats",
      avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
      profession: "Drummer & Percussionist"
    },
    recipientId: "user-tara-songwriter",
    recipient: {
      id: "user-tara-songwriter",
      fullName: "Tara Sen",
      username: "tara_songwriter",
      avatarUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
      profession: "Songwriter"
    },
    projectTitle: "Urban Monsoon Acoustic Beat Tape",
    projectConcept: "Taking Tara's fingerstyle acoustic chords and layering organic Punjabi folk percussion, subtle tabla beats, and lo-fi warmth.",
    targetGenre: "Indie Folk & Hip-Hop",
    roleRequested: "Songwriter",
    collaborationType: "REMOTE",
    compensationType: "ROYALTY_SPLIT",
    budget: "Equal Co-write Splits",
    expectedContribution: "Acoustic rhythm guitar stems and guide vocal melodies.",
    attachments: [],
    timeline: "3 weeks",
    status: "PENDING",
    createdAt: "2026-11-19T09:30:00.000Z",
    updatedAt: "2026-11-19T09:30:00.000Z"
  }
];

const newNotifications = [
  {
    id: "notif-ishaan-welcome",
    userId: "user-ishaan-vocal",
    title: "Welcome to SWAR Collective",
    message: "Your Kirana Gharana vocal profile has been activated on the collective network.",
    type: "SYSTEM",
    link: "/explore/ishaan_vocal",
    read: true,
    createdAt: "2026-11-15T10:05:00.000Z"
  },
  {
    id: "notif-ananya-collab",
    userId: "user-ananya-strings",
    title: "Proposal Accepted: Midnight Yaman Dialogue",
    message: "Ishaan Verma and you are now active collaboration partners on 'Midnight Yaman & Kalyani Dialogue'.",
    type: "COLLAB_ACCEPTED",
    link: "/dashboard/collaborations",
    read: false,
    createdAt: "2026-11-18T16:00:00.000Z"
  }
];

const currentRaw = fs.readFileSync(dataFilePath, 'utf-8');
const parsed = JSON.parse(currentRaw);

parsed.users = fictionalMusicians.map(m => m.user);
parsed.profiles = fictionalMusicians.map(m => m.profile);
parsed.collabRequests = newCollabRequests;
parsed.notifications = newNotifications;
parsed.follows = [
  { followerId: "user-ananya-strings", followingId: "user-ishaan-vocal", createdAt: "2026-11-17T11:00:00.000Z" },
  { followerId: "user-tara-songwriter", followingId: "user-ishaan-vocal", createdAt: "2026-11-18T12:00:00.000Z" }
];
parsed.favourites = [
  { userId: "user-ishaan-vocal", musicianId: "user-ananya-strings", createdAt: "2026-11-18T13:00:00.000Z" }
];

fs.writeFileSync(dataFilePath, JSON.stringify(parsed, null, 2), 'utf-8');
console.log('✓ Successfully populated swar-data.json with fictional indie musicians!');
