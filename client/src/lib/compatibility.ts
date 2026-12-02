import { MusicianProfile } from '../../../shared/types';

export interface CompatibilityResult {
  score: number;
  reasons: string[];
}

const COMPLEMENTARY_PAIRS: [string, string][] = [
  ['vocal', 'producer'],
  ['singer', 'producer'],
  ['vocal', 'beat'],
  ['singer', 'guitar'],
  ['sitar', 'tabla'],
  ['sarod', 'tabla'],
  ['flute', 'tabla'],
  ['bansuri', 'percussion'],
  ['violin', 'keys'],
  ['violin', 'piano'],
  ['lyric', 'composer'],
  ['songwriter', 'producer'],
  ['guitar', 'bass'],
  ['producer', 'mixing']
];

export function calculateCompatibility(
  myProfile: MusicianProfile | null,
  otherProfile: MusicianProfile
): CompatibilityResult {
  if (!myProfile) {
    return {
      score: 78,
      reasons: [
        'Shared dedication to Indian independent music',
        'Both artists open to remote collaboration'
      ]
    };
  }

  let score = 50;
  const reasons: string[] = [];

  // 1. Shared Genres or Ragas
  const myGenres = (myProfile.genres || myProfile.favoriteGenres || []).map((g) => g.toLowerCase());
  const otherGenres = (otherProfile.genres || otherProfile.favoriteGenres || []).map((g) => g.toLowerCase());
  
  const commonGenres = myGenres.filter((g) => otherGenres.some((og) => og.includes(g) || g.includes(og)));
  if (commonGenres.length > 0) {
    score += Math.min(25, commonGenres.length * 10);
    const names = commonGenres.slice(0, 2).map((g) => g.charAt(0).toUpperCase() + g.slice(1)).join(' & ');
    reasons.push(`Shared passion for ${names}`);
  }

  // 2. Complementary Instruments / Crafts
  const myProf = (myProfile.primaryProfession || '').toLowerCase();
  const otherProf = (otherProfile.primaryProfession || '').toLowerCase();

  const isComplementary = COMPLEMENTARY_PAIRS.some(
    ([a, b]) => (myProf.includes(a) && otherProf.includes(b)) || (myProf.includes(b) && otherProf.includes(a))
  );

  if (isComplementary) {
    score += 20;
    reasons.push(`Complementary instruments: ${myProfile.primaryProfession || 'Musician'} + ${otherProfile.primaryProfession || 'Musician'}`);
  } else if (myProf && otherProf && myProf !== otherProf) {
    score += 10;
    reasons.push(`Diverse arrangement combination (${myProfile.primaryProfession} & ${otherProfile.primaryProfession})`);
  }

  // 3. Availability and Remote preferences
  if (myProfile.availability === 'AVAILABLE' && otherProfile.availability === 'AVAILABLE') {
    score += 15;
    reasons.push('Both artists currently open and available for collaborations');
  } else if (otherProfile.availability === 'AVAILABLE') {
    score += 8;
    reasons.push('Collaborator actively seeking new tracks to join');
  }

  if (myProfile.remoteAvailable !== false && otherProfile.remoteAvailable !== false) {
    score += 5;
    if (reasons.length < 2) {
      reasons.push('Both artists equipped and ready for remote digital stem exchange');
    }
  }

  // 4. Past completion rate
  const completed = otherProfile.completedCollaborationsCount || 0;
  if (completed > 0) {
    score += Math.min(10, completed * 3);
    reasons.push(`Proven collaborator with ${completed} completed collective release${completed === 1 ? '' : 's'}`);
  }

  // Always guarantee at least 2 real reasons
  if (reasons.length < 2) {
    reasons.push('Matching acoustic frequencies and production aesthetics');
  }
  if (reasons.length < 2) {
    reasons.push('Complementary skill profiles for multi-track composition');
  }

  // Bound score between 65% and 98%
  const finalScore = Math.min(98, Math.max(65, score));

  return {
    score: finalScore,
    reasons
  };
}
