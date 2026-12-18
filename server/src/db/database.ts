import fs from 'fs';
import path from 'path';
import { 
  User, 
  MusicianProfile, 
  CollaborationRequest, 
  DiscoverFilterParams, 
  CollabRequestStatus,
  CompensationType,
  Notification,
  CollabAttachment,
  CollabStem,
  CollabComment,
  CollabChatMessage,
  CollabSplitSheet,
  PublicStem,
  RelayTrack,
  RelayTrackLayer,
  RadioTrack,
  LevelTier,
  LevelInfo,
  PeerReview,
  FeedbackItem,
  CommunityActivity,
  SpotlightConfig,
  Opportunity,
  OpportunityResponse,
  ListeningParty
} from '../../../shared/types';
import { EnvironmentConfig } from '../config/env';
import { hasPostgresUrl, PostgresDirectoryStore } from './postgresDirectory';

function getCanonicalDataFilePath(): string {
  if (process.env.SWAR_DATA_FILE) {
    return path.resolve(process.env.SWAR_DATA_FILE);
  }
  if (process.env.VERCEL) {
    return path.join('/tmp', 'swar-data', 'swar-data.json');
  }
  let currentDir = __dirname;
  while (currentDir !== '/' && !fs.existsSync(path.join(currentDir, 'package.json'))) {
    currentDir = path.dirname(currentDir);
  }
  return path.join(currentDir, 'swar-data.json');
}

const DATA_FILE = getCanonicalDataFilePath();
const DEMO_FIXTURES_FILE = path.join(__dirname, 'demo-fixtures.json');

export interface DatabaseState {
  users: User[];
  profiles: MusicianProfile[];
  follows: { followerId: string; followingId: string; createdAt: string }[];
  favourites: { userId: string; musicianId: string; createdAt: string }[];
  collabRequests: CollaborationRequest[];
  reports: { id: string; reporterId: string; targetId: string; reason: string; createdAt: string }[];
  notifications: Notification[];
  relayTracks?: RelayTrack[];
  feedbackItems?: FeedbackItem[];
  activities?: CommunityActivity[];
  spotlightConfig?: SpotlightConfig;
  opportunities?: Opportunity[];
  opportunityResponses?: OpportunityResponse[];
  listeningParties?: ListeningParty[];
}

class Database {
  private state: DatabaseState;
  private pgSyncPromise: Promise<void> | null = null;
  private pgSyncedOnce = false;

  constructor() {
    this.state = this.loadData();
  }

  /**
   * Initializes database state.
   * In Production: NEVER automatically seeds fake accounts or hardcoded fallbacks.
   * If data file does not exist, initializes clean empty collections.
   */
  private loadData(): DatabaseState {
    const emptyState: DatabaseState = {
      users: [],
      profiles: [],
      follows: [],
      favourites: [],
      collabRequests: [],
      reports: [],
      notifications: [],
      relayTracks: [],
      feedbackItems: [],
      activities: [],
      spotlightConfig: {
        updatedAt: new Date().toISOString()
      },
      opportunities: [],
      opportunityResponses: [],
      listeningParties: []
    };

    const usingPostgres = hasPostgresUrl();

    try {
      if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed.users && parsed.profiles) {
          const allowDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
          const cleanUsers = usingPostgres
            ? []
            : allowDemo
              ? (parsed.users || [])
              : (parsed.users || []).filter((u: any) => !u.isDemoAccount);
          const cleanProfiles = usingPostgres
            ? []
            : allowDemo
              ? (parsed.profiles || [])
              : (parsed.profiles || []).filter((p: any) => !p.isDemoAccount);

          // Promote explicitly configured ADMIN_EMAIL only (no hardcoded usernames or fallback emails)
          const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
          if (adminEmail) {
            cleanUsers.forEach((u: any) => {
              if (u.email?.toLowerCase() === adminEmail) {
                u.role = 'ADMIN';
              }
            });
          }

          return {
            users: cleanUsers,
            profiles: cleanProfiles,
            follows: usingPostgres ? [] : (parsed.follows || []),
            favourites: usingPostgres ? [] : (parsed.favourites || []),
            collabRequests: usingPostgres ? [] : (parsed.collabRequests || []),
            reports: parsed.reports || [],
            notifications: parsed.notifications || [],
            relayTracks: parsed.relayTracks || [],
            feedbackItems: parsed.feedbackItems || [],
            activities: parsed.activities || [],
            spotlightConfig: parsed.spotlightConfig || { updatedAt: new Date().toISOString() },
            opportunities: parsed.opportunities || [],
            opportunityResponses: parsed.opportunityResponses || [],
            listeningParties: parsed.listeningParties || []
          };
        }
      }
    } catch (err) {
      console.warn('[Database] Could not read existing swar-data.json, starting with clean state:', err);
    }

    if (!usingPostgres && !process.env.VERCEL) {
      this.saveData(emptyState);
    }
    return emptyState;
  }

  private saveData(data?: DatabaseState) {
    // When PostgreSQL is active or running on Vercel, never store directory users/profiles/collabs in ephemeral /tmp JSON
    const stateToPersist = data || this.state;
    if (process.env.VERCEL && !hasPostgresUrl()) {
      console.warn('[Database] Skipping /tmp JSON persistence on Vercel because PostgreSQL is not configured.');
      return;
    }

    try {
      const dir = path.dirname(DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const payload: DatabaseState = hasPostgresUrl()
        ? {
            ...stateToPersist,
            users: [],
            profiles: [],
            follows: [],
            favourites: [],
            collabRequests: []
          }
        : stateToPersist;

      fs.writeFileSync(DATA_FILE, JSON.stringify(payload, null, 2), 'utf-8');
    } catch (err) {
      console.error('[Database] Failed to save swar-data.json:', err);
    }
  }

  /**
   * Synchronizes users, profiles, follows, favourites, and collaboration requests from PostgreSQL.
   * On Vercel serverless instances, called on incoming requests so members stay consistent across instances.
   */
  public async syncFromPostgres(force = false): Promise<void> {
    if (!hasPostgresUrl()) return;
    if (!force && this.pgSyncedOnce) return;
    if (this.pgSyncPromise) return this.pgSyncPromise;

    this.pgSyncPromise = (async () => {
      const snapshot = await PostgresDirectoryStore.loadSnapshot();
      this.state.users = snapshot.users;
      this.state.profiles = snapshot.profiles;
      this.state.follows = snapshot.follows;
      this.state.favourites = snapshot.favourites;
      this.state.collabRequests = snapshot.collabRequests;
      this.pgSyncedOnce = true;
    })();

    try {
      await this.pgSyncPromise;
    } finally {
      this.pgSyncPromise = null;
    }
  }

  // --- Controlled Demo Account Management (Strictly Blocked in Production) ---

  /**
   * Seeds demo accounts into the database only via deliberate development command.
   * Fails closed in production.
   */
  public seedDemoData(): { seededUsers: number; seededProfiles: number } {
    EnvironmentConfig.assertDemoAllowed('Demo data seeding');

    if (!fs.existsSync(DEMO_FIXTURES_FILE)) {
      throw new Error(`Demo fixtures file not found at ${DEMO_FIXTURES_FILE}`);
    }

    const fixturesRaw = fs.readFileSync(DEMO_FIXTURES_FILE, 'utf-8');
    const fixtures: DatabaseState = JSON.parse(fixturesRaw);

    let seededUsers = 0;
    let seededProfiles = 0;

    // Merge fixture users without overwriting real users
    for (const u of fixtures.users) {
      const existingIdx = this.state.users.findIndex(existing => existing.id === u.id || existing.email === u.email);
      const demoUser: User = {
        ...u,
        isDemoAccount: true,
        isVerified: true
      };

      if (existingIdx >= 0) {
        if (this.state.users[existingIdx].isDemoAccount) {
          this.state.users[existingIdx] = demoUser;
        }
      } else {
        this.state.users.push(demoUser);
        seededUsers++;
      }
    }

    // Merge fixture profiles without overwriting real profiles
    for (const p of fixtures.profiles) {
      const existingIdx = this.state.profiles.findIndex(existing => existing.id === p.id || existing.userId === p.userId);
      const demoProfile: MusicianProfile = {
        ...p,
        isDemoAccount: true,
        isVerified: true
      };

      if (existingIdx >= 0) {
        if (this.state.profiles[existingIdx].isDemoAccount) {
          this.state.profiles[existingIdx] = demoProfile;
        }
      } else {
        this.state.profiles.push(demoProfile);
        seededProfiles++;
      }
    }

    // Merge fixture collabs and notifications
    if (fixtures.collabRequests) {
      for (const cr of fixtures.collabRequests) {
        if (!this.state.collabRequests.some(c => c.id === cr.id)) {
          this.state.collabRequests.push(cr);
        }
      }
    }

    if (fixtures.notifications) {
      for (const notif of fixtures.notifications) {
        if (!this.state.notifications.some(n => n.id === notif.id)) {
          this.state.notifications.push(notif);
        }
      }
    }

    this.saveData();
    return { seededUsers, seededProfiles };
  }

  /**
   * Purges all demo accounts while strictly preserving genuine registered users.
   * Fails closed in production.
   */
  public clearDemoData(): { removedUsers: number; removedProfiles: number } {
    EnvironmentConfig.assertDemoAllowed('Demo data clearing');

    const initialUsersCount = this.state.users.length;
    const initialProfilesCount = this.state.profiles.length;

    const demoUserIds = new Set(
      this.state.users.filter(u => u.isDemoAccount === true).map(u => u.id)
    );

    // Filter out demo users and profiles
    this.state.users = this.state.users.filter(u => u.isDemoAccount !== true);
    this.state.profiles = this.state.profiles.filter(p => p.isDemoAccount !== true);

    // Clean up follows, favourites, collabRequests involving demo accounts
    this.state.follows = this.state.follows.filter(
      f => !demoUserIds.has(f.followerId) && !demoUserIds.has(f.followingId)
    );
    this.state.favourites = this.state.favourites.filter(
      fav => !demoUserIds.has(fav.userId) && !demoUserIds.has(fav.musicianId)
    );
    this.state.collabRequests = this.state.collabRequests.filter(
      cr => !demoUserIds.has(cr.senderId) && !demoUserIds.has(cr.recipientId)
    );
    this.state.notifications = this.state.notifications.filter(
      n => !demoUserIds.has(n.userId)
    );

    this.saveData();

    return {
      removedUsers: initialUsersCount - this.state.users.length,
      removedProfiles: initialProfilesCount - this.state.profiles.length
    };
  }

  /**
   * Returns complete statistics on real vs demo records.
   */
  public getDatabaseStats() {
    const realUsers = this.state.users.filter(u => !u.isDemoAccount).length;
    const demoUsers = this.state.users.filter(u => u.isDemoAccount === true).length;
    const realProfiles = this.state.profiles.filter(p => !p.isDemoAccount).length;
    const demoProfiles = this.state.profiles.filter(p => p.isDemoAccount === true).length;

    return {
      totalUsers: this.state.users.length,
      realUsers,
      demoUsers,
      totalProfiles: this.state.profiles.length,
      realProfiles,
      demoProfiles
    };
  }

  // --- Musician Queries with Multi-Facet Filters & Relevance Scoring ---

  public getMusicians(params: DiscoverFilterParams, currentUserId?: string): { profiles: MusicianProfile[]; total: number } {
    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();

    // In production, strictly exclude any demo persona
    let result = this.state.profiles.filter(p => {
      if (!showDemo && p.isDemoAccount) return false;
      // Only return completed, active profiles
      if (!p.fullName?.trim() || !p.primaryProfession?.trim() || !p.username?.trim()) return false;
      return true;
    });

    // Filter by query with multi-term tokenization and relevance scoring
    if (params.query && params.query.trim()) {
      const q = params.query.toLowerCase().trim();
      const words = q.split(/\s+/).filter(w => w.length > 0);
      const scored: { profile: MusicianProfile; score: number }[] = [];

      for (const p of result) {
        let score = 0;
        const fullName = (p.fullName || '').toLowerCase();
        const username = (p.username || '').toLowerCase();
        const primaryProf = (p.primaryProfession || '').toLowerCase();
        const professions = (p.professions || []).map(pr => pr.toLowerCase());
        const skills = (p.skills || []).map(s => s.toLowerCase());
        const genres = (p.genres || []).map(g => g.toLowerCase());
        const languages = (p.languages || []).map(l => l.toLowerCase());
        const city = (p.city || '').toLowerCase();
        const country = (p.country || '').toLowerCase();
        const tagline = (p.tagline || '').toLowerCase();
        const bio = (p.bio || '').toLowerCase();
        const portfolioTitles = (p.portfolio || []).map(item => (item.title || '').toLowerCase());
        const portfolioDescs = (p.portfolio || []).map(item => (item.description || '').toLowerCase());

        // Full phrase matching bonus
        if (fullName === q) score += 40;
        else if (fullName.includes(q)) score += 20;
        if (username.includes(q)) score += 15;
        if (primaryProf.includes(q)) score += 15;
        if (professions.some(pr => pr.includes(q))) score += 12;
        if (skills.some(s => s.includes(q))) score += 10;
        if (genres.some(g => g.includes(q))) score += 10;
        if (languages.some(l => l.includes(q))) score += 10;
        if (city.includes(q) || country.includes(q)) score += 8;
        if (tagline.includes(q) || bio.includes(q)) score += 6;

        // Multi-term word token scoring
        let matchedTerms = 0;
        for (const w of words) {
          let termMatched = false;
          if (fullName.includes(w)) { score += 10; termMatched = true; }
          if (username.includes(w)) { score += 8; termMatched = true; }
          if (primaryProf.includes(w) || professions.some(pr => pr.includes(w))) { score += 10; termMatched = true; }
          if (skills.some(s => s.includes(w))) { score += 7; termMatched = true; }
          if (genres.some(g => g.includes(w))) { score += 7; termMatched = true; }
          if (languages.some(l => l.includes(w))) { score += 7; termMatched = true; }
          if (city.includes(w) || country.includes(w)) { score += 5; termMatched = true; }
          if (tagline.includes(w) || bio.includes(w)) { score += 4; termMatched = true; }
          if (portfolioTitles.some(t => t.includes(w)) || portfolioDescs.some(d => d.includes(w))) { score += 4; termMatched = true; }

          if (termMatched) matchedTerms++;
        }

        if (score > 0 && (matchedTerms > 0 || score >= 10)) {
          if (words.length > 1 && matchedTerms >= words.length) {
            score += 25;
          }
          scored.push({ profile: p, score });
        }
      }

      scored.sort((a, b) => b.score - a.score);
      result = scored.map(s => s.profile);
    }

    // Filter by profession
    if (params.profession && params.profession !== 'ALL') {
      const targetProf = params.profession.toLowerCase();
      result = result.filter(p => 
        (p.primaryProfession || '').toLowerCase().includes(targetProf) ||
        (p.professions || []).some(pr => pr.toLowerCase().includes(targetProf))
      );
    }

    // Filter by genre
    if (params.genre && params.genre !== 'ALL') {
      const targetGenre = params.genre.toLowerCase();
      result = result.filter(p => 
        (p.genres || []).some(g => {
          const gl = g.toLowerCase();
          return gl.includes(targetGenre) || targetGenre.includes(gl);
        })
      );
    }

    // Filter by experience level
    if (params.experience && params.experience !== 'ALL') {
      result = result.filter(p => p.experienceLevel === params.experience);
    }

    // Filter by location
    if (params.location && params.location !== 'ALL') {
      const loc = params.location.toLowerCase();
      result = result.filter(p => 
        (p.country || '').toLowerCase().includes(loc) || 
        (p.city || '').toLowerCase().includes(loc)
      );
    }

    // Filter by language
    if (params.language && params.language !== 'ALL') {
      const targetLang = params.language.toLowerCase();
      result = result.filter(p => 
        (p.languages || []).some(l => l.toLowerCase().includes(targetLang))
      );
    }

    // Filter by availability
    if (params.availability && params.availability !== 'ALL') {
      result = result.filter(p => p.availability === params.availability);
    }

    // Filter by remote availability
    if (params.remoteOnly) {
      result = result.filter(p => p.remoteAvailable);
    }

    // Sorting
    const sort = params.sortBy || 'relevance';
    if (sort === 'followers') {
      result.sort((a, b) => b.followersCount - a.followersCount);
    } else if (sort === 'experience') {
      result.sort((a, b) => b.yearsOfExperience - a.yearsOfExperience);
    } else if (sort === 'activity') {
      result.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    }

    // Decorate with user-specific flags
    const decorated = result.map(p => {
      const isFollowing = currentUserId 
        ? this.state.follows.some(f => f.followerId === currentUserId && f.followingId === p.userId)
        : false;
      const isFavourited = currentUserId 
        ? this.state.favourites.some(fav => fav.userId === currentUserId && fav.musicianId === p.userId)
        : false;
      return {
        ...p,
        isFollowing,
        isFavourited
      };
    });

    return {
      profiles: decorated,
      total: decorated.length
    };
  }

  public getAvailableFilterOptions(): { locations: string[]; languages: string[] } {
    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
    const locSet = new Set<string>();
    const langSet = new Set<string>();

    const eligibleProfiles = this.state.profiles.filter(p => {
      if (!showDemo && p.isDemoAccount) return false;
      return Boolean(p.fullName?.trim() && p.primaryProfession?.trim());
    });

    eligibleProfiles.forEach(p => {
      if (p.country) locSet.add(p.country);
      if (p.city) locSet.add(p.city);
      (p.languages || []).forEach(l => langSet.add(l));
    });

    return {
      locations: Array.from(locSet).sort(),
      languages: Array.from(langSet).sort()
    };
  }

  public getMusicianByUsername(username: string, currentUserId?: string): MusicianProfile | null {
    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
    const profile = this.state.profiles.find(p => p.username.toLowerCase() === username.toLowerCase());
    if (!profile) return null;

    if (!showDemo && profile.isDemoAccount) {
      return null;
    }

    const isFollowing = currentUserId 
      ? this.state.follows.some(f => f.followerId === currentUserId && f.followingId === profile.userId)
      : false;
    const isFavourited = currentUserId 
      ? this.state.favourites.some(fav => fav.userId === currentUserId && fav.musicianId === profile.userId)
      : false;

    return {
      ...profile,
      isFollowing,
      isFavourited
    };
  }

  public getMusicianById(id: string, currentUserId?: string): MusicianProfile | null {
    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
    const profile = this.state.profiles.find(p => p.id === id || p.userId === id);
    if (!profile) return null;

    if (!showDemo && profile.isDemoAccount) {
      return null;
    }

    const isFollowing = currentUserId 
      ? this.state.follows.some(f => f.followerId === currentUserId && f.followingId === profile.userId)
      : false;
    const isFavourited = currentUserId 
      ? this.state.favourites.some(fav => fav.userId === currentUserId && fav.musicianId === profile.userId)
      : false;

    return {
      ...profile,
      isFollowing,
      isFavourited
    };
  }

  public toggleFollow(followerId: string, targetUserId: string): { isFollowing: boolean; newFollowerCount: number } {
    if (followerId === targetUserId) {
      throw new Error('You cannot follow your own profile');
    }

    const targetUser = this.findUserById(targetUserId);
    if (!targetUser) throw new Error('Target musician not found');

    const existingIdx = this.state.follows.findIndex(
      f => f.followerId === followerId && f.followingId === targetUserId
    );

    const targetProfile = this.state.profiles.find(p => p.userId === targetUserId);
    const followerProfile = this.state.profiles.find(p => p.userId === followerId);

    let isFollowing = false;
    let newFollowerCount = targetProfile ? targetProfile.followersCount : 0;

    if (existingIdx >= 0) {
      this.state.follows.splice(existingIdx, 1);
      if (targetProfile) {
        targetProfile.followersCount = Math.max(0, targetProfile.followersCount - 1);
        newFollowerCount = targetProfile.followersCount;
      }
      if (followerProfile) {
        followerProfile.followingCount = Math.max(0, followerProfile.followingCount - 1);
      }
    } else {
      this.state.follows.push({
        followerId,
        followingId: targetUserId,
        createdAt: new Date().toISOString()
      });
      if (targetProfile) {
        targetProfile.followersCount += 1;
        newFollowerCount = targetProfile.followersCount;
      }
      if (followerProfile) {
        followerProfile.followingCount += 1;
      }
      isFollowing = true;

      this.createNotification({
        userId: targetUserId,
        title: 'New Follower',
        message: `${followerProfile ? followerProfile.fullName : 'A musician'} started following your creative journey.`,
        type: 'FOLLOW',
        link: followerProfile ? `/explore/${followerProfile.username}` : '/explore'
      });
    }

    this.saveData();
    return { isFollowing, newFollowerCount };
  }

  public toggleFavourite(userId: string, targetUserId: string): { isFavourited: boolean } {
    const existingIdx = this.state.favourites.findIndex(
      fav => fav.userId === userId && fav.musicianId === targetUserId
    );

    let isFavourited = false;
    if (existingIdx >= 0) {
      this.state.favourites.splice(existingIdx, 1);
    } else {
      this.state.favourites.push({
        userId,
        musicianId: targetUserId,
        createdAt: new Date().toISOString()
      });
      isFavourited = true;
    }

    this.saveData();
    return { isFavourited };
  }

  public getUserFavourites(userId: string): MusicianProfile[] {
    const userFavs = this.state.favourites.filter(f => f.userId === userId);
    const favMusicianIds = new Set(userFavs.map(f => f.musicianId));

    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
    return this.state.profiles
      .filter(p => {
        if (!showDemo && p.isDemoAccount) return false;
        return favMusicianIds.has(p.userId);
      })
      .map(p => ({
        ...p,
        isFavourited: true
      }));
  }

  public createCollabRequest(data: {
    senderId: string;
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
  }): CollaborationRequest {
    if (data.senderId === data.recipientId) {
      throw new Error('You cannot propose a collaboration to yourself');
    }

    const senderProfile = this.getMusicianById(data.senderId);
    const recipientProfile = this.getMusicianById(data.recipientId);

    if (!senderProfile) throw new Error('Sender musician profile not found');
    if (!recipientProfile) throw new Error('Recipient musician profile not found');

    const existingPending = this.state.collabRequests.find(
      r => r.senderId === data.senderId && r.recipientId === data.recipientId && r.status === 'PENDING'
    );
    if (existingPending) {
      throw new Error('A pending collaboration request to this artist is already active');
    }

    const newRequest: CollaborationRequest = {
      id: `collab-req-${Date.now()}`,
      senderId: data.senderId,
      sender: {
        id: senderProfile.userId,
        fullName: senderProfile.fullName,
        username: senderProfile.username,
        avatarUrl: senderProfile.avatarUrl,
        profession: senderProfile.primaryProfession
      },
      recipientId: data.recipientId,
      recipient: {
        id: recipientProfile.userId,
        fullName: recipientProfile.fullName,
        username: recipientProfile.username,
        avatarUrl: recipientProfile.avatarUrl,
        profession: recipientProfile.primaryProfession
      },
      projectTitle: data.projectTitle.trim(),
      projectConcept: data.projectConcept.trim(),
      targetGenre: data.targetGenre.trim(),
      roleRequested: data.roleRequested.trim(),
      collaborationType: data.collaborationType,
      compensationType: data.compensationType || 'ROYALTY_SPLIT',
      budget: data.budget ? data.budget.trim() : undefined,
      deadline: data.deadline,
      expectedContribution: data.expectedContribution ? data.expectedContribution.trim() : undefined,
      referenceLink: data.referenceLink ? data.referenceLink.trim() : undefined,
      attachments: data.attachments || [],
      timeline: data.timeline ? data.timeline.trim() : undefined,
      status: 'PENDING',
      stems: [],
      timecodeComments: [],
      chatMessages: [],
      splitSheet: {
        masterSplit: { senderPercent: 50, recipientPercent: 50 },
        publishingSplit: { senderPercent: 50, recipientPercent: 50 },
        terms: "SWAR Mutual Production & Master Split Agreement: Both artists retain an undivided 50% ownership in the Master Sound Recording and 50% ownership in Musical Composition & Publishing. Commercial distribution across DSPs requires mutual consent.",
        isFullySigned: false
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.state.collabRequests.unshift(newRequest);

    this.createNotification({
      userId: data.recipientId,
      title: 'New Collaboration Proposal',
      message: `${senderProfile.fullName} proposed collaborating on "${data.projectTitle}".`,
      type: 'COLLAB_RECEIVED',
      link: '/studio?tab=received'
    });

    this.saveData();
    return newRequest;
  }

  private ensureCollabRoomFields(request: CollaborationRequest): void {
    if (!request.stems) request.stems = [];
    if (!request.timecodeComments) request.timecodeComments = [];
    if (!request.chatMessages) request.chatMessages = [];
    if (!request.splitSheet) {
      request.splitSheet = {
        masterSplit: { senderPercent: 50, recipientPercent: 50 },
        publishingSplit: { senderPercent: 50, recipientPercent: 50 },
        terms: "SWAR Mutual Production & Master Split Agreement: Both artists retain an undivided 50% ownership in the Master Sound Recording and 50% ownership in Musical Composition & Publishing. Commercial distribution across DSPs requires mutual consent.",
        isFullySigned: false
      };
    }
  }

  public getCollabRequests(userId: string): { sent: CollaborationRequest[]; received: CollaborationRequest[] } {
    const sent = this.state.collabRequests.filter(r => r.senderId === userId);
    const received = this.state.collabRequests.filter(r => r.recipientId === userId);
    sent.forEach(r => this.ensureCollabRoomFields(r));
    received.forEach(r => this.ensureCollabRoomFields(r));
    return { sent, received };
  }

  public getCollabRequestById(requestId: string, userId?: string): CollaborationRequest | null {
    const request = this.state.collabRequests.find(r => r.id === requestId);
    if (!request) return null;
    if (userId && request.senderId !== userId && request.recipientId !== userId) {
      throw new Error('Unauthorized to view this collaboration workspace');
    }
    this.ensureCollabRoomFields(request);
    return request;
  }

  public addCollabStem(
    requestId: string,
    userId: string,
    stem: { name: string; role: string; version?: string; url: string; size?: string; bpm?: number; key?: string }
  ): CollaborationRequest {
    const request = this.getCollabRequestById(requestId, userId);
    if (!request) throw new Error('Collaboration request not found');
    const user = this.findUserById(userId);

    const newStem: CollabStem = {
      id: `stem-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      name: stem.name.trim(),
      role: stem.role || 'Stems',
      version: stem.version || `v${(request.stems?.length || 0) + 1}`,
      url: stem.url,
      size: stem.size || '4.2 MB',
      uploaderId: userId,
      uploaderName: user ? user.fullName : 'Collaborator',
      uploadedAt: new Date().toISOString(),
      bpm: stem.bpm,
      key: stem.key
    };

    request.stems!.unshift(newStem);
    request.updatedAt = new Date().toISOString();
    this.saveData();
    return request;
  }

  public updateCollabComment(
    requestId: string,
    commentId: string,
    userId: string,
    update: { resolved?: boolean; reply?: string }
  ): CollaborationRequest {
    const request = this.getCollabRequestById(requestId, userId);
    if (!request) throw new Error('Collaboration request not found');
    const comment = request.timecodeComments?.find(c => c.id === commentId);
    if (!comment) throw new Error('Comment not found');

    if (update.resolved !== undefined) comment.resolved = update.resolved;
    if (update.reply !== undefined) comment.reply = update.reply;
    request.updatedAt = new Date().toISOString();
    this.saveData();
    return request;
  }

  public addCollabComment(
    requestId: string,
    userId: string,
    comment: { timecodeSec: number; text: string }
  ): CollaborationRequest {
    const request = this.getCollabRequestById(requestId, userId);
    if (!request) throw new Error('Collaboration request not found');
    const user = this.findUserById(userId);

    const newComment: CollabComment = {
      id: `comment-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      authorId: userId,
      authorName: user ? user.fullName : 'Collaborator',
      authorAvatar: user?.avatarUrl,
      timecodeSec: comment.timecodeSec,
      text: comment.text.trim(),
      createdAt: new Date().toISOString()
    };

    request.timecodeComments!.push(newComment);
    request.updatedAt = new Date().toISOString();
    this.saveData();
    return request;
  }

  public addCollabChatMessage(
    requestId: string,
    userId: string,
    text: string
  ): CollaborationRequest {
    const request = this.getCollabRequestById(requestId, userId);
    if (!request) throw new Error('Collaboration request not found');
    const user = this.findUserById(userId);

    const newMsg: CollabChatMessage = {
      id: `chat-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      senderId: userId,
      senderName: user ? user.fullName : 'Collaborator',
      senderAvatar: user?.avatarUrl,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };

    request.chatMessages!.push(newMsg);
    request.updatedAt = new Date().toISOString();
    this.saveData();
    return request;
  }

  public signCollabSplitSheet(requestId: string, userId: string): CollaborationRequest {
    const request = this.getCollabRequestById(requestId, userId);
    if (!request) throw new Error('Collaboration request not found');
    this.ensureCollabRoomFields(request);

    const now = new Date().toISOString();
    if (request.senderId === userId) {
      request.splitSheet!.senderSignedAt = now;
    } else if (request.recipientId === userId) {
      request.splitSheet!.recipientSignedAt = now;
    } else {
      throw new Error('Only direct participants can sign this split sheet agreement');
    }

    if (request.splitSheet!.senderSignedAt && request.splitSheet!.recipientSignedAt) {
      request.splitSheet!.isFullySigned = true;
    }

    request.updatedAt = now;
    this.saveData();
    return request;
  }

  public updateCollabRequestStatus(
    requestId: string,
    userId: string,
    status: CollabRequestStatus,
    responseMessage?: string
  ): CollaborationRequest {
    const request = this.state.collabRequests.find(r => r.id === requestId);
    if (!request) throw new Error('Collaboration request not found');

    if (status === 'CANCELLED') {
      if (request.senderId !== userId) {
        throw new Error('Only the sender can cancel a collaboration request');
      }
    } else {
      if (request.recipientId !== userId) {
        throw new Error('Only the recipient can accept or decline this collaboration request');
      }
    }

    if (request.status !== 'PENDING') {
      throw new Error(`Cannot change collaboration request status from ${request.status} to ${status}`);
    }

    request.status = status;
    request.updatedAt = new Date().toISOString();
    if (responseMessage) {
      request.responseMessage = responseMessage.trim();
    }

    if (status === 'ACCEPTED') {
      const recipient = this.getMusicianById(request.recipientId);
      this.createNotification({
        userId: request.senderId,
        title: 'Proposal Accepted! 🎶',
        message: `${recipient ? recipient.fullName : 'Collaborator'} accepted your project "${request.projectTitle}".`,
        type: 'COLLAB_ACCEPTED',
        link: '/dashboard/collaborations'
      });

      const senderProf = this.state.profiles.find(p => p.userId === request.senderId);
      const recipProf = this.state.profiles.find(p => p.userId === request.recipientId);
      if (senderProf) senderProf.completedCollaborationsCount += 1;
      if (recipProf) recipProf.completedCollaborationsCount += 1;
    } else if (status === 'DECLINED') {
      const recipient = this.getMusicianById(request.recipientId);
      this.createNotification({
        userId: request.senderId,
        title: 'Collaboration Update',
        message: `${recipient ? recipient.fullName : 'Collaborator'} was unable to accept "${request.projectTitle}".`,
        type: 'COLLAB_DECLINED',
        link: '/dashboard/collaborations'
      });
    }

    this.saveData();
    return request;
  }

  // --- PostgreSQL-backed Async Mutations for Serverless Consistency ---

  public async createUserAsync(
    user: User,
    profileData?: Partial<MusicianProfile>,
    passwordHash = ''
  ): Promise<{ user: User; profile: MusicianProfile }> {
    await this.syncFromPostgres(true);
    const created = this.createUser(user, profileData);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.upsertUserAndProfile(created.user, created.profile, passwordHash);
    }
    return created;
  }

  public async updateProfileAsync(userId: string, data: Partial<MusicianProfile>): Promise<MusicianProfile> {
    await this.syncFromPostgres(true);
    const updated = this.updateProfile(userId, data);
    if (hasPostgresUrl()) {
      const user = this.state.users.find(u => u.id === userId);
      if (user) {
        await PostgresDirectoryStore.upsertUserAndProfile(user, updated);
      }
    }
    return updated;
  }

  public async addDemoAudioToProfileAsync(userId: string, track: import('../../../shared/types').PortfolioItem): Promise<MusicianProfile> {
    await this.syncFromPostgres(true);
    const updated = this.addDemoAudioToProfile(userId, track);
    if (hasPostgresUrl()) {
      const user = this.state.users.find(u => u.id === userId);
      if (user) {
        await PostgresDirectoryStore.upsertUserAndProfile(user, updated);
      }
    }
    return updated;
  }

  public async toggleFollowAsync(followerId: string, targetUserId: string): Promise<{ isFollowing: boolean; newFollowerCount: number }> {
    await this.syncFromPostgres(true);
    const res = this.toggleFollow(followerId, targetUserId);
    if (hasPostgresUrl()) {
      const targetProfile = this.state.profiles.find(p => p.userId === targetUserId);
      const followerProfile = this.state.profiles.find(p => p.userId === followerId);
      await PostgresDirectoryStore.syncFollow(
        followerId,
        targetUserId,
        res.isFollowing,
        targetProfile?.followersCount ?? 0,
        followerProfile?.followingCount ?? 0
      );
    }
    return res;
  }

  public async toggleFavouriteAsync(userId: string, targetUserId: string): Promise<{ isFavourited: boolean }> {
    await this.syncFromPostgres(true);
    const res = this.toggleFavourite(userId, targetUserId);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.syncFavourite(userId, targetUserId, res.isFavourited);
    }
    return res;
  }

  public async createCollabRequestAsync(data: Parameters<Database['createCollabRequest']>[0]): Promise<CollaborationRequest> {
    await this.syncFromPostgres(true);
    const created = this.createCollabRequest(data);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.createCollabRequest(created);
    }
    return created;
  }

  public async updateCollabRequestStatusAsync(
    requestId: string,
    userId: string,
    status: CollabRequestStatus,
    responseMessage?: string
  ): Promise<CollaborationRequest> {
    if (!hasPostgresUrl()) {
      return this.updateCollabRequestStatus(requestId, userId, status, responseMessage);
    }

    await this.syncFromPostgres(true);
    const updated = await PostgresDirectoryStore.transitionCollabRequestStatus(
      requestId,
      userId,
      status,
      responseMessage
    );

    const idx = this.state.collabRequests.findIndex(r => r.id === requestId);
    if (idx >= 0) {
      this.state.collabRequests[idx] = updated;
    } else {
      this.state.collabRequests.unshift(updated);
    }

    if (status === 'ACCEPTED') {
      const recipient = this.getMusicianById(updated.recipientId);
      this.createNotification({
        userId: updated.senderId,
        title: 'Proposal Accepted! 🎶',
        message: `${recipient ? recipient.fullName : 'Collaborator'} accepted your project "${updated.projectTitle}".`,
        type: 'COLLAB_ACCEPTED',
        link: '/dashboard/collaborations'
      });
      const senderProf = this.state.profiles.find(p => p.userId === updated.senderId);
      const recipProf = this.state.profiles.find(p => p.userId === updated.recipientId);
      if (senderProf) senderProf.completedCollaborationsCount += 1;
      if (recipProf) recipProf.completedCollaborationsCount += 1;
    } else if (status === 'DECLINED') {
      const recipient = this.getMusicianById(updated.recipientId);
      this.createNotification({
        userId: updated.senderId,
        title: 'Collaboration Update',
        message: `${recipient ? recipient.fullName : 'Collaborator'} was unable to accept "${updated.projectTitle}".`,
        type: 'COLLAB_DECLINED',
        link: '/dashboard/collaborations'
      });
    }

    return updated;
  }

  public async addCollabStemAsync(
    requestId: string,
    userId: string,
    stem: Parameters<Database['addCollabStem']>[2]
  ): Promise<CollaborationRequest> {
    await this.syncFromPostgres(true);
    const updated = this.addCollabStem(requestId, userId, stem);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.updateCollabRoomFields(updated);
    }
    return updated;
  }

  public async updateCollabCommentAsync(
    requestId: string,
    commentId: string,
    userId: string,
    update: { resolved?: boolean; reply?: string }
  ): Promise<CollaborationRequest> {
    await this.syncFromPostgres(true);
    const updated = this.updateCollabComment(requestId, commentId, userId, update);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.updateCollabRoomFields(updated);
    }
    return updated;
  }

  public async addCollabCommentAsync(
    requestId: string,
    userId: string,
    comment: { timecodeSec: number; text: string }
  ): Promise<CollaborationRequest> {
    await this.syncFromPostgres(true);
    const updated = this.addCollabComment(requestId, userId, comment);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.updateCollabRoomFields(updated);
    }
    return updated;
  }

  public async addCollabChatMessageAsync(
    requestId: string,
    userId: string,
    text: string
  ): Promise<CollaborationRequest> {
    await this.syncFromPostgres(true);
    const updated = this.addCollabChatMessage(requestId, userId, text);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.updateCollabRoomFields(updated);
    }
    return updated;
  }

  public async signCollabSplitSheetAsync(
    requestId: string,
    userId: string
  ): Promise<CollaborationRequest> {
    await this.syncFromPostgres(true);
    const updated = this.signCollabSplitSheet(requestId, userId);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.updateCollabRoomFields(updated);
    }
    return updated;
  }

  public async deleteUserAsync(userId: string): Promise<boolean> {
    await this.syncFromPostgres(true);
    const deleted = this.deleteUser(userId);
    if (deleted && hasPostgresUrl()) {
      await PostgresDirectoryStore.deleteUser(userId);
    }
    return deleted;
  }

  public async toggleUserSuspensionAsync(userId: string): Promise<{ user: User; suspended: boolean }> {
    await this.syncFromPostgres(true);
    const res = this.toggleUserSuspension(userId);
    if (hasPostgresUrl()) {
      await PostgresDirectoryStore.setUserSuspended(userId, res.suspended);
    }
    return res;
  }

  public createNotification(data: {
    userId: string;
    title: string;
    message: string;
    type: Notification['type'];
    link?: string;
  }): Notification {
    const notif: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      userId: data.userId,
      title: data.title,
      message: data.message,
      type: data.type,
      link: data.link || '/dashboard/collaborations',
      read: false,
      createdAt: new Date().toISOString()
    };

    this.state.notifications.unshift(notif);
    this.saveData();
    return notif;
  }

  public getNotifications(userId: string): { notifications: Notification[]; unreadCount: number } {
    const userNotifs = this.state.notifications.filter(n => n.userId === userId);
    const unreadCount = userNotifs.filter(n => !n.read).length;
    return { notifications: userNotifs, unreadCount };
  }

  public markNotificationRead(id: string, userId: string): boolean {
    const notif = this.state.notifications.find(n => n.id === id && n.userId === userId);
    if (!notif) return false;
    notif.read = true;
    this.saveData();
    return true;
  }

  public markAllNotificationsRead(userId: string): number {
    let count = 0;
    this.state.notifications.forEach(n => {
      if (n.userId === userId && !n.read) {
        n.read = true;
        count++;
      }
    });
    this.saveData();
    return count;
  }

  public createReport(reporterId: string, targetId: string, reason: string): { id: string } {
    const report = {
      id: `report-${Date.now()}`,
      reporterId,
      targetId,
      reason,
      createdAt: new Date().toISOString()
    };
    this.state.reports.push(report);
    this.saveData();
    return { id: report.id };
  }

  public findUserById(id: string): User | null {
    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
    const user = this.state.users.find(u => u.id === id);
    if (!user) return null;
    if (!showDemo && user.isDemoAccount) return null;
    return user;
  }

  public findUserByEmail(email: string): User | null {
    const showDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();
    const user = this.state.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) return null;
    if (!showDemo && user.isDemoAccount) return null;
    return user;
  }

  public createUser(user: User, profileData?: Partial<MusicianProfile>): { user: User; profile: MusicianProfile } {
    // Normal registration always creates role: 'USER'. Role cannot be elevated via registration.
    const cleanUser: User = {
      ...user,
      role: 'USER',
      favoriteGenres: user.favoriteGenres || profileData?.favoriteGenres || ['Hindustani', 'Indie pop'],
      isDemoAccount: false,
      isVerified: false
    };

    this.state.users.push(cleanUser);
    const newProfile: MusicianProfile = {
      id: `profile-${cleanUser.id}`,
      userId: cleanUser.id,
      fullName: cleanUser.fullName,
      username: cleanUser.username,
      avatarUrl: cleanUser.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(cleanUser.fullName)}`,
      coverUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
      tagline: profileData?.tagline || 'Independent musician exploring new musical horizons.',
      bio: profileData?.bio || 'Passionate artist ready to create unforgettable music.',
      primaryProfession: profileData?.primaryProfession || 'Singer & Vocalist',
      professions: profileData?.professions || [profileData?.primaryProfession || 'Singer & Vocalist'],
      genres: profileData?.genres || ['Indie', 'Acoustic'],
      favoriteGenres: cleanUser.favoriteGenres,
      skills: profileData?.skills || ['Vocals', 'Songwriting'],
      experienceLevel: profileData?.experienceLevel || 'INTERMEDIATE',
      yearsOfExperience: profileData?.yearsOfExperience || 1,
      country: cleanUser.country,
      city: cleanUser.city,
      languages: profileData?.languages || ['English', 'Hindi'],
      availability: profileData?.availability || 'AVAILABLE',
      remoteAvailable: profileData?.remoteAvailable ?? true,
      isDemoAccount: false,
      isVerified: false,
      socialLinks: profileData?.socialLinks || {},
      portfolio: profileData?.portfolio || [],
      endorsements: [],
      achievements: ['Community Member - Profile Activated'],
      completedCollaborationsCount: 0,
      followersCount: 0,
      followingCount: 0,
      collaborationPreferences: profileData?.collaborationPreferences || {
        seekingProfessions: ['Music Producer', 'Guitarist'],
        preferredDAW: 'Any',
        workingStyle: 'Friendly and creative',
        compensationPreference: 'Open to co-writes & revenue splits'
      },
      updatedAt: new Date().toISOString()
    };

    this.state.profiles.push(newProfile);
    this.saveData();

    return { user: cleanUser, profile: newProfile };
  }

  public findProfileByUserId(userId: string): MusicianProfile | undefined {
    return this.state.profiles.find(p => p.userId === userId);
  }

  public updateProfile(userId: string, data: Partial<MusicianProfile>): MusicianProfile {
    const profile = this.state.profiles.find(p => p.userId === userId);
    if (!profile) throw new Error('Profile not found');

    if (data.fullName) profile.fullName = data.fullName.trim();
    if (data.primaryProfession) profile.primaryProfession = data.primaryProfession.trim();
    if (data.professions) profile.professions = data.professions;
    if (data.genres) profile.genres = data.genres;
    if (data.favoriteGenres) profile.favoriteGenres = data.favoriteGenres;
    if (data.skills) profile.skills = data.skills;
    if (data.bio !== undefined) profile.bio = data.bio.trim();
    if (data.tagline !== undefined) profile.tagline = data.tagline.trim();
    if (data.city) profile.city = data.city.trim();
    if (data.country) profile.country = data.country.trim();
    if (data.languages) profile.languages = data.languages;
    if (data.availability) profile.availability = data.availability;
    if (data.remoteAvailable !== undefined) profile.remoteAvailable = data.remoteAvailable;
    if (data.experienceLevel) profile.experienceLevel = data.experienceLevel;
    if (data.yearsOfExperience !== undefined) profile.yearsOfExperience = data.yearsOfExperience;
    if (data.socialLinks) profile.socialLinks = { ...profile.socialLinks, ...data.socialLinks };
    if (data.collaborationPreferences) profile.collaborationPreferences = { ...profile.collaborationPreferences, ...data.collaborationPreferences };
    if (data.musicalInfluences) profile.musicalInfluences = data.musicalInfluences;
    if (data.equipmentList) profile.equipmentList = data.equipmentList;
    if (data.audioHookUrl !== undefined) profile.audioHookUrl = data.audioHookUrl;
    if (data.audioHookDuration !== undefined) profile.audioHookDuration = data.audioHookDuration;
    if (data.publicStems) profile.publicStems = data.publicStems;
    if (data.portfolio) profile.portfolio = data.portfolio;
    if (data.lookingFor !== undefined) profile.lookingFor = data.lookingFor.trim();
    if (data.rootSa !== undefined) profile.rootSa = data.rootSa;
    if (data.vocalRange !== undefined) profile.vocalRange = data.vocalRange;
    if (data.soundDna !== undefined) profile.soundDna = data.soundDna;
    if (data.avatarUrl) profile.avatarUrl = data.avatarUrl;
    if (data.coverUrl) profile.coverUrl = data.coverUrl;

    profile.updatedAt = new Date().toISOString();

    const user = this.state.users.find(u => u.id === userId);
    if (user) {
      if (data.fullName) user.fullName = data.fullName.trim();
      if (data.favoriteGenres) user.favoriteGenres = data.favoriteGenres;
      if (data.avatarUrl) user.avatarUrl = data.avatarUrl;
    }

    this.saveData();
    return profile;
  }

  public addDemoAudioToProfile(userId: string, track: import('../../../shared/types').PortfolioItem): MusicianProfile {
    const profile = this.state.profiles.find(p => p.userId === userId);
    if (!profile) throw new Error('Profile not found');

    const existing = Array.isArray(profile.portfolio) ? profile.portfolio : [];
    const normalizedExisting = existing.map(item =>
      item.type === 'AUDIO' ? { ...item, featured: false } : item
    );

    profile.portfolio = [{ ...track, featured: true }, ...normalizedExisting];
    if (!profile.audioHookUrl) {
      profile.audioHookUrl = track.url;
    }
    profile.updatedAt = new Date().toISOString();

    this.saveData();
    return profile;
  }

  // --- Admin Methods ---

  public getAllUsers(): Array<{ user: User; profile?: MusicianProfile }> {
    return this.state.users.map(u => ({
      user: u,
      profile: this.state.profiles.find(p => p.userId === u.id)
    }));
  }

  public deleteUser(userId: string): boolean {
    const initialLen = this.state.users.length;
    this.state.users = this.state.users.filter(u => u.id !== userId);
    this.state.profiles = this.state.profiles.filter(p => p.userId !== userId);
    this.state.collabRequests = this.state.collabRequests.filter(c => c.senderId !== userId && c.recipientId !== userId);
    this.state.follows = this.state.follows.filter(f => f.followerId !== userId && f.followingId !== userId);
    this.state.favourites = this.state.favourites.filter(f => f.userId !== userId);
    this.saveData();
    return this.state.users.length < initialLen;
  }

  public toggleUserSuspension(userId: string): { user: User; suspended: boolean } {
    const user = this.state.users.find(u => u.id === userId);
    if (!user) throw new Error('User not found');
    (user as any).isSuspended = !(user as any).isSuspended;
    this.saveData();
    return { user, suspended: !!(user as any).isSuspended };
  }

  public getReportsList(): any[] {
    return this.state.reports.map(r => {
      const reporter = this.findUserById(r.reporterId);
      const target = this.findUserById(r.targetId);
      return {
        ...r,
        reporterName: reporter?.fullName || 'Anonymous',
        targetName: target?.fullName || 'Unknown'
      };
    });
  }

  public deleteReport(id: string): boolean {
    const initialLen = this.state.reports.length;
    this.state.reports = this.state.reports.filter(r => r.id !== id);
    this.saveData();
    return this.state.reports.length < initialLen;
  }

  public getPlatformCounts(): {
    totalArtists: number;
    totalCollabs: number;
    pendingCollabs: number;
    totalReports: number;
  } {
    return {
      totalArtists: this.state.users.length,
      totalCollabs: this.state.collabRequests.length,
      pendingCollabs: this.state.collabRequests.filter(c => c.status === 'PENDING').length,
      totalReports: this.state.reports.length
    };
  }

  // --- Phase 5: Relay Tracks & Collaborative Multi-Layer Sequencer ---

  public getRelayTracks(filter?: 'ALL' | 'IN_PROGRESS' | 'COMPLETED'): RelayTrack[] {
    const list = this.state.relayTracks || [];
    if (!filter || filter === 'ALL') return list;
    return list.filter(r => r.status === filter);
  }

  public getRelayTrackById(id: string): RelayTrack | null {
    const track = (this.state.relayTracks || []).find(r => r.id === id);
    return track || null;
  }

  public createRelayTrack(data: {
    creatorId: string;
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
  }): RelayTrack {
    const user = this.findUserById(data.creatorId);
    if (!user) throw new Error('Creator not found');

    const maxLayers = Math.max(2, Math.min(6, data.maxLayers || 4));
    const turnDurationHours = data.turnDurationHours || 48;
    const now = new Date();
    const deadline = new Date(now.getTime() + turnDurationHours * 3600 * 1000).toISOString();

    const starterLayer: RelayTrackLayer = {
      id: `layer-${Date.now()}-1`,
      layerIndex: 1,
      title: data.starterLayer.title.trim(),
      instrument: data.starterLayer.instrument.trim(),
      artistId: user.id,
      artistName: user.fullName,
      artistUsername: user.username,
      artistAvatar: user.avatarUrl,
      audioUrl: data.starterLayer.audioUrl,
      duration: data.starterLayer.duration || '00:15',
      createdAt: now.toISOString()
    };

    const newRelay: RelayTrack = {
      id: `relay-${Date.now()}`,
      title: data.title.trim(),
      genre: data.genre.trim(),
      bpm: data.bpm || 120,
      scaleOrRaga: data.scaleOrRaga ? data.scaleOrRaga.trim() : undefined,
      maxLayers,
      turnDurationHours,
      creatorId: user.id,
      creatorName: user.fullName,
      creatorAvatar: user.avatarUrl,
      currentTurnDeadline: deadline,
      status: 'IN_PROGRESS',
      layers: [starterLayer],
      playsCount: 0,
      likesCount: 0,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    };

    if (!this.state.relayTracks) this.state.relayTracks = [];
    this.state.relayTracks.unshift(newRelay);
    this.saveData();
    return newRelay;
  }

  public addRelayTrackLayer(
    relayId: string,
    artistId: string,
    layerData: {
      title: string;
      instrument: string;
      audioUrl: string;
      duration?: string;
    }
  ): RelayTrack {
    const track = this.getRelayTrackById(relayId);
    if (!track) throw new Error('Relay track not found');
    if (track.status === 'COMPLETED') throw new Error('This relay track is already completed and released');

    const user = this.findUserById(artistId);
    if (!user) throw new Error('Artist not found');

    const currentLayerIndex = track.layers.length + 1;
    const newLayer: RelayTrackLayer = {
      id: `layer-${Date.now()}-${currentLayerIndex}`,
      layerIndex: currentLayerIndex,
      title: layerData.title.trim(),
      instrument: layerData.instrument.trim(),
      artistId: user.id,
      artistName: user.fullName,
      artistUsername: user.username,
      artistAvatar: user.avatarUrl,
      audioUrl: layerData.audioUrl,
      duration: layerData.duration || '00:15',
      createdAt: new Date().toISOString()
    };

    track.layers.push(newLayer);
    track.updatedAt = new Date().toISOString();

    // Check if max layers reached -> automatically complete and release with full credits!
    if (track.layers.length >= track.maxLayers) {
      track.status = 'COMPLETED';
      track.releasedAt = new Date().toISOString();
      const uniqueArtists = Array.from(new Set(track.layers.map(l => l.artistName)));
      track.credits = uniqueArtists;
      track.currentTurnDeadline = undefined;
      track.currentTurnArtistId = undefined;
    } else {
      const deadline = new Date(Date.now() + track.turnDurationHours * 3600 * 1000).toISOString();
      track.currentTurnDeadline = deadline;
    }

    this.saveData();
    return track;
  }

  // --- Phase 5: Collective Radio Playlist ---

  public getRadioPlaylist(): RadioTrack[] {
    const playlist: RadioTrack[] = [];

    // Real member uploaded tracks with rights confirmed and completed relay tracks only.
    // Commercial or copyrighted recordings are strictly prohibited.

    // 1. Gather all audio portfolio tracks from real active profiles
    this.state.profiles.forEach(p => {
      (p.portfolio || []).forEach(item => {
        if (item.type === 'AUDIO' && item.title) {
          playlist.push({
            id: `radio-port-${item.id}`,
            title: item.title,
            artistName: p.fullName,
            artistUsername: p.username,
            artistAvatar: p.avatarUrl,
            genre: item.genre || p.genres?.[0] || 'Acoustic',
            coverUrl: p.coverUrl,
            audioUrl: item.url,
            audioKey: item.audioKey || 'acoustic_guitar_fingerstyle',
            duration: item.duration || '03:15',
            source: 'COMMUNITY'
          });
        }
      });
    });

    // 2. Gather completed relay tracks
    (this.state.relayTracks || []).forEach(relay => {
      if (relay.status === 'COMPLETED' && relay.layers.length > 0) {
        playlist.push({
          id: `radio-relay-${relay.id}`,
          title: `${relay.title} (Relay Collective)`,
          artistName: relay.credits ? relay.credits.join(', ') : relay.creatorName,
          artistUsername: relay.creatorName.toLowerCase().replace(/\s+/g, '_'),
          artistAvatar: relay.creatorAvatar,
          genre: relay.genre,
          audioUrl: relay.layers[0]?.audioUrl,
          audioKey: 'synth_electronic_groove',
          duration: '02:30',
          source: 'RELAY'
        });
      }
    });

    return playlist;
  }

  // --- Phase 6: Engagement, Levels & XP Engine ---

  public getUserLevel(userId: string): { xp: number; level: LevelInfo } {
    const user = this.findUserById(userId);
    const xp = user?.xp || 0;
    return {
      xp,
      level: calculateLevelFromXp(xp)
    };
  }

  public addXp(
    userId: string,
    amount: number,
    reason: string
  ): { newXp: number; level: LevelInfo; leveledUp: boolean } {
    const user = this.findUserById(userId);
    if (!user) throw new Error('User not found');

    const previousXp = user.xp || 0;
    const prevLevel = calculateLevelFromXp(previousXp);
    const newXp = Math.max(0, previousXp + amount);
    user.xp = newXp;

    const profile = this.getMusicianById(userId);
    if (profile) {
      profile.xp = newXp;
    }

    const nextLevel = calculateLevelFromXp(newXp);
    const leveledUp = nextLevel.levelNumber > prevLevel.levelNumber;

    if (leveledUp) {
      this.addCommunityActivity({
        userId: user.id,
        userName: user.fullName,
        userUsername: user.username,
        userAvatar: user.avatarUrl,
        actionType: 'LEVEL_UP',
        title: `Advanced to ${nextLevel.title} (${nextLevel.devanagari})`,
        description: `${user.fullName} earned ${amount} XP for ${reason} and achieved the rank of ${nextLevel.title}!`
      });
    }

    this.saveData();
    return {
      newXp,
      level: nextLevel,
      leveledUp
    };
  }

  // --- Phase 6: Feedback Swap ("Review two, get one") ---

  public getFeedbackQueue(currentUserId?: string): {
    items: FeedbackItem[];
    userReviewsGivenCount: number;
    feedbackSwapUnlocked: boolean;
  } {
    if (!this.state.feedbackItems) {
      this.state.feedbackItems = [];
    }

    let userReviewsGivenCount = 0;
    if (currentUserId) {
      this.state.feedbackItems.forEach(item => {
        (item.reviewsReceived || []).forEach(rev => {
          if (rev.reviewerId === currentUserId) {
            userReviewsGivenCount += 1;
          }
        });
      });
    }

    const feedbackSwapUnlocked = userReviewsGivenCount >= 2;

    // Prioritize items:
    // If the author has given >= 2 reviews, their item gets priority at the top of the queue
    const sorted = [...this.state.feedbackItems].sort((a, b) => {
      const aPrioritized = (a.reviewsGivenCount >= 2) ? 1 : 0;
      const bPrioritized = (b.reviewsGivenCount >= 2) ? 1 : 0;
      if (aPrioritized !== bPrioritized) return bPrioritized - aPrioritized;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return {
      items: sorted,
      userReviewsGivenCount,
      feedbackSwapUnlocked
    };
  }

  public submitFeedbackItem(
    userId: string,
    data: { title: string; genre: string; audioUrl: string; description?: string }
  ): FeedbackItem {
    const user = this.findUserById(userId);
    if (!user) throw new Error('User not found');

    if (!this.state.feedbackItems) this.state.feedbackItems = [];

    // Count how many reviews this user has contributed across all items
    let userGivenCount = 0;
    this.state.feedbackItems.forEach(item => {
      (item.reviewsReceived || []).forEach(rev => {
        if (rev.reviewerId === userId) userGivenCount += 1;
      });
    });

    const newItem: FeedbackItem = {
      id: `feedback-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: user.id,
      artistName: user.fullName,
      artistUsername: user.username,
      artistAvatar: user.avatarUrl,
      title: data.title.trim(),
      genre: data.genre || 'Acoustic',
      audioUrl: data.audioUrl,
      description: data.description?.trim(),
      reviewsGivenCount: userGivenCount,
      reviewsReceived: [],
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    this.state.feedbackItems.unshift(newItem);
    this.saveData();
    return newItem;
  }

  public submitPeerReview(
    feedbackItemId: string,
    reviewerId: string,
    reviewData: {
      ratings: { mix: number; melodyOrRaga: number; rhythm: number };
      comments: string;
    }
  ): FeedbackItem {
    const reviewer = this.findUserById(reviewerId);
    if (!reviewer) throw new Error('Reviewer not found');

    if (!this.state.feedbackItems) this.state.feedbackItems = [];
    const item = this.state.feedbackItems.find(i => i.id === feedbackItemId);
    if (!item) throw new Error('Feedback track not found');

    if (item.userId === reviewerId) {
      throw new Error('You cannot review your own track in the feedback swap pool');
    }

    const newReview: PeerReview = {
      id: `review-${Date.now()}`,
      reviewerId: reviewer.id,
      reviewerName: reviewer.fullName,
      reviewerUsername: reviewer.username,
      reviewerAvatar: reviewer.avatarUrl,
      ratings: reviewData.ratings,
      comments: reviewData.comments.trim(),
      createdAt: new Date().toISOString()
    };

    if (!item.reviewsReceived) item.reviewsReceived = [];
    item.reviewsReceived.push(newReview);

    // Award +35 XP to reviewer for constructive peer review
    this.addXp(reviewerId, 35, `Peer review on "${item.title}"`);

    // Record activity
    this.addCommunityActivity({
      userId: reviewer.id,
      userName: reviewer.fullName,
      userUsername: reviewer.username,
      userAvatar: reviewer.avatarUrl,
      actionType: 'FEEDBACK_GIVEN',
      title: `Shared peer feedback on "${item.title}"`,
      description: `${reviewer.fullName} reviewed ${item.artistName}'s track in Feedback Swap.`
    });

    this.saveData();
    return item;
  }

  // --- Phase 6: Live Activity Feed ---

  public getCommunityActivities(limit = 25): CommunityActivity[] {
    if (!this.state.activities) this.state.activities = [];
    return this.state.activities.slice(0, limit);
  }

  public addCommunityActivity(
    data: Omit<CommunityActivity, 'id' | 'createdAt'>
  ): CommunityActivity {
    if (!this.state.activities) this.state.activities = [];

    const activity: CommunityActivity = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...data,
      createdAt: new Date().toISOString()
    };

    this.state.activities.unshift(activity);
    // Keep last 60 activities
    if (this.state.activities.length > 60) {
      this.state.activities = this.state.activities.slice(0, 60);
    }

    this.saveData();
    return activity;
  }

  // --- Phase 6: Musicians "Near You" By City ---

  public getMusiciansNearCity(
    city: string,
    excludeUserId?: string,
    limit = 6
  ): MusicianProfile[] {
    if (!city || !city.trim()) return [];
    const normalizedTarget = city.trim().toLowerCase();

    const matches = this.state.profiles.filter(p => {
      if (excludeUserId && (p.userId === excludeUserId || p.id === excludeUserId)) {
        return false;
      }
      return p.city && p.city.trim().toLowerCase() === normalizedTarget;
    });

    // If exact city matches are fewer than limit, include others from same country
    if (matches.length < limit) {
      const matchIds = new Set(matches.map(m => m.id));
      const targetUser = excludeUserId ? this.getMusicianById(excludeUserId) : null;
      const targetCountry = targetUser?.country?.toLowerCase() || 'india';

      const countryMatches = this.state.profiles.filter(p => {
        if (excludeUserId && (p.userId === excludeUserId || p.id === excludeUserId)) return false;
        if (matchIds.has(p.id)) return false;
        return p.country && p.country.toLowerCase() === targetCountry;
      });

      return [...matches, ...countryMatches].slice(0, limit);
    }

    return matches.slice(0, limit);
  }

  // --- Phase 6: Spotlight & Track of the Week Managed from Admin ---

  public getSpotlightConfig(): {
    spotlightArtist: MusicianProfile | null;
    trackOfTheWeek: any;
    updatedAt: string;
  } {
    const config = this.state.spotlightConfig || { updatedAt: new Date().toISOString() };
    
    let spotlightArtist: MusicianProfile | null = null;
    if (config.spotlightArtistId) {
      spotlightArtist = this.getMusicianById(config.spotlightArtistId);
    }
    // Fallback spotlight to highest rated / verified real artist if none configured
    if (!spotlightArtist && this.state.profiles.length > 0) {
      spotlightArtist = this.state.profiles[0];
    }

    let trackOfTheWeek = config.trackOfTheWeek;
    // Fallback track of the week from real radio playlist if none configured
    if (!trackOfTheWeek) {
      const playlist = this.getRadioPlaylist();
      if (playlist.length > 0) {
        trackOfTheWeek = {
          title: playlist[0].title,
          artistName: playlist[0].artistName,
          artistUsername: playlist[0].artistUsername,
          genre: playlist[0].genre,
          audioUrl: playlist[0].audioUrl || '',
          coverUrl: playlist[0].coverUrl,
          description: 'Hand-picked standout production from the SWAR community.',
          weekLabel: 'Week of Nov 25'
        };
      }
    }

    return {
      spotlightArtist,
      trackOfTheWeek,
      updatedAt: config.updatedAt || new Date().toISOString()
    };
  }

  public updateSpotlightConfig(updates: Partial<SpotlightConfig>): SpotlightConfig {
    if (!this.state.spotlightConfig) {
      this.state.spotlightConfig = { updatedAt: new Date().toISOString() };
    }

    this.state.spotlightConfig = {
      ...this.state.spotlightConfig,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.saveData();
    return this.state.spotlightConfig;
  }

  // --- Opportunities Board ---

  public getOpportunities(filters?: { instrument?: string; genre?: string; status?: string }): Opportunity[] {
    if (!this.state.opportunities) this.state.opportunities = [];
    const now = new Date().toISOString();
    this.state.opportunities.forEach(op => {
      if (op.status === 'OPEN' && op.deadline && op.deadline < now) {
        op.status = 'ARCHIVED';
      }
    });

    let list = this.state.opportunities;
    if (filters?.status) {
      list = list.filter(o => o.status === filters.status);
    } else {
      list = list.filter(o => o.status !== 'ARCHIVED');
    }
    if (filters?.instrument && filters.instrument !== 'All') {
      list = list.filter(o => o.instruments.some(i => i.toLowerCase().includes(filters.instrument!.toLowerCase())));
    }
    if (filters?.genre && filters.genre !== 'All') {
      list = list.filter(o => o.genres.some(g => g.toLowerCase().includes(filters.genre!.toLowerCase())));
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  public createOpportunity(userId: string, data: { title: string; description: string; instruments: string[]; genres: string[]; deadline: string; budget?: string }): Opportunity {
    if (!this.state.opportunities) this.state.opportunities = [];
    const author = this.findUserById(userId);
    const profile = this.findProfileByUserId(userId);
    const newOp: Opportunity = {
      id: `op-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      authorId: userId,
      authorName: author?.fullName || 'Anonymous Musician',
      authorUsername: author?.username || 'musician',
      authorAvatar: profile?.avatarUrl || author?.avatarUrl,
      title: data.title.trim(),
      description: data.description.trim(),
      instruments: data.instruments || [],
      genres: data.genres || [],
      deadline: data.deadline,
      budget: data.budget?.trim(),
      status: 'OPEN',
      responsesCount: 0,
      createdAt: new Date().toISOString()
    };
    this.state.opportunities.unshift(newOp);
    this.saveData();
    return newOp;
  }

  public respondToOpportunity(opportunityId: string, respondentId: string, data: { message: string; role: string; sampleUrl?: string; proposedFee?: string }): OpportunityResponse {
    if (!this.state.opportunityResponses) this.state.opportunityResponses = [];
    const respondent = this.findUserById(respondentId);
    const profile = this.findProfileByUserId(respondentId);
    const op = this.state.opportunities?.find(o => o.id === opportunityId);
    if (!op) throw new Error('Opportunity not found');

    const response: OpportunityResponse = {
      id: `resp-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      opportunityId,
      respondentId,
      respondentName: respondent?.fullName || 'Musician',
      respondentUsername: respondent?.username || 'musician',
      respondentAvatar: profile?.avatarUrl || respondent?.avatarUrl,
      message: data.message.trim(),
      role: data.role.trim(),
      sampleUrl: data.sampleUrl?.trim(),
      proposedFee: data.proposedFee?.trim(),
      createdAt: new Date().toISOString()
    };
    this.state.opportunityResponses.push(response);
    op.responsesCount = (op.responsesCount || 0) + 1;
    this.saveData();
    return response;
  }

  public closeOpportunity(id: string, userId: string): Opportunity {
    const op = this.state.opportunities?.find(o => o.id === id);
    if (!op) throw new Error('Opportunity not found');
    const user = this.findUserById(userId);
    if (op.authorId !== userId && user?.role !== 'ADMIN' && user?.role !== 'OWNER') {
      throw new Error('Unauthorized to close this opportunity');
    }
    op.status = 'CLOSED';
    this.saveData();
    return op;
  }

  // --- Listening Parties ---

  public getListeningParties(): ListeningParty[] {
    if (!this.state.listeningParties) this.state.listeningParties = [];
    return [...this.state.listeningParties];
  }

  public createListeningParty(hostId: string, data: { title: string; trackTitle: string; trackAudioUrl: string; trackCoverUrl?: string; scheduledAt: string }): ListeningParty {
    if (!this.state.listeningParties) this.state.listeningParties = [];
    const host = this.findUserById(hostId);
    const profile = this.findProfileByUserId(hostId);
    const party: ListeningParty = {
      id: `party-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      hostId,
      hostName: host?.fullName || 'Host',
      hostAvatar: profile?.avatarUrl || host?.avatarUrl,
      title: data.title.trim(),
      trackTitle: data.trackTitle.trim(),
      trackAudioUrl: data.trackAudioUrl,
      trackCoverUrl: data.trackCoverUrl,
      scheduledAt: data.scheduledAt,
      status: 'UPCOMING',
      attendeesCount: 1,
      reactions: [
        { id: 'r1', emoji: '👏', count: 0 },
        { id: 'r2', emoji: '🔥', count: 0 },
        { id: 'r3', emoji: '❤️', count: 0 },
        { id: 'r4', emoji: '🎵', count: 0 },
        { id: 'r5', emoji: '✨', count: 0 },
        { id: 'r6', emoji: '🙏', count: 0 }
      ],
      chatMessages: []
    };
    this.state.listeningParties.unshift(party);
    this.saveData();
    return party;
  }

  public addListeningPartyReaction(partyId: string, emoji: string): ListeningParty {
    const party = this.state.listeningParties?.find(p => p.id === partyId);
    if (!party) throw new Error('Listening party not found');
    const rx = party.reactions.find(r => r.emoji === emoji);
    if (rx) {
      rx.count += 1;
    } else {
      party.reactions.push({ id: `rx-${Date.now()}`, emoji, count: 1 });
    }
    this.saveData();
    return party;
  }

  public addListeningPartyChat(partyId: string, data: { userId: string; username: string; text: string }): ListeningParty {
    const party = this.state.listeningParties?.find(p => p.id === partyId);
    if (!party) throw new Error('Listening party not found');
    party.chatMessages.push({
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      userId: data.userId,
      username: data.username,
      text: data.text.trim(),
      sentAt: new Date().toISOString()
    });
    if (party.chatMessages.length > 150) {
      party.chatMessages = party.chatMessages.slice(-150);
    }
    this.saveData();
    return party;
  }
}

// Global XP Level Calculation Algorithm
export function calculateLevelFromXp(xp = 0): LevelInfo {
  const clampedXp = Math.max(0, Math.floor(xp));
  if (clampedXp < 200) {
    return {
      tier: 'ROOKIE',
      title: 'Rookie',
      devanagari: 'आरंभिक',
      levelNumber: 1,
      minXp: 0,
      maxXp: 200,
      currentXp: clampedXp,
      xpInCurrentTier: clampedXp,
      xpNeededForNextTier: 200 - clampedXp,
      progressPercent: Math.min(100, Math.round((clampedXp / 200) * 100)),
      nextTierTitle: 'Apprentice'
    };
  } else if (clampedXp < 500) {
    return {
      tier: 'APPRENTICE',
      title: 'Apprentice',
      devanagari: 'शिष्य',
      levelNumber: 2,
      minXp: 200,
      maxXp: 500,
      currentXp: clampedXp,
      xpInCurrentTier: clampedXp - 200,
      xpNeededForNextTier: 500 - clampedXp,
      progressPercent: Math.min(100, Math.round(((clampedXp - 200) / 300) * 100)),
      nextTierTitle: 'Practitioner'
    };
  } else if (clampedXp < 1000) {
    return {
      tier: 'PRACTITIONER',
      title: 'Practitioner',
      devanagari: 'साधक',
      levelNumber: 3,
      minXp: 500,
      maxXp: 1000,
      currentXp: clampedXp,
      xpInCurrentTier: clampedXp - 500,
      xpNeededForNextTier: 1000 - clampedXp,
      progressPercent: Math.min(100, Math.round(((clampedXp - 500) / 500) * 100)),
      nextTierTitle: 'Performer'
    };
  } else if (clampedXp < 2000) {
    return {
      tier: 'PERFORMER',
      title: 'Performer',
      devanagari: 'कलाकार',
      levelNumber: 4,
      minXp: 1000,
      maxXp: 2000,
      currentXp: clampedXp,
      xpInCurrentTier: clampedXp - 1000,
      xpNeededForNextTier: 2000 - clampedXp,
      progressPercent: Math.min(100, Math.round(((clampedXp - 1000) / 1000) * 100)),
      nextTierTitle: 'Virtuoso'
    };
  } else if (clampedXp < 4000) {
    return {
      tier: 'VIRTUOSO',
      title: 'Virtuoso',
      devanagari: 'उस्ताद',
      levelNumber: 5,
      minXp: 2000,
      maxXp: 4000,
      currentXp: clampedXp,
      xpInCurrentTier: clampedXp - 2000,
      xpNeededForNextTier: 4000 - clampedXp,
      progressPercent: Math.min(100, Math.round(((clampedXp - 2000) / 2000) * 100)),
      nextTierTitle: 'Maestro'
    };
  } else {
    return {
      tier: 'MAESTRO',
      title: 'Maestro',
      devanagari: 'पंडित',
      levelNumber: 6,
      minXp: 4000,
      maxXp: 10000,
      currentXp: clampedXp,
      xpInCurrentTier: clampedXp - 4000,
      xpNeededForNextTier: 0,
      progressPercent: 100
    };
  }
}

export const db = new Database();
