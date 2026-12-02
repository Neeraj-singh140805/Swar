import { Router, Response } from 'express';
import { db } from '../db/database';
import { RadioTrack } from '../../../shared/types';

export const radioRouter = Router();

// Curated, verified Audius full-length classical, raga, and fusion tracks
const VERIFIED_AUDIUS_TRACKS: RadioTrack[] = [
  {
    id: 'audius-p5RXo1z',
    title: 'Soundscape #25 - Heavenly Violin And Sitar',
    artistName: 'Violin Soundscapes',
    artistUsername: 'ViolinSoundscapes',
    artistAvatar: 'https://v.monophonic.digital/content/01KAQEKSZJMWF3SMGC4AR03C8V/480x480.jpg',
    genre: 'Ambient / Indian Fusion',
    coverUrl: 'https://v.monophonic.digital/content/01KAQEKSZJMWF3SMGC4AR03C8V/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/p5RXo1z/stream?app_name=swar',
    duration: '07:52',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-xQMKw',
    title: 'Calming Sitar Meditation',
    artistName: 'sketchandjam',
    artistUsername: 'sketchandjam',
    artistAvatar: 'https://val016.open-audio-validator.com/content/QmWwtoVnQXyVXvvJK81N61nuSD712wF6GGiAUs8XpEHxc4/480x480.jpg',
    genre: 'World Classical',
    coverUrl: 'https://val016.open-audio-validator.com/content/QmWwtoVnQXyVXvvJK81N61nuSD712wF6GGiAUs8XpEHxc4/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/xQMKw/stream?app_name=swar',
    duration: '05:26',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-NkbM4',
    title: 'Sitar Melody in D Minor',
    artistName: 'SinolBeat',
    artistUsername: 'Sinol',
    artistAvatar: 'https://val003.open-audio-validator.com/content/Qmeb6pBFaZg1ubGnfGwrHZdX2EdGprSL7e1WgZ17vAgFW3/480x480.jpg',
    genre: 'World / Fusion',
    coverUrl: 'https://val003.open-audio-validator.com/content/Qmeb6pBFaZg1ubGnfGwrHZdX2EdGprSL7e1WgZ17vAgFW3/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/NkbM4/stream?app_name=swar',
    duration: '04:17',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-73309',
    title: 'Dr Tikov & Mantrix - Sitar Chill Beat',
    artistName: 'Samhara Dev',
    artistUsername: 'samharadev',
    artistAvatar: 'https://v.monophonic.digital/content/QmNmk9kiNKCqVVPvkZBhM8nUnFrExEs71qye1Q1ZS3FQLn/480x480.jpg',
    genre: 'Lo-Fi / Sitar Fusion',
    coverUrl: 'https://v.monophonic.digital/content/QmNmk9kiNKCqVVPvkZBhM8nUnFrExEs71qye1Q1ZS3FQLn/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/73309/stream?app_name=swar',
    duration: '03:48',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-3RR5E',
    title: 'Dr Tikov, Mantrix - Sitar Beat',
    artistName: 'Dr Tikov',
    artistUsername: 'drtikov',
    artistAvatar: 'https://audius-creator-16.theblueprint.xyz/content/QmXQigkvxVtbrXCnhackMkNHyC56Sjz9PsdC8VyqL5EjVA/480x480.jpg',
    genre: 'Electronic Classical',
    coverUrl: 'https://audius-creator-16.theblueprint.xyz/content/QmXQigkvxVtbrXCnhackMkNHyC56Sjz9PsdC8VyqL5EjVA/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/3RR5E/stream?app_name=swar',
    duration: '03:48',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-jZywZ',
    title: 'Sitar Resonance & Rhythm',
    artistName: 'Lipinski',
    artistUsername: 'lipinski',
    artistAvatar: 'https://audius-content-14.figment.io/content/QmYQCEN2KeDUv8sNH7ftqfeuPbc5fxbiY6n1iYiWEuMujB/480x480.jpg',
    genre: 'Electronic Fusion',
    coverUrl: 'https://audius-content-14.figment.io/content/QmYQCEN2KeDUv8sNH7ftqfeuPbc5fxbiY6n1iYiWEuMujB/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/jZywZ/stream?app_name=swar',
    duration: '03:06',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-92zGa',
    title: 'Mikes Revenge - Sitar Groove',
    artistName: 'Mikes Revenge',
    artistUsername: 'MikesRevenge',
    artistAvatar: 'https://v.monophonic.digital/content/Qmag1DjNUrqCmNcANQrmK6QoZQhRzHPRHBMbuywLVWA6jM/480x480.jpg',
    genre: 'Trap Classical',
    coverUrl: 'https://v.monophonic.digital/content/Qmag1DjNUrqCmNcANQrmK6QoZQhRzHPRHBMbuywLVWA6jM/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/92zGa/stream?app_name=swar',
    duration: '02:46',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-93r70',
    title: 'Dr Tikov & Mantrix - Sitar Chillhop',
    artistName: 'Samhara Dev',
    artistUsername: 'samharadev',
    artistAvatar: 'https://audius-content-5.figment.io/content/QmYZtPf82ptmUEf79RfmQLFp5XiedQsWBCAAird2z28ux9/480x480.jpg',
    genre: 'Lo-Fi / Chillhop',
    coverUrl: 'https://audius-content-5.figment.io/content/QmYZtPf82ptmUEf79RfmQLFp5XiedQsWBCAAird2z28ux9/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/93r70/stream?app_name=swar',
    duration: '02:28',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-O6V3l',
    title: 'Dr Tikov & Mantrix - Sitar Raga Sunset',
    artistName: 'Dr Tikov',
    artistUsername: 'drtikov',
    artistAvatar: 'https://val007.open-audio-validator.com/content/Qmaa7QM5LhXeb7YpdZf2PdAiRvk2YhUPbWeUqKFVikUkea/480x480.jpg',
    genre: 'Lo-Fi / Sitar',
    coverUrl: 'https://val007.open-audio-validator.com/content/Qmaa7QM5LhXeb7YpdZf2PdAiRvk2YhUPbWeUqKFVikUkea/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/O6V3l/stream?app_name=swar',
    duration: '02:28',
    source: 'COMMUNITY'
  },
  {
    id: 'audius-O7zWyRl',
    title: 'Dr Tikov & Retrograde - Sitar Chillhop',
    artistName: 'Dr Tikov',
    artistUsername: 'drtikov',
    artistAvatar: 'https://audius-creator-5.theblueprint.xyz/content/01JZ34E2415S21EAT344903F5V/480x480.jpg',
    genre: 'Lo-Fi Fusion',
    coverUrl: 'https://audius-creator-5.theblueprint.xyz/content/01JZ34E2415S21EAT344903F5V/480x480.jpg',
    audioUrl: 'https://discoveryprovider.audius.co/v1/tracks/O7zWyRl/stream?app_name=swar',
    duration: '02:15',
    source: 'COMMUNITY'
  }
];

// In-memory cache for live dynamic Audius tracks
let cachedDynamicTracks: RadioTrack[] = [];
let lastFetchTime = 0;
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

async function fetchDynamicAudiusTracks(): Promise<RadioTrack[]> {
  const now = Date.now();
  if (cachedDynamicTracks.length > 0 && (now - lastFetchTime) < CACHE_TTL_MS) {
    return cachedDynamicTracks;
  }

  const queries = ['sitar', 'raga', 'tabla', 'flute', 'indian fusion'];
  const fetched: RadioTrack[] = [];

  for (const q of queries) {
    try {
      const res = await fetch(`https://discoveryprovider.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&app_name=swar`, {
        signal: AbortSignal.timeout(4000)
      });
      if (!res.ok) continue;
      const json: any = await res.json();
      const items = json?.data || [];

      for (const t of items) {
        if (t.duration >= 90 && !fetched.some(x => x.id === `audius-${t.id}`)) {
          const artworkUrl = t.artwork ? (t.artwork['480x480'] || t.artwork['150x150'] || Object.values(t.artwork)[0]) : null;
          const mins = Math.floor(t.duration / 60);
          const secs = (t.duration % 60).toString().padStart(2, '0');

          fetched.push({
            id: `audius-${t.id}`,
            title: t.title || 'Untitled Raga',
            artistName: t.user?.name || 'SWAR Artist',
            artistUsername: t.user?.handle || 'swar_artist',
            artistAvatar: artworkUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
            coverUrl: artworkUrl || 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&auto=format&fit=crop&q=80',
            genre: t.genre || 'Classical Fusion',
            audioUrl: `https://discoveryprovider.audius.co/v1/tracks/${t.id}/stream?app_name=swar`,
            duration: `${mins < 10 ? '0' : ''}${mins}:${secs}`,
            source: 'COMMUNITY'
          });
        }
      }
    } catch {
      // Gracefully continue
    }
  }

  if (fetched.length > 0) {
    cachedDynamicTracks = fetched;
    lastFetchTime = now;
  }

  return cachedDynamicTracks;
}

// GET /api/radio/playlist - Continuous collective radio stream playlist
radioRouter.get('/playlist', async (req, res: Response) => {
  try {
    // 1. Fetch dynamic Audius tracks (non-blocking fallback)
    let dynamicTracks: RadioTrack[] = [];
    try {
      dynamicTracks = await fetchDynamicAudiusTracks();
    } catch {}

    // 2. Put verified curated full tracks first so rotation starts immediately with full length masterpieces
    const allTracks: RadioTrack[] = [...VERIFIED_AUDIUS_TRACKS];
    const seenIds = new Set(allTracks.map(t => t.id));

    // 3. Append dynamic tracks
    for (const t of dynamicTracks) {
      if (!seenIds.has(t.id)) {
        seenIds.add(t.id);
        allTracks.push(t);
      }
    }

    // 4. Append real member tracks from DB (skipping obsolete stub items)
    const memberTracks = db.getRadioPlaylist().filter(t => 
      t.audioUrl && 
      !t.audioUrl.includes('freesound.org') &&
      (t.audioUrl.startsWith('http') || t.audioUrl.startsWith('/uploads'))
    );
    for (const t of memberTracks) {
      if (!seenIds.has(t.id)) {
        seenIds.add(t.id);
        allTracks.push(t);
      }
    }

    res.json({
      success: true,
      data: allTracks,
      total: allTracks.length
    });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/radio/stream/:trackId - Audio stream proxy/redirect endpoint
radioRouter.get('/stream/:trackId', async (req, res: Response) => {
  try {
    const rawId = req.params.trackId.replace(/^audius-/, '');
    const audiusStreamUrl = `https://discoveryprovider.audius.co/v1/tracks/${encodeURIComponent(rawId)}/stream?app_name=swar`;
    res.redirect(302, audiusStreamUrl);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});
