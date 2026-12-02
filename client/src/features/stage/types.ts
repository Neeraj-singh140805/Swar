/**
 * SWAR "The Stage" Types & REST API Contracts
 * Covers Challenges, Contests, Entries, Leaderboard, Seasons, and Badges.
 *
 * REST API ENDPOINTS SPECIFICATION:
 * ----------------------------------------------------
 * GET  /api/stage/challenges
 *      Query: { status?: 'LIVE' | 'UPCOMING' | 'PAST', genre?: string, instrument?: string }
 *      Returns: { challenges: Challenge[] }
 *
 * GET  /api/stage/challenges/:id
 *      Returns: { challenge: Challenge, entries: Entry[], winners?: Winner[] }
 *
 * POST /api/stage/challenges/:id/entries
 *      Body: { title: string, audioUrl: string, description?: string, duration?: string }
 *      Returns: { entry: Entry, message: string }
 *
 * POST /api/stage/entries/:id/vote
 *      Body: {} (Authenticated)
 *      Returns: { success: boolean, votesCount: number, message: string }
 *
 * GET  /api/stage/contests
 *      Query: { status?: 'OPEN' | 'JUDGING' | 'RESULTS' }
 *      Returns: { contests: Contest[] }
 *
 * GET  /api/stage/contests/:id
 *      Returns: { contest: Contest }
 *
 * GET  /api/stage/leaderboard
 *      Query: { scope?: 'OVERALL' | 'SEASON' | 'GENRE' | 'INSTRUMENT' | 'RISING' | 'COLLABORATORS', season?: string, genre?: string, instrument?: string }
 *      Returns: { rows: LeaderboardRow[], currentSeason: Season, seasons: Season[], userRow?: LeaderboardRow }
 *
 * GET  /api/stage/entries/my
 *      Returns: { entries: (Entry & { challengeTitle: string; challengeStatus: string })[] }
 */

export type BadgeCategory = 'COLLABORATION' | 'CHALLENGE' | 'STREAK' | 'COMMUNITY' | 'VERIFIED';
export type BadgeTier = 'bronze' | 'silver' | 'gold' | 'diamond';

export interface Badge {
  id: string;
  name: string;
  description: string;
  iconName: string; // Lucide icon identifier
  category: BadgeCategory;
  points: number;
  tier: BadgeTier;
  earnedAt?: string;
}

export type ChallengeStatus = 'DRAFT' | 'LIVE' | 'UPCOMING' | 'PAST';

export interface ChallengeWinner {
  rank: 1 | 2 | 3;
  entryId: string;
  artistId: string;
  artistName: string;
  artistUsername: string;
  avatarUrl: string;
  entryTitle: string;
  audioUrl: string;
  pointsWon: number;
}

export interface Challenge {
  id: string;
  title: string;
  tagline: string;
  brief: string;
  rules: string[];
  genre: string;
  instrument: string;
  coverUrl: string;
  status: ChallengeStatus;
  startDate: string;
  endDate: string; // ISO deadline
  startAt?: string;
  endAt?: string;
  tags?: string[];
  reward: {
    badge: Badge;
    points: number;
    spotlight: string;
  };
  stemPackUrl?: string;
  stemPackName?: string;
  stemPackSize?: string;
  stemCount?: number;
  entriesCount: number;
  votesCount: number;
  featured?: boolean;
  winners?: ChallengeWinner[];
}

export interface ContestTimelinePhase {
  phase: string;
  date: string;
  status: 'COMPLETED' | 'ACTIVE' | 'UPCOMING';
}

export interface ContestPrize {
  rank: string;
  reward: string;
  description: string;
}

export interface Contest {
  id: string;
  title: string;
  sponsorName: string;
  sponsorLogo?: string;
  heroImage: string;
  description: string;
  eligibility: string;
  prizes: ContestPrize[];
  timeline: ContestTimelinePhase[];
  status: 'OPEN' | 'JUDGING' | 'RESULTS';
  registeredCount: number;
  deadline: string;
  rules: string[];
  submissionFormat: string;
}

export interface Entry {
  id: string;
  challengeId: string;
  challengeTitle?: string;
  artistId: string;
  artistName: string;
  artistUsername: string;
  artistAvatar: string;
  artistProfession?: string;
  title: string;
  audioUrl: string;
  duration: string;
  waveform: number[]; // 24-32 normalized float heights 0.15 - 1.0
  description?: string;
  votesCount: number;
  hasVoted?: boolean;
  createdAt: string;
  rank?: number;
}

export interface Vote {
  id: string;
  entryId: string;
  userId: string;
  createdAt: string;
}

export interface LeaderboardRow {
  id?: string;
  rank: number;
  previousRank: number; // For up/down/same chevron indicator
  artistId: string;
  artistName: string;
  username: string;
  artistUsername?: string;
  avatarUrl: string;
  artistAvatar?: string;
  primaryProfession: string;
  points: number;
  completedCollabs: number;
  completedCollaborations?: number;
  challengesWon: number;
  badges: Badge[];
  isCurrentUser?: boolean;
  seasonId: string;
  rankChange?: 'UP' | 'DOWN' | 'SAME';
}

export interface Season {
  id: string;
  name: string;
  year: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export type LeaderboardScope = 
  | 'OVERALL' 
  | 'SEASON' 
  | 'GENRE' 
  | 'INSTRUMENT' 
  | 'RISING' 
  | 'COLLABORATORS';
