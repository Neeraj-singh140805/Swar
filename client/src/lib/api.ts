import { 
  User, 
  MusicianProfile, 
  CollaborationRequest, 
  DiscoverFilterParams, 
  CollabRequestStatus,
  CompensationType,
  CollabAttachment,
  Notification,
  CollabMatch,
  RelayTrack,
  RelayTrackLayer,
  RadioTrack,
  LevelInfo,
  FeedbackItem,
  PeerReview,
  CommunityActivity,
  SpotlightConfig,
  Opportunity,
  OpportunityResponse,
  ListeningParty,
  ApiResponse 
} from '../../../shared/types';

const TOKEN_KEY = 'swar_auth_token';
const CURRENT_USER_KEY = 'swar_current_user';
const ADMIN_TOKEN_KEY = 'swar_admin_token';

/**
 * In production (and Vite dev proxy), defaults to '' so requests go to same-origin /api/*.
 * An explicit VITE_API_BASE_URL may override this when hosting frontend and backend separately.
 */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function apiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const normalizedPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return `${API_BASE_URL}${normalizedPath}`;
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  remove: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(CURRENT_USER_KEY);
  },
  getUser: (): User | null => {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setUser: (user: User) => localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user)),

  // Admin Session Storage
  getAdminToken: () => localStorage.getItem(ADMIN_TOKEN_KEY),
  setAdminToken: (token: string) => localStorage.setItem(ADMIN_TOKEN_KEY, token),
  removeAdminToken: () => localStorage.removeItem(ADMIN_TOKEN_KEY),
  hasAdminToken: () => !!localStorage.getItem(ADMIN_TOKEN_KEY)
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStorage.get();
  const adminToken = tokenStorage.getAdminToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {})
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (adminToken) {
    headers['x-admin-token'] = adminToken;
  }

  const response = await fetch(apiUrl(endpoint), {
    credentials: 'include',
    ...options,
    headers
  });

  const data = await response.json().catch(() => ({ success: false, message: 'Server communication error' }));

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export const api = {
  // --- Auth ---
  login: async (emailOrUsername: string, password = 'password123') => {
    const res = await request<ApiResponse<{ token: string; user: User; profile: MusicianProfile }>>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ emailOrUsername, password })
    });
    if (res.data?.token && res.data?.user) {
      tokenStorage.set(res.data.token);
      tokenStorage.setUser(res.data.user);
    }
    return res.data!;
  },

  register: async (payload: {
    email: string;
    password: string;
    fullName: string;
    username: string;
    country?: string;
    city?: string;
    primaryProfession?: string;
    bio?: string;
    genres?: string[];
    favoriteGenres?: string[];
    skills?: string[];
  }) => {
    const res = await request<ApiResponse<{ token: string; user: User; profile: MusicianProfile }>>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    if (res.data?.token && res.data?.user) {
      tokenStorage.set(res.data.token);
      tokenStorage.setUser(res.data.user);
    }
    return res.data!;
  },

  demoSwitch: async (username: string) => {
    const res = await request<ApiResponse<{ token: string; user: User; profile: MusicianProfile }>>('/api/auth/demo-switch', {
      method: 'POST',
      body: JSON.stringify({ username })
    });
    if (res.data?.token && res.data?.user) {
      tokenStorage.set(res.data.token);
      tokenStorage.setUser(res.data.user);
    }
    return res.data!;
  },

  getCurrentUser: async () => {
    const token = tokenStorage.get();
    if (!token) return null;
    try {
      const res = await request<ApiResponse<{ user: User; profile: MusicianProfile }>>('/api/auth/me');
      if (res.data?.user) {
        tokenStorage.setUser(res.data.user);
      }
      return res.data || null;
    } catch {
      tokenStorage.remove();
      return null;
    }
  },

  logout: () => {
    tokenStorage.remove();
  },

  updateProfile: async (data: Partial<MusicianProfile>) => {
    const res = await request<ApiResponse<{ user: User; profile: MusicianProfile }>>('/api/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data)
    });
    if (res.data?.user) {
      tokenStorage.setUser(res.data.user);
    }
    return res.data!;
  },

  uploadDemoAudio: async (payload: {
    title: string;
    genre?: string;
    duration?: string;
    audioBase64: string;
    fileName?: string;
  }) => {
    const res = await request<ApiResponse<{ user: User; profile: MusicianProfile; track: any }>>('/api/auth/demo-audio', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    if (res.data?.user) {
      tokenStorage.setUser(res.data.user);
    }
    return res.data!;
  },

  // --- Platform Owner & Admin Auth ---
  adminLogin: async (adminName: string, password: string, secretKey: string) => {
    const res = await request<ApiResponse<{ adminName: string; role: 'OWNER'; expiresIn: number; token: string }>>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ adminName, password, secretKey })
    });
    if (res.data?.token) {
      tokenStorage.setAdminToken(res.data.token);
    }
    return res.data!;
  },

  adminLogout: async () => {
    try {
      await request<ApiResponse<null>>('/api/admin/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    } finally {
      tokenStorage.removeAdminToken();
    }
  },

  getAdminSession: async () => {
    try {
      const res = await request<ApiResponse<{ adminName: string; role: 'OWNER'; issuedAt: number }>>('/api/admin/session');
      return res.data || null;
    } catch {
      tokenStorage.removeAdminToken();
      return null;
    }
  },

  adminGetOverview: async () => {
    const res = await request<ApiResponse<any>>('/api/admin/overview');
    return res.data!;
  },

  adminGetAnalytics: async (range = '30d') => {
    const res = await request<ApiResponse<any>>(`/api/admin/analytics?range=${range}`);
    return res.data!;
  },

  adminGetUsers: async (params?: { query?: string; status?: string; discipline?: string; page?: number; limit?: number } | string) => {
    if (typeof params === 'string') {
      const qs = params ? `?q=${encodeURIComponent(params)}` : '';
      const res = await request<ApiResponse<any>>(`/api/admin/users${qs}`);
      return res.data?.users || res.data || [];
    }
    const qs = new URLSearchParams();
    if (params?.query) qs.set('q', params.query);
    if (params?.status) qs.set('status', params.status);
    if (params?.discipline) qs.set('discipline', params.discipline);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    const queryStr = qs.toString();
    const res = await request<ApiResponse<any>>(`/api/admin/users${queryStr ? `?${queryStr}` : ''}`);
    return res.data || { users: [], total: 0 };
  },

  adminGetUserDetail: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/users/${id}`);
    return res.data!;
  },

  adminToggleVerifyUser: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/users/${id}/verify`, { method: 'POST' });
    return res.data!;
  },

  adminSuspendUser: async (id: string) => {
    const res = await request<ApiResponse<{ user: User; suspended: boolean }>>(`/api/admin/users/${id}/suspend`, {
      method: 'POST'
    });
    return res.data!;
  },

  adminResetUser: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/users/${id}/reset`, { method: 'POST' });
    return res.data!;
  },

  adminDeleteUser: async (id: string) => {
    const res = await request<ApiResponse<null>>(`/api/admin/users/${id}`, {
      method: 'DELETE'
    });
    return res.success;
  },

  adminAddUserNote: async (id: string, note: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/users/${id}/notes`, {
      method: 'POST',
      body: JSON.stringify({ note })
    });
    return res.data!;
  },

  adminGetEntries: async (challengeId?: string) => {
    const qs = challengeId ? `?challengeId=${challengeId}` : '';
    const res = await request<ApiResponse<any[]>>(`/api/admin/entries${qs}`);
    return res.data || [];
  },

  adminModerateEntry: async (id: string, status: 'APPROVED' | 'FLAGGED' | 'DISQUALIFIED', reason?: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/entries/${id}/moderate`, {
      method: 'POST',
      body: JSON.stringify({ status, reason })
    });
    return res.data!;
  },

  adminGetReports: async (status?: string) => {
    const qs = status ? `?status=${status}` : '';
    const res = await request<ApiResponse<any[]>>(`/api/admin/reports${qs}`);
    return res.data || [];
  },

  adminResolveReport: async (id: string, action: 'DISMISS' | 'WARN' | 'REMOVE_CONTENT' | 'SUSPEND', notes?: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/reports/${id}/action`, {
      method: 'POST',
      body: JSON.stringify({ action, notes })
    });
    return res.data!;
  },

  adminDeleteReport: async (id: string) => {
    const res = await request<ApiResponse<null>>(`/api/admin/reports/${id}`, {
      method: 'DELETE'
    });
    return res.success;
  },

  adminGetSeasons: async () => {
    const res = await request<ApiResponse<any[]>>('/api/admin/seasons');
    return res.data || [];
  },

  adminCreateSeason: async (data: any) => {
    const res = await request<ApiResponse<any>>('/api/admin/seasons', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return res.data!;
  },

  adminActivateSeason: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/seasons/${id}/activate`, {
      method: 'POST'
    });
    return res.data!;
  },

  adminAdjustPoints: async (userId: string, pointsDelta: number, reason: string) => {
    const res = await request<ApiResponse<any>>('/api/admin/points/adjust', {
      method: 'POST',
      body: JSON.stringify({ userId, pointsDelta, reason })
    });
    return res.data!;
  },

  adminGetBadges: async () => {
    const res = await request<ApiResponse<any[]>>('/api/admin/badges');
    return res.data || [];
  },

  adminCreateBadge: async (data: any) => {
    const res = await request<ApiResponse<any>>('/api/admin/badges', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return res.data!;
  },

  adminAwardBadge: async (badgeId: string, userId: string) => {
    const res = await request<ApiResponse<any>>('/api/admin/badges/award', {
      method: 'POST',
      body: JSON.stringify({ badgeId, userId })
    });
    return res.data!;
  },

  adminRevokeBadge: async (badgeId: string, userId: string) => {
    const res = await request<ApiResponse<any>>('/api/admin/badges/revoke', {
      method: 'POST',
      body: JSON.stringify({ badgeId, userId })
    });
    return res.data!;
  },

  adminGetAnnouncements: async () => {
    const res = await request<ApiResponse<any[]>>('/api/admin/announcements');
    return res.data || [];
  },

  adminCreateAnnouncement: async (data: any) => {
    const res = await request<ApiResponse<any>>('/api/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return res.data!;
  },

  adminGetSettings: async () => {
    const res = await request<ApiResponse<any>>('/api/admin/settings');
    return res.data!;
  },

  adminUpdateSettings: async (settings: any) => {
    const res = await request<ApiResponse<any>>('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
    return res.data!;
  },

  adminGetAuditLog: async (params?: { query?: string; action?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.query) qs.set('q', params.query);
    if (params?.action) qs.set('action', params.action);
    if (params?.limit) qs.set('limit', String(params.limit));
    const queryStr = qs.toString();
    const res = await request<ApiResponse<any[]>>(`/api/admin/audit-log${queryStr ? `?${queryStr}` : ''}`);
    return res.data || [];
  },

  adminExportCsv: (type: 'users' | 'challenges' | 'entries' | 'reports' | 'audit') => {
    const adminToken = tokenStorage.getAdminToken();
    const url = apiUrl(`/api/admin/export/${type}`);
    fetch(url, {
      credentials: 'include',
      headers: adminToken ? { 'x-admin-token': adminToken } : {}
    })
      .then(r => r.blob())
      .then(blob => {
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `swar_${type}_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(downloadUrl);
      });
  },

  // --- Discovery & Musician Profiles ---
  getFilterOptions: async () => {
    const res = await request<ApiResponse<{ locations: string[]; languages: string[] }>>('/api/musicians/filter-options');
    return res.data || { locations: [], languages: [] };
  },

  getMusicians: async (params: DiscoverFilterParams = {}) => {
    const searchParams = new URLSearchParams();
    if (params.query) searchParams.set('query', params.query);
    if (params.profession && params.profession !== 'ALL') searchParams.set('profession', params.profession);
    if (params.genre && params.genre !== 'ALL') searchParams.set('genre', params.genre);
    if (params.experience && params.experience !== 'ALL') searchParams.set('experience', params.experience);
    if (params.location && params.location !== 'ALL') searchParams.set('location', params.location);
    if (params.language && params.language !== 'ALL') searchParams.set('language', params.language);
    if (params.availability && params.availability !== 'ALL') searchParams.set('availability', params.availability);
    if (params.remoteOnly) searchParams.set('remoteOnly', 'true');
    if (params.sortBy) searchParams.set('sortBy', params.sortBy);

    const qs = searchParams.toString();
    const url = `/api/musicians${qs ? `?${qs}` : ''}`;
    const res = await request<ApiResponse<MusicianProfile[]>>(url);
    return {
      profiles: res.data || [],
      total: res.total || 0
    };
  },

  getMusicianByUsername: async (username: string) => {
    const res = await request<ApiResponse<MusicianProfile>>(`/api/musicians/explore/${encodeURIComponent(username)}`);
    return res.data!;
  },

  getMusicianById: async (id: string) => {
    const res = await request<ApiResponse<MusicianProfile>>(`/api/musicians/${encodeURIComponent(id)}`);
    return res.data!;
  },

  // --- Follow & Favourite ---
  toggleFollow: async (targetUserId: string) => {
    const res = await request<ApiResponse<{ isFollowing: boolean; newFollowerCount: number }>>(`/api/musicians/${targetUserId}/follow`, {
      method: 'POST'
    });
    return res.data!;
  },

  toggleFavourite: async (targetUserId: string) => {
    const res = await request<ApiResponse<{ isFavourited: boolean }>>(`/api/musicians/${targetUserId}/favourite`, {
      method: 'POST'
    });
    return res.data!;
  },

  getFavourites: async () => {
    const res = await request<ApiResponse<MusicianProfile[]>>('/api/musicians/me/favourites');
    return res.data || [];
  },

  reportMusician: async (targetId: string, reason: string) => {
    const res = await request<ApiResponse<{ id: string }>>(`/api/musicians/${targetId}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
    return res;
  },

  // --- Collaboration Requests ---
  sendCollabRequest: async (payload: {
    recipientId: string;
    projectTitle: string;
    projectConcept: string;
    targetGenre: string;
    roleRequested: string;
    collaborationType: 'REMOTE' | 'IN_STUDIO' | 'HYBRID';
    compensationType?: CompensationType;
    budget?: string;
    deadline?: string;
    expectedContribution?: string;
    referenceLink?: string;
    attachments?: CollabAttachment[];
    timeline?: string;
  }) => {
    const res = await request<ApiResponse<CollaborationRequest>>('/api/collaborations/request', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  getCollabRequests: async () => {
    const res = await request<ApiResponse<{ sent: CollaborationRequest[]; received: CollaborationRequest[] }>>('/api/collaborations/requests');
    return res.data || { sent: [], received: [] };
  },

  getCollaborationRequests: async () => {
    const res = await request<ApiResponse<{ sent: CollaborationRequest[]; received: CollaborationRequest[] }>>('/api/collaborations/requests');
    return res.data || { sent: [], received: [] };
  },

  updateCollabRequestStatus: async (requestId: string, status: CollabRequestStatus, responseMessage?: string) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, responseMessage })
    });
    return res.data!;
  },

  respondToCollaboration: async (requestId: string, status: CollabRequestStatus, responseMessage?: string) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, responseMessage })
    });
    return res.data!;
  },

  // --- Collab Room & Shared Workspace ---
  getCollabRoom: async (requestId: string) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}`);
    return res.data!;
  },

  addCollabStem: async (requestId: string, stem: { name: string; role: string; version?: string; url: string; size?: string; bpm?: number; key?: string }) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/stems`, {
      method: 'POST',
      body: JSON.stringify(stem)
    });
    return res.data!;
  },

  addCollabComment: async (requestId: string, comment: { timecodeSec: number; text: string }) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/comments`, {
      method: 'POST',
      body: JSON.stringify(comment)
    });
    return res.data!;
  },

  updateCollabComment: async (requestId: string, commentId: string, data: { resolved?: boolean; reply?: string }) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
    return res.data!;
  },

  sendCollabChatMessage: async (requestId: string, text: string) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ text })
    });
    return res.data!;
  },

  signSplitSheet: async (requestId: string) => {
    const res = await request<ApiResponse<CollaborationRequest>>(`/api/collaborations/requests/${requestId}/split-sheet/sign`, {
      method: 'POST'
    });
    return res.data!;
  },

  // --- Weekly Collab Matcher ---
  getCollabMatches: async () => {
    const res = await request<ApiResponse<CollabMatch[]>>('/api/collaborations/matches');
    return res.data || [];
  },

  refreshCollabMatches: async () => {
    const res = await request<ApiResponse<CollabMatch[]>>('/api/collaborations/matches/refresh', {
      method: 'POST'
    });
    return res.data || [];
  },

  // --- Notifications ---
  getNotifications: async () => {
    const res = await request<ApiResponse<{ notifications: Notification[]; unreadCount: number }>>('/api/notifications');
    return res.data || { notifications: [], unreadCount: 0 };
  },

  markNotificationRead: async (id: string) => {
    const res = await request<ApiResponse<{ success: boolean }>>(`/api/notifications/${id}/read`, {
      method: 'PUT'
    });
    return res.success;
  },

  markAllNotificationsRead: async () => {
    const res = await request<ApiResponse<{ message: string }>>('/api/notifications/read-all', {
      method: 'PUT'
    });
    return res.success;
  },

  // --- Phase 5: Relay Tracks ---
  getRelayTracks: async (status?: string) => {
    const q = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await request<ApiResponse<RelayTrack[]>>(`/api/relay-tracks${q}`);
    return res.data || [];
  },

  getRelayTrackById: async (id: string) => {
    const res = await request<ApiResponse<RelayTrack>>(`/api/relay-tracks/${id}`);
    return res.data!;
  },

  createRelayTrack: async (data: {
    title: string;
    genre: string;
    bpm: number;
    scaleOrRaga?: string;
    maxLayers?: number;
    turnDurationHours?: number;
    starterLayer: {
      title: string;
      instrument: string;
      audioUrl: string;
      duration?: string;
    };
  }) => {
    const res = await request<ApiResponse<RelayTrack>>('/api/relay-tracks', {
      method: 'POST',
      body: JSON.stringify(data)
    });
    return res.data!;
  },

  addRelayTrackLayer: async (id: string, layerData: {
    title: string;
    instrument: string;
    audioUrl: string;
    duration?: string;
  }) => {
    const res = await request<ApiResponse<RelayTrack>>(`/api/relay-tracks/${id}/layers`, {
      method: 'POST',
      body: JSON.stringify(layerData)
    });
    return res.data!;
  },

  // --- Phase 5: Collective Radio ---
  getRadioPlaylist: async () => {
    const res = await request<ApiResponse<RadioTrack[]>>('/api/radio/playlist');
    return res.data || [];
  },

  // --- Daily AI Content & Quizzes ---
  dailyGetToday: async (genre?: string) => {
    const q = genre ? `?genre=${encodeURIComponent(genre)}` : '';
    const res = await request<ApiResponse<any>>(`/api/daily/today${q}`);
    return res.data;
  },

  dailySubmitQuiz: async (quizId: string, payload: { answers: Record<string, number>; genre?: string; timeSpentSeconds?: number }) => {
    const res = await request<ApiResponse<any>>(`/api/daily/quiz/${quizId}/attempt`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  dailyGetStreak: async () => {
    const res = await request<ApiResponse<any>>('/api/daily/streak');
    return res.data;
  },

  dailySubmitChallengeEntry: async (challengeId: string, payload: { audioUrl?: string; textContent?: string; type?: 'audio' | 'text' }) => {
    const res = await request<ApiResponse<any>>(`/api/daily/challenge/${challengeId}/entries`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  dailyGetChallengeEntries: async (challengeId: string) => {
    const res = await request<ApiResponse<any[]>>(`/api/daily/challenge/${challengeId}/entries`);
    return res.data || [];
  },

  dailyVoteEntry: async (entryId: string) => {
    const res = await request<ApiResponse<{ newVotesCount: number }>>(`/api/daily/entries/${entryId}/vote`, {
      method: 'POST'
    });
    return res.data;
  },

  dailyReportQuestion: async (payload: { quizId: string; questionId: string; reason: string }) => {
    const res = await request<ApiResponse<null>>('/api/daily/quiz/report-question', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res;
  },

  dailyGetLeaderboard: async () => {
    const res = await request<ApiResponse<any[]>>('/api/daily/leaderboard');
    return res.data || [];
  },

  // --- Admin AI Content Management ---
  adminGetAIQueue: async (status?: string) => {
    const q = status ? `?status=${encodeURIComponent(status)}` : '';
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/queue${q}`);
    return res.data;
  },

  adminGenerateAIContent: async (genre: string, force = false) => {
    const res = await request<ApiResponse<any>>('/api/admin/ai-content/generate', {
      method: 'POST',
      body: JSON.stringify({ genre, force })
    });
    return res.data;
  },

  adminBatchGenerateAIContent: async (force = false) => {
    const res = await request<ApiResponse<any>>('/api/admin/ai-content/generate-all', {
      method: 'POST',
      body: JSON.stringify({ force })
    });
    return res.data;
  },

  adminApproveQuiz: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/quiz/${id}/approve`, {
      method: 'POST'
    });
    return res.data;
  },

  adminRejectQuiz: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/quiz/${id}/reject`, {
      method: 'POST'
    });
    return res.data;
  },

  adminUpdateQuiz: async (id: string, updates: any) => {
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/quiz/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return res.data;
  },

  adminApproveChallenge: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/challenge/${id}/approve`, {
      method: 'POST'
    });
    return res.data;
  },

  adminRejectChallenge: async (id: string) => {
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/challenge/${id}/reject`, {
      method: 'POST'
    });
    return res.data;
  },

  adminUpdateChallenge: async (id: string, updates: any) => {
    const res = await request<ApiResponse<any>>(`/api/admin/ai-content/challenge/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
    return res.data;
  },

  adminGetAISettings: async () => {
    const res = await request<ApiResponse<any>>('/api/admin/ai-content/settings');
    return res.data;
  },

  adminUpdateAISettings: async (settings: any) => {
    const res = await request<ApiResponse<any>>('/api/admin/ai-content/settings', {
      method: 'PUT',
      body: JSON.stringify(settings)
    });
    return res.data;
  },

  adminGetAILogs: async () => {
    const res = await request<ApiResponse<any>>('/api/admin/ai-content/logs');
    return res.data;
  },

  // --- Phase 5: Relay Tracks & Radio ---
  relayGetTracks: async (status?: 'IN_PROGRESS' | 'COMPLETED'): Promise<RelayTrack[]> => {
    const qs = status ? `?status=${status}` : '';
    const res = await request<ApiResponse<RelayTrack[]>>(`/api/relay-tracks${qs}`);
    return res.data || [];
  },

  relayGetTrackById: async (id: string): Promise<RelayTrack> => {
    const res = await request<ApiResponse<RelayTrack>>(`/api/relay-tracks/${id}`);
    return res.data!;
  },

  relayCreateTrack: async (payload: {
    title: string;
    genre: string;
    bpm?: number;
    scaleOrRaga?: string;
    maxLayers?: number;
    turnDurationHours?: number;
    starterLayer: {
      title: string;
      instrument: string;
      audioUrl: string;
      duration?: string;
    };
  }): Promise<RelayTrack> => {
    const res = await request<ApiResponse<RelayTrack>>('/api/relay-tracks', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  relayAddLayer: async (
    trackId: string,
    payload: {
      title: string;
      instrument: string;
      audioUrl: string;
      duration?: string;
    }
  ): Promise<RelayTrack> => {
    const res = await request<ApiResponse<RelayTrack>>(`/api/relay-tracks/${trackId}/layers`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  radioGetPlaylist: async (): Promise<RadioTrack[]> => {
    const res = await request<ApiResponse<RadioTrack[]>>('/api/radio/playlist');
    return res.data || [];
  },

  // --- Phase 6: Engagement, XP, Feedback Swap, Near You & Spotlight ---
  engagementGetMyLevel: async (): Promise<{ xp: number; level: LevelInfo }> => {
    const res = await request<ApiResponse<{ xp: number; level: LevelInfo }>>('/api/engagement/me/level');
    return res.data!;
  },

  engagementGetUserLevel: async (userId: string): Promise<{ xp: number; level: LevelInfo }> => {
    const res = await request<ApiResponse<{ xp: number; level: LevelInfo }>>(`/api/engagement/users/${userId}/level`);
    return res.data!;
  },

  engagementGetActivities: async (limit = 25): Promise<CommunityActivity[]> => {
    const res = await request<ApiResponse<CommunityActivity[]>>(`/api/engagement/activities?limit=${limit}`);
    return res.data || [];
  },

  engagementGetFeedbackSwap: async (): Promise<{
    items: FeedbackItem[];
    userReviewsGivenCount: number;
    feedbackSwapUnlocked: boolean;
  }> => {
    const res = await request<ApiResponse<{
      items: FeedbackItem[];
      userReviewsGivenCount: number;
      feedbackSwapUnlocked: boolean;
    }>>('/api/engagement/feedback-swap');
    return res.data || { items: [], userReviewsGivenCount: 0, feedbackSwapUnlocked: false };
  },

  engagementSubmitFeedbackTrack: async (payload: {
    title: string;
    genre: string;
    audioUrl: string;
    description?: string;
  }): Promise<FeedbackItem> => {
    const res = await request<ApiResponse<FeedbackItem>>('/api/engagement/feedback-swap', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  engagementSubmitPeerReview: async (
    feedbackItemId: string,
    payload: {
      ratings: { mix: number; melodyOrRaga: number; rhythm: number };
      comments: string;
    }
  ): Promise<FeedbackItem> => {
    const res = await request<ApiResponse<FeedbackItem>>(`/api/engagement/feedback-swap/${feedbackItemId}/review`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  engagementGetNearYou: async (city?: string): Promise<{ city: string; data: MusicianProfile[] }> => {
    const q = city ? `?city=${encodeURIComponent(city)}` : '';
    const res = await request<ApiResponse<MusicianProfile[]> & { city: string }>(`/api/engagement/near-you${q}`);
    return {
      city: res.city || city || 'Your Area',
      data: res.data || []
    };
  },

  engagementGetSpotlight: async (): Promise<{
    spotlightArtist: MusicianProfile | null;
    trackOfTheWeek: any;
    updatedAt: string;
  }> => {
    const res = await request<ApiResponse<{
      spotlightArtist: MusicianProfile | null;
      trackOfTheWeek: any;
      updatedAt: string;
    }>>('/api/engagement/spotlight');
    return res.data!;
  },

  engagementAdminUpdateSpotlight: async (payload: {
    spotlightArtistId?: string;
    spotlightCustomBio?: string;
    trackOfTheWeek?: any;
  }): Promise<any> => {
    const res = await request<ApiResponse<any>>('/api/engagement/admin/spotlight', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
    return res.data;
  },

  // --- Phase 3 & 4: Opportunities Board ---
  getOpportunities: async (params?: { instrument?: string; genre?: string; status?: string }): Promise<Opportunity[]> => {
    const q = new URLSearchParams();
    if (params?.instrument && params.instrument !== 'All') q.set('instrument', params.instrument);
    if (params?.genre && params.genre !== 'All') q.set('genre', params.genre);
    if (params?.status) q.set('status', params.status);
    const qs = q.toString() ? `?${q.toString()}` : '';
    const res = await request<ApiResponse<Opportunity[]>>(`/api/engagement/opportunities${qs}`);
    return res.data || [];
  },

  createOpportunity: async (payload: {
    title: string;
    description: string;
    instruments: string[];
    genres: string[];
    deadline: string;
    budget?: string;
  }): Promise<Opportunity> => {
    const res = await request<ApiResponse<Opportunity>>('/api/engagement/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  respondToOpportunity: async (
    opportunityId: string,
    payload: {
      message: string;
      role: string;
      sampleUrl?: string;
      proposedFee?: string;
    }
  ): Promise<OpportunityResponse> => {
    const res = await request<ApiResponse<OpportunityResponse>>(`/api/engagement/opportunities/${opportunityId}/respond`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  closeOpportunity: async (id: string): Promise<Opportunity> => {
    const res = await request<ApiResponse<Opportunity>>(`/api/engagement/opportunities/${id}/close`, {
      method: 'PUT'
    });
    return res.data!;
  },

  // --- Phase 3 & 4: Listening Parties ---
  getListeningParties: async (): Promise<ListeningParty[]> => {
    const res = await request<ApiResponse<ListeningParty[]>>('/api/engagement/listening-parties');
    return res.data || [];
  },

  createListeningParty: async (payload: {
    title: string;
    trackTitle: string;
    trackAudioUrl: string;
    trackCoverUrl?: string;
    scheduledAt: string;
  }): Promise<ListeningParty> => {
    const res = await request<ApiResponse<ListeningParty>>('/api/engagement/listening-parties', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.data!;
  },

  sendListeningPartyReaction: async (partyId: string, emoji: string): Promise<ListeningParty> => {
    const res = await request<ApiResponse<ListeningParty>>(`/api/engagement/listening-parties/${partyId}/reactions`, {
      method: 'POST',
      body: JSON.stringify({ emoji })
    });
    return res.data!;
  },

  sendListeningPartyChat: async (partyId: string, text: string): Promise<ListeningParty> => {
    const res = await request<ApiResponse<ListeningParty>>(`/api/engagement/listening-parties/${partyId}/chat`, {
      method: 'POST',
      body: JSON.stringify({ text })
    });
    return res.data!;
  }
};
