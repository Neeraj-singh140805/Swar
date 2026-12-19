import { db } from '../db/database';
import { MusicianProfile, CollabMatch } from '../../../shared/types';

// Map of natural complementary disciplines for collaborative synergy
const COMPLEMENTARY_MAP: Record<string, string[]> = {
  vocal: ['producer', 'beat', 'composer', 'keyboard', 'guitar', 'sitar', 'arranger', 'mixing', 'tabla'],
  singer: ['producer', 'beat', 'composer', 'keyboard', 'guitar', 'sitar', 'arranger', 'mixing', 'tabla'],
  lyric: ['singer', 'vocal', 'composer', 'producer', 'songwriter'],
  producer: ['vocal', 'singer', 'lyric', 'sitar', 'tabla', 'violin', 'sarod', 'flute', 'guitar', 'bassist'],
  beat: ['tabla', 'vocal', 'singer', 'sitar', 'violin', 'flute', 'sarod', 'bassist', 'keyboard'],
  tabla: ['producer', 'beat', 'sitar', 'sarod', 'vocal', 'singer', 'flute', 'violin', 'composer'],
  sitar: ['producer', 'beat', 'tabla', 'vocal', 'singer', 'keyboard', 'ambient', 'arranger'],
  sarod: ['producer', 'beat', 'tabla', 'vocal', 'singer', 'keyboard', 'arranger'],
  violin: ['producer', 'composer', 'vocal', 'singer', 'pianist', 'arranger', 'guitar'],
  flute: ['producer', 'beat', 'tabla', 'vocal', 'keyboard', 'guitar', 'sitar'],
  guitar: ['vocal', 'singer', 'lyric', 'producer', 'tabla', 'beat', 'pianist', 'bassist'],
  keyboard: ['vocal', 'singer', 'producer', 'guitar', 'tabla', 'violin'],
  composer: ['lyric', 'vocal', 'singer', 'arranger', 'violin', 'sitar', 'producer']
};

function hasDisciplineSynergy(roleA: string, roleB: string): boolean {
  const lowA = roleA.toLowerCase();
  const lowB = roleB.toLowerCase();

  for (const [key, complements] of Object.entries(COMPLEMENTARY_MAP)) {
    if (lowA.includes(key) && complements.some(c => lowB.includes(c))) return true;
    if (lowB.includes(key) && complements.some(c => lowA.includes(c))) return true;
  }
  return false;
}

function checkLookingForMatch(lookingFor?: string, candidateProfessions: string[] = []): boolean {
  if (!lookingFor) return false;
  const lf = lookingFor.toLowerCase();
  return candidateProfessions.some(p => lf.includes(p.toLowerCase()));
}

export class MatcherService {
  private static cachedMatches: Record<string, CollabMatch[]> = {};
  private static lastRunTime: Record<string, number> = {};

  /**
   * Compute top complementary matches for a specific user
   */
  public static getMatchesForUser(userId: string, forceRefresh = false): CollabMatch[] {
    const now = Date.now();
    // Cache for 15 minutes unless force refreshed
    if (!forceRefresh && this.cachedMatches[userId] && (now - (this.lastRunTime[userId] || 0) < 15 * 60 * 1000)) {
      return this.cachedMatches[userId];
    }

    const allProfiles = db.getMusicians({}).profiles;
    const userProfile = allProfiles.find(p => p.userId === userId || p.id === userId);

    if (!userProfile) return [];

    const userGenres = Array.from(new Set([
      ...(userProfile.favoriteGenres || []),
      ...(userProfile.genres || [])
    ]));

    const userProfessions = Array.from(new Set([
      userProfile.primaryProfession,
      ...(userProfile.professions || [])
    ].filter(Boolean)));

    const scoredMatches: CollabMatch[] = [];

    for (const candidate of allProfiles) {
      if (candidate.userId === userId || candidate.id === userProfile.id) continue;

      let score = 50; // Base baseline
      const reasons: string[] = [];

      const candidateGenres = Array.from(new Set([
        ...(candidate.favoriteGenres || []),
        ...(candidate.genres || [])
      ]));

      const candidateProfessions = Array.from(new Set([
        candidate.primaryProfession,
        ...(candidate.professions || [])
      ].filter(Boolean)));

      // 1. Shared Genres
      const sharedGenres = userGenres.filter(g => 
        candidateGenres.some(cg => cg.toLowerCase() === g.toLowerCase())
      );

      if (sharedGenres.length > 0) {
        score += Math.min(25, sharedGenres.length * 10);
        reasons.push(`Both love ${sharedGenres.slice(0, 2).join(' & ')}`);
      } else {
        // Cross-genre fusion bonus
        score += 8;
        reasons.push(`Exciting cross-genre fusion opportunity: ${userGenres[0] || 'Acoustic'} meets ${candidateGenres[0] || 'Modern'}`);
      }

      // 2. Complementary Roles
      const isComplementary = hasDisciplineSynergy(userProfile.primaryProfession, candidate.primaryProfession);
      if (isComplementary) {
        score += 18;
        reasons.push(`Complementary roles: ${userProfile.primaryProfession} + ${candidate.primaryProfession}`);
      }

      // 3. User's active "Looking for right now"
      if (userProfile.lookingFor) {
        const matchesLookingFor = candidateProfessions.some(p => 
          userProfile.lookingFor!.toLowerCase().includes(p.toLowerCase())
        );
        if (matchesLookingFor) {
          score += 20;
          reasons.push(`Matches your search: "${userProfile.lookingFor}"`);
        }
      }

      // 4. Candidate's active "Looking for right now"
      if (candidate.lookingFor) {
        const matchesCandidateNeed = userProfessions.some(p => 
          candidate.lookingFor!.toLowerCase().includes(p.toLowerCase())
        );
        if (matchesCandidateNeed) {
          score += 15;
          reasons.push(`You match what ${candidate.fullName.split(' ')[0]} is looking for`);
        }
      }

      // 5. Location / Remote Readiness
      if (userProfile.city && candidate.city && userProfile.city.toLowerCase() === candidate.city.toLowerCase()) {
        score += 8;
        reasons.push(`Both based in ${userProfile.city} for in-person jam sessions`);
      } else if (userProfile.remoteAvailable && candidate.remoteAvailable) {
        score += 5;
        reasons.push('Both remote-ready for async DAW stem swaps');
      }

      // 6. Experience & Availability
      if (candidate.availability === 'AVAILABLE' || candidate.availability === 'OPEN_TO_COLLAB') {
        score += 5;
      } else if (candidate.availability === 'WEEKENDS_ONLY') {
        score += 3;
      }

      // Clamp score cleanly between 72% and 98%
      const finalScore = Math.min(98, Math.max(72, Math.round(score)));

      // Primary project genre for pre-filled proposal
      const targetGenre = sharedGenres[0] || candidateGenres[0] || userGenres[0] || 'Classical Fusion';

      const match: CollabMatch = {
        id: `match-${userId.slice(-6)}-${candidate.id.slice(-6)}`,
        profile: candidate,
        matchScore: finalScore,
        matchReasons: reasons.length > 0 ? reasons : ['Active collective collaborator with complementary musical craft'],
        sharedGenres: sharedGenres.length > 0 ? sharedGenres : candidateGenres.slice(0, 2),
        complementaryRoles: {
          userRole: userProfile.primaryProfession,
          matchedRole: candidate.primaryProfession
        },
        suggestedProposal: {
          projectTitle: `${userProfile.fullName.split(' ')[0]} x ${candidate.fullName.split(' ')[0]} — ${targetGenre} Collaborative Single`,
          projectConcept: `Hey ${candidate.fullName.split(' ')[0]}, I saw you're into ${targetGenre}. Based on our complementary crafts as a ${userProfile.primaryProfession} and ${candidate.primaryProfession}, I'd love to collaborate on a 50/50 split stem project.`,
          targetGenre,
          roleRequested: candidate.primaryProfession
        },
        matchedAt: new Date().toISOString()
      };

      scoredMatches.push(match);
    }

    // Sort by match score descending
    scoredMatches.sort((a, b) => b.matchScore - a.matchScore);

    this.cachedMatches[userId] = scoredMatches;
    this.lastRunTime[userId] = now;

    return scoredMatches;
  }

  /**
   * Weekly scheduled background job that generates and pre-warms matches for all active artists
   */
  public static runWeeklyCollabMatcherJob(): { totalUsersProcessed: number; matchesGenerated: number } {
    const allProfiles = db.getMusicians({}).profiles;
    let totalMatches = 0;

    for (const p of allProfiles) {
      const matches = this.getMatchesForUser(p.userId, true);
      totalMatches += matches.length;
    }

    console.log(`[WeeklyCollabMatcher] Processed ${allProfiles.length} verified musicians, generated ${totalMatches} pairing recommendations.`);
    return {
      totalUsersProcessed: allProfiles.length,
      matchesGenerated: totalMatches
    };
  }
}
