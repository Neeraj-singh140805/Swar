import { 
  Challenge, 
  Contest, 
  Entry, 
  LeaderboardRow, 
  Season, 
  LeaderboardScope, 
  ChallengeStatus 
} from './types';
import { 
  MOCK_CHALLENGES, 
  MOCK_CONTESTS, 
  MOCK_ENTRIES, 
  MOCK_SEASONS 
} from './mockData';
import { tokenStorage, apiUrl } from '../../lib/api';

/**
 * Use live Node/Express backend at /api/stage with automatic graceful fallback.
 */
export const USE_MOCK_STAGE = false;

const STORAGE_VOTES_KEY = 'swar_stage_votes';
const STORAGE_SUBMISSIONS_KEY = 'swar_stage_my_submissions';

function getAuthHeader(): Record<string, string> {
  const headers: Record<string, string> = {};
  const token = tokenStorage.get();
  const adminToken = tokenStorage.getAdminToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (adminToken) headers['x-admin-token'] = adminToken;
  return headers;
}

function getSavedVotes(): Record<string, boolean> {
  if (typeof window === 'undefined') return {};
  try {
    return JSON.parse(localStorage.getItem(STORAGE_VOTES_KEY) || '{}');
  } catch {
    return {};
  }
}

function saveVote(entryId: string) {
  if (typeof window === 'undefined') return;
  try {
    const votes = getSavedVotes();
    votes[entryId] = true;
    localStorage.setItem(STORAGE_VOTES_KEY, JSON.stringify(votes));
  } catch {}
}

function getSavedSubmissions(): Entry[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_SUBMISSIONS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveSubmission(entry: Entry) {
  if (typeof window === 'undefined') return;
  try {
    const list = getSavedSubmissions();
    list.unshift(entry);
    localStorage.setItem(STORAGE_SUBMISSIONS_KEY, JSON.stringify(list));
  } catch {}
}

export const stageService = {
  hasVoted(entryId: string): boolean {
    return !!getSavedVotes()[entryId];
  },
  /**
   * GET /api/challenges
   */
  async getChallenges(filters?: {
    status?: ChallengeStatus;
    genre?: string;
    instrument?: string;
  }): Promise<{ challenges: Challenge[] }> {
    const params = new URLSearchParams();
    if (filters?.status) params.append('status', filters.status);
    if (filters?.genre && filters.genre !== 'All Genres' && filters.genre !== 'ALL') params.append('genre', filters.genre);
    if (filters?.instrument && filters.instrument !== 'All Instruments' && filters.instrument !== 'ALL') params.append('instrument', filters.instrument);

    const query = params.toString();
    const res = await fetch(apiUrl(`/api/challenges${query ? `?${query}` : ''}`), {
      credentials: 'include',
      headers: getAuthHeader(),
      cache: 'no-store'
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: `Failed to fetch challenges (${res.status})` }));
      throw new Error(err.message || 'Failed to fetch challenges');
    }

    return await res.json();
  },

  /**
   * GET /api/challenges/:id
   */
  async getChallengeById(id: string): Promise<{ challenge: Challenge; entries: Entry[] } | null> {
    const res = await fetch(apiUrl(`/api/challenges/${id}`), {
      credentials: 'include',
      headers: getAuthHeader(),
      cache: 'no-store'
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: `Failed to fetch challenge (${res.status})` }));
      throw new Error(err.message || 'Failed to fetch challenge');
    }

    const data = await res.json();
    const savedVotes = getSavedVotes();
    const entries = (data.entries || []).map((e: Entry) => ({
      ...e,
      hasVoted: !!savedVotes[e.id]
    }));
    return { challenge: data.challenge, entries };
  },

  /**
   * POST /api/stage/challenges/:id/entries
   */
  async submitEntry(
    challengeId: string,
    entryData: {
      title: string;
      audioUrl?: string;
      description?: string;
      duration?: string;
    }
  ): Promise<Entry> {
    if (!USE_MOCK_STAGE) {
      try {
        const res = await fetch(apiUrl(`/api/stage/challenges/${challengeId}/entries`), {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          },
          body: JSON.stringify(entryData)
        });
        if (res.ok) {
          const data = await res.json();
          saveVote(data.entry.id);
          saveSubmission(data.entry);
          return data.entry;
        }
      } catch (err) {
        console.warn('[StageService] Live submitEntry failed, falling back:', err);
      }
    }

    const currentUser = tokenStorage.getUser();
    const challenge = MOCK_CHALLENGES.find((c) => c.id === challengeId);

    const newEntry: Entry = {
      id: `entry-${Date.now()}`,
      challengeId,
      challengeTitle: challenge?.title || 'Weekly Challenge',
      artistId: currentUser?.id || 'guest-user',
      artistName: currentUser?.fullName || 'Collective Member',
      artistUsername: currentUser?.username || 'artist',
      artistAvatar:
        currentUser?.avatarUrl ||
        `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser?.fullName || 'artist')}`,
      title: entryData.title,
      audioUrl: entryData.audioUrl || '',
      duration: entryData.duration || '03:20',
      waveform: [0.25, 0.45, 0.65, 0.8, 0.95, 0.7, 0.85, 0.6, 0.75, 0.9, 0.85, 0.65, 0.8, 0.75, 0.6, 0.5, 0.7, 0.8, 0.65, 0.5, 0.4, 0.3, 0.25, 0.2],
      description: entryData.description || 'Submitted entry for collective feedback.',
      votesCount: 1,
      hasVoted: true,
      createdAt: new Date().toISOString()
    };

    saveSubmission(newEntry);
    saveVote(newEntry.id);
    return newEntry;
  },

  /**
   * POST /api/stage/entries/:id/vote
   */
  async voteEntry(entryId: string): Promise<{ success: boolean; votesCount: number }> {
    if (!USE_MOCK_STAGE) {
      try {
        const res = await fetch(apiUrl(`/api/stage/entries/${entryId}/vote`), {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader()
          }
        });
        if (res.ok) {
          const data = await res.json();
          saveVote(entryId);
          return data;
        }
      } catch (err) {
        console.warn('[StageService] Live voteEntry failed, using fallback:', err);
      }
    }

    const savedVotes = getSavedVotes();
    if (savedVotes[entryId]) {
      return { success: false, votesCount: 0 };
    }

    saveVote(entryId);
    return { success: true, votesCount: 1 };
  },

  /**
   * GET /api/contests
   */
  async getContests(status?: string): Promise<{ contests: Contest[] }> {
    const res = await fetch(apiUrl(`/api/contests${status && status !== 'ALL' ? `?status=${status}` : ''}`), {
      credentials: 'include',
      headers: getAuthHeader(),
      cache: 'no-store'
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: `Failed to fetch contests (${res.status})` }));
      throw new Error(err.message || 'Failed to fetch contests');
    }

    return await res.json();
  },

  /**
   * GET /api/contests/:id
   */
  async getContestById(id: string): Promise<Contest | null> {
    const res = await fetch(apiUrl(`/api/contests/${id}`), {
      credentials: 'include',
      headers: getAuthHeader(),
      cache: 'no-store'
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: `Failed to fetch contest (${res.status})` }));
      throw new Error(err.message || 'Failed to fetch contest');
    }

    const data = await res.json();
    return data.contest;
  },

  /**
   * GET /api/stage/leaderboard (Real users only!)
   */
  async getLeaderboard(params?: {
    scope?: LeaderboardScope;
    seasonId?: string;
    season?: string;
  }): Promise<{
    rows: LeaderboardRow[];
    currentSeason: Season;
    seasons: Season[];
    userRow?: LeaderboardRow;
  }> {
    if (!USE_MOCK_STAGE) {
      try {
        const query = new URLSearchParams(params as any).toString();
        const res = await fetch(apiUrl(`/api/stage/leaderboard?${query}`), { credentials: 'include' });
        if (res.ok) {
          const data = await res.json();
          const mappedRows: LeaderboardRow[] = (data.rows || []).map((r: any) => ({
            ...r,
            id: r.id || r.artistId,
            artistId: r.artistId || r.id,
            artistName: r.artistName || r.name || r.username,
            artistUsername: r.artistUsername || r.username,
            username: r.username || r.artistUsername,
            avatarUrl: r.avatarUrl || r.artistAvatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(r.artistName || r.username || 'Musician')}`,
            artistAvatar: r.artistAvatar || r.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(r.artistName || r.username || 'Musician')}`,
            primaryProfession: r.primaryProfession || 'Independent Musician',
            points: r.points ?? 0,
            completedCollabs: r.completedCollabs ?? 0,
            challengesWon: r.challengesWon ?? 0,
            badges: r.badges || [],
            rankChange: r.rankChange || 'SAME'
          }));

          const currentUser = tokenStorage.getUser();
          let userRow: LeaderboardRow | undefined;
          if (currentUser) {
            const found = mappedRows.find((r: LeaderboardRow) => r.artistId === currentUser.id || r.username === currentUser.username);
            if (found) {
              userRow = { ...found, isCurrentUser: true };
            }
          }
          return {
            rows: mappedRows,
            currentSeason: data.currentSeason,
            seasons: data.seasons,
            userRow
          };
        }
      } catch (err) {
        console.warn('[StageService] Failed to fetch real leaderboard:', err);
      }
    }

    const currentSeason = MOCK_SEASONS.find((s) => s.isActive) || MOCK_SEASONS[0];
    const currentUser = tokenStorage.getUser();

    // When empty or offline, return clean empty rows or current user
    const rows: LeaderboardRow[] = [];
    let userRow: LeaderboardRow | undefined;

    if (currentUser) {
      userRow = {
        rank: 1,
        previousRank: 1,
        artistId: currentUser.id,
        artistName: currentUser.fullName,
        username: currentUser.username,
        avatarUrl: currentUser.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(currentUser.fullName)}`,
        primaryProfession: 'Independent Artist',
        points: 500,
        completedCollabs: 0,
        challengesWon: 0,
        badges: [],
        isCurrentUser: true,
        seasonId: currentSeason.id
      };
      rows.push(userRow);
    }

    return {
      rows,
      currentSeason,
      seasons: MOCK_SEASONS,
      userRow
    };
  },

  /**
   * GET /api/stage/entries/my
   */
  async getMyEntries(): Promise<Entry[]> {
    if (!USE_MOCK_STAGE) {
      try {
        const res = await fetch(apiUrl(`/api/stage/entries/my`), {
          credentials: 'include',
          headers: getAuthHeader()
        });
        if (res.ok) {
          const data = await res.json();
          return data.entries;
        }
      } catch (err) {
        console.warn('[StageService] Failed to fetch my entries:', err);
      }
    }

    return getSavedSubmissions();
  },

  // =========================================================================
  // ADMIN & OWNER ONLY METHODS
  // =========================================================================

  async createChallenge(data: Partial<Challenge>): Promise<{ challenge: Challenge }> {
    const res = await fetch(apiUrl('/api/challenges'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to create challenge' }));
      throw new Error(err.message || 'Failed to create challenge');
    }
    const result = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:challenges_changed'));
    }
    return result;
  },

  async publishChallenge(id: string): Promise<{ challenge: Challenge }> {
    const res = await fetch(apiUrl(`/api/challenges/${id}/publish`), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      }
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to publish challenge' }));
      throw new Error(err.message || 'Failed to publish challenge');
    }
    const result = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:challenges_changed'));
    }
    return result;
  },

  async updateChallenge(id: string, data: Partial<Challenge>): Promise<{ challenge: Challenge }> {
    const res = await fetch(apiUrl(`/api/challenges/${id}`), {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to update challenge' }));
      throw new Error(err.message || 'Failed to update challenge');
    }
    const result = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:challenges_changed'));
    }
    return result;
  },

  async deleteChallenge(id: string): Promise<void> {
    const res = await fetch(apiUrl(`/api/challenges/${id}`), {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeader()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to delete challenge' }));
      throw new Error(err.message || 'Failed to delete challenge');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:challenges_changed'));
    }
  },

  async updateChallengeStatus(id: string, status: ChallengeStatus): Promise<Challenge> {
    const res = await fetch(apiUrl(`/api/challenges/${id}/status`), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ status })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to update challenge status' }));
      throw new Error(err.message || 'Failed to update challenge status');
    }
    const data = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:challenges_changed'));
    }
    return data.challenge;
  },

  async announceChallengeWinners(id: string, winners: any[]): Promise<Challenge> {
    const res = await fetch(apiUrl(`/api/challenges/${id}/winners`), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify({ winners })
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to announce winners' }));
      throw new Error(err.message || 'Failed to announce winners');
    }
    const data = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:challenges_changed'));
    }
    return data.challenge;
  },

  async createContest(data: Partial<Contest>): Promise<{ contest: Contest }> {
    const res = await fetch(apiUrl('/api/contests'), {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to create contest' }));
      throw new Error(err.message || 'Failed to create contest');
    }
    const result = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:contests_changed'));
    }
    return result;
  },

  async updateContest(id: string, data: Partial<Contest>): Promise<{ contest: Contest }> {
    const res = await fetch(apiUrl(`/api/contests/${id}`), {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader()
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to update contest' }));
      throw new Error(err.message || 'Failed to update contest');
    }
    const result = await res.json();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:contests_changed'));
    }
    return result;
  },

  async deleteContest(id: string): Promise<void> {
    const res = await fetch(apiUrl(`/api/contests/${id}`), {
      method: 'DELETE',
      credentials: 'include',
      headers: getAuthHeader()
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ message: 'Failed to delete contest' }));
      throw new Error(err.message || 'Failed to delete contest');
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('swar:contests_changed'));
    }
  }
};
