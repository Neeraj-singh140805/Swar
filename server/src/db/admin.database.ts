import fs from 'fs';
import path from 'path';
import { db } from './database';

const ADMIN_DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'swar-data', 'swar-admin-data.json')
  : path.resolve(__dirname, '../../swar-admin-data.json');
const STAGE_DATA_FILE = process.env.VERCEL
  ? path.join('/tmp', 'swar-data', 'swar-stage-data.json')
  : path.resolve(__dirname, '../../swar-stage-data.json');

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  adminName: string;
  action: string;
  targetType: 'CHALLENGE' | 'CONTEST' | 'USER' | 'REPORT' | 'ENTRY' | 'SETTINGS' | 'BADGE' | 'ANNOUNCEMENT' | 'SEASON' | 'POINTS';
  targetId?: string;
  details?: string;
  ip: string;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: 'ALL' | 'GENRE' | 'CITY' | 'CHALLENGE_PARTICIPANTS';
  audienceFilter?: string;
  channel: 'IN_APP' | 'BANNER' | 'BOTH';
  status: 'SENT' | 'SCHEDULED';
  scheduledAt?: string;
  sentAt: string;
  readCount: number;
  createdBy: string;
}

export interface AdminBadge {
  id: string;
  name: string;
  description: string;
  iconName: string;
  category: 'COLLABORATION' | 'CHALLENGE' | 'STREAK' | 'COMMUNITY' | 'VERIFIED';
  points: number;
  tier: 'bronze' | 'silver' | 'gold' | 'diamond';
  criteria?: string;
  createdAt: string;
}

export interface AdminSeason {
  id: string;
  name: string;
  year: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  totalParticipants?: number;
  totalPointsAwarded?: number;
}

export interface PlatformSettings {
  platformName: string;
  tagline: string;
  rulesText: string;
  defaultChallengeDurationDays: number;
  maxAudioFileSizeMb: number;
  maxStemFileSizeMb: number;
  votingRules: {
    oneVotePerAccount: boolean;
    minAccountAgeDays: number;
    maxVotesPerHour: number;
  };
  maintenanceMode: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface EntryModerationRecord {
  status: 'PENDING' | 'APPROVED' | 'FLAGGED' | 'DISQUALIFIED';
  reason?: string;
  moderatedBy?: string;
  moderatedAt?: string;
  anomalyScore?: number;
}

interface AdminDataState {
  auditLogs: AuditLogEntry[];
  announcements: Announcement[];
  badges: AdminBadge[];
  seasons: AdminSeason[];
  settings: PlatformSettings;
  userNotes: Record<string, { id: string; author: string; text: string; createdAt: string }[]>;
  entryModeration: Record<string, EntryModerationRecord>;
  userPointsOverrides: Record<string, { points: number; history: { delta: number; reason: string; adminName: string; timestamp: string }[] }>;
}

function getDefaultState(): AdminDataState {
  const now = new Date().toISOString();
  return {
    auditLogs: [
      {
        id: `audit-${Date.now()}-boot`,
        timestamp: now,
        adminName: 'SYSTEM',
        action: 'SYSTEM_BOOT',
        targetType: 'SETTINGS',
        details: 'SWAR Platform Security & Control Terminal initialized',
        ip: '127.0.0.1'
      }
    ],
    announcements: [
      {
        id: 'ann-1',
        title: 'Spring Classical Sprint Season Launched',
        body: 'Submit your 24-bit acoustic stems to the Weekly Prompt Sprints on The Stage and earn season points.',
        audience: 'ALL',
        channel: 'BOTH',
        status: 'SENT',
        sentAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        readCount: 142,
        createdBy: 'Platform Owner'
      }
    ],
    badges: [
      {
        id: 'badge-stage-winner',
        name: 'Stage Champion',
        description: 'Awarded for placing 1st in an official SWAR weekly challenge',
        iconName: 'Trophy',
        category: 'CHALLENGE',
        points: 500,
        tier: 'gold',
        criteria: 'Rank 1 in official sprint',
        createdAt: now
      },
      {
        id: 'badge-tihai-master',
        name: 'Tihai Precision',
        description: 'Crafted intricate rhythmic calculations across composite bars',
        iconName: 'Sparkles',
        category: 'CHALLENGE',
        points: 300,
        tier: 'silver',
        criteria: 'Special rhythm sprint',
        createdAt: now
      },
      {
        id: 'badge-raag-scholar',
        name: 'Raag Scholar',
        description: 'Preserved authentic raga grammar and microtonal shruti gamakas',
        iconName: 'Award',
        category: 'CHALLENGE',
        points: 350,
        tier: 'gold',
        criteria: 'Classical jury choice',
        createdAt: now
      },
      {
        id: 'badge-collab-pioneer',
        name: 'Top Collaborator',
        description: 'Successfully completed 5+ peer collaborations with 5-star feedback',
        iconName: 'Users',
        category: 'COLLABORATION',
        points: 400,
        tier: 'diamond',
        criteria: '5+ collaborations',
        createdAt: now
      },
      {
        id: 'badge-verified-artist',
        name: 'Verified Maestro',
        description: 'Official verified musician identity authenticated by platform curation',
        iconName: 'ShieldCheck',
        category: 'VERIFIED',
        points: 250,
        tier: 'diamond',
        criteria: 'Identity and discography verified',
        createdAt: now
      }
    ],
    seasons: [
      {
        id: 'season-2026-spring',
        name: 'Season 1: Foundation',
        year: 2026,
        startDate: '2026-01-01T00:00:00.000Z',
        endDate: '2026-06-30T23:59:59.000Z',
        isActive: true,
        totalParticipants: 48,
        totalPointsAwarded: 18450
      },
      {
        id: 'season-2026-monsoon',
        name: 'Season 2: Raga & Rain',
        year: 2026,
        startDate: '2026-07-01T00:00:00.000Z',
        endDate: '2026-12-31T23:59:59.000Z',
        isActive: false,
        totalParticipants: 0,
        totalPointsAwarded: 0
      }
    ],
    settings: {
      platformName: 'SWAR',
      tagline: 'AI-Powered Indian Music Networking & Collaboration Platform',
      rulesText: 'All uploaded stems must be original or licensed. Collaborative works are subject to mutual approval.',
      defaultChallengeDurationDays: 7,
      maxAudioFileSizeMb: 50,
      maxStemFileSizeMb: 250,
      votingRules: {
        oneVotePerAccount: true,
        minAccountAgeDays: 0,
        maxVotesPerHour: 60
      },
      maintenanceMode: false,
      updatedAt: now,
      updatedBy: 'Platform Owner'
    },
    userNotes: {},
    entryModeration: {},
    userPointsOverrides: {}
  };
}

class AdminDatabase {
  private state: AdminDataState;

  constructor() {
    this.state = this.loadData();
  }

  private loadData(): AdminDataState {
    try {
      if (fs.existsSync(ADMIN_DATA_FILE)) {
        const raw = fs.readFileSync(ADMIN_DATA_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          auditLogs: parsed.auditLogs || [],
          announcements: parsed.announcements || [],
          badges: parsed.badges || [],
          seasons: parsed.seasons || [],
          settings: parsed.settings || getDefaultState().settings,
          userNotes: parsed.userNotes || {},
          entryModeration: parsed.entryModeration || {},
          userPointsOverrides: parsed.userPointsOverrides || {}
        };
      }
    } catch (err) {
      console.warn('[AdminDB] Could not read swar-admin-data.json, initializing defaults:', err);
    }
    const def = getDefaultState();
    this.saveData(def);
    return def;
  }

  private saveData(data?: AdminDataState) {
    try {
      const dir = path.dirname(ADMIN_DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(ADMIN_DATA_FILE, JSON.stringify(data || this.state, null, 2), 'utf-8');
    } catch (err) {
      console.error('[AdminDB] Failed to save swar-admin-data.json:', err);
    }
  }

  // --- Audit Log ---

  public logAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp'>): AuditLogEntry {
    const fullEntry: AuditLogEntry = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      timestamp: new Date().toISOString(),
      ...entry
    };
    this.state.auditLogs.unshift(fullEntry);
    // Keep max 1000 entries
    if (this.state.auditLogs.length > 1000) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 1000);
    }
    this.saveData();
    console.log(`[ADMIN-AUDIT] [${fullEntry.action}] by ${fullEntry.adminName} on ${fullEntry.targetType} ${fullEntry.targetId || ''}`);
    return fullEntry;
  }

  public getAuditLogs(filters?: {
    action?: string;
    targetType?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }): { logs: AuditLogEntry[]; total: number } {
    let list = [...this.state.auditLogs];

    if (filters?.action && filters.action !== 'ALL') {
      list = list.filter(l => l.action === filters.action);
    }
    if (filters?.targetType && filters.targetType !== 'ALL') {
      list = list.filter(l => l.targetType === filters.targetType);
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase();
      list = list.filter(l =>
        l.adminName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        (l.details && l.details.toLowerCase().includes(q)) ||
        (l.targetId && l.targetId.toLowerCase().includes(q))
      );
    }

    const total = list.length;
    const offset = filters?.offset || 0;
    const limit = filters?.limit || 50;
    return {
      logs: list.slice(offset, offset + limit),
      total
    };
  }

  // --- Announcements ---

  public getAnnouncements(): Announcement[] {
    return [...this.state.announcements];
  }

  public createAnnouncement(data: Omit<Announcement, 'id' | 'sentAt' | 'readCount'>): Announcement {
    const newAnn: Announcement = {
      id: `ann-${Date.now()}`,
      ...data,
      sentAt: new Date().toISOString(),
      readCount: 0
    };
    this.state.announcements.unshift(newAnn);
    this.saveData();
    return newAnn;
  }

  // --- Badges ---

  public getBadges(): AdminBadge[] {
    return [...this.state.badges];
  }

  public createBadge(data: Omit<AdminBadge, 'id' | 'createdAt'>): AdminBadge {
    const newBadge: AdminBadge = {
      id: `badge-${Date.now()}`,
      ...data,
      createdAt: new Date().toISOString()
    };
    this.state.badges.push(newBadge);
    this.saveData();
    return newBadge;
  }

  public updateBadge(id: string, data: Partial<AdminBadge>): AdminBadge {
    const badge = this.state.badges.find(b => b.id === id);
    if (!badge) throw new Error('Badge not found');
    Object.assign(badge, data, { id });
    this.saveData();
    return badge;
  }

  public awardBadgeToUser(userId: string, badgeId: string, adminName: string): { success: boolean; user: any } {
    const badge = this.state.badges.find(b => b.id === badgeId);
    if (!badge) throw new Error('Badge not found');
    const user = db.findUserById(userId);
    if (!user) throw new Error('User not found');
    const profile = db.findProfileByUserId(userId);
    if (profile) {
      if (!profile.achievements) profile.achievements = [];
      const awardText = `${badge.name} (${badge.tier.toUpperCase()}) — ${badge.description}`;
      if (!profile.achievements.includes(awardText)) {
        profile.achievements.push(awardText);
        db.updateProfile(userId, { achievements: profile.achievements });
      }
    }
    // Also adjust points
    this.adjustUserPoints(userId, badge.points, `Awarded Badge: ${badge.name}`, adminName);
    return { success: true, user };
  }

  public revokeBadgeFromUser(userId: string, badgeId: string, adminName: string): { success: boolean } {
    const badge = this.state.badges.find(b => b.id === badgeId);
    if (!badge) throw new Error('Badge not found');
    const profile = db.findProfileByUserId(userId);
    if (profile && profile.achievements) {
      profile.achievements = profile.achievements.filter(a => !a.startsWith(badge.name));
      db.updateProfile(userId, { achievements: profile.achievements });
    }
    this.adjustUserPoints(userId, -badge.points, `Revoked Badge: ${badge.name}`, adminName);
    return { success: true };
  }

  // --- Seasons & Points ---

  public getSeasons(): AdminSeason[] {
    return [...this.state.seasons];
  }

  public createSeason(data: Omit<AdminSeason, 'id'>): AdminSeason {
    const newSeason: AdminSeason = {
      id: `season-${data.year}-${data.name.toLowerCase().replace(/\s+/g, '-')}`,
      ...data,
      totalParticipants: 0,
      totalPointsAwarded: 0
    };
    if (newSeason.isActive) {
      this.state.seasons.forEach(s => s.isActive = false);
    }
    this.state.seasons.unshift(newSeason);
    this.saveData();
    return newSeason;
  }

  public activateSeason(seasonId: string): AdminSeason {
    const season = this.state.seasons.find(s => s.id === seasonId);
    if (!season) throw new Error('Season not found');
    this.state.seasons.forEach(s => s.isActive = (s.id === seasonId));
    this.saveData();
    return season;
  }

  public adjustUserPoints(userId: string, delta: number, reason: string, adminName: string): number {
    if (!this.state.userPointsOverrides[userId]) {
      this.state.userPointsOverrides[userId] = { points: 0, history: [] };
    }
    const record = this.state.userPointsOverrides[userId];
    record.points += delta;
    record.history.unshift({
      delta,
      reason,
      adminName,
      timestamp: new Date().toISOString()
    });
    this.saveData();
    return record.points;
  }

  public getUserPoints(userId: string): { points: number; history: any[] } {
    return this.state.userPointsOverrides[userId] || { points: 0, history: [] };
  }

  // --- Settings ---

  public getSettings(): PlatformSettings {
    return { ...this.state.settings };
  }

  public updateSettings(settings: Partial<PlatformSettings>, adminName: string): PlatformSettings {
    this.state.settings = {
      ...this.state.settings,
      ...settings,
      updatedAt: new Date().toISOString(),
      updatedBy: adminName
    };
    this.saveData();
    return this.state.settings;
  }

  // --- User Notes ---

  public getUserNotes(userId: string): { id: string; author: string; text: string; createdAt: string }[] {
    return this.state.userNotes[userId] || [];
  }

  public addUserNote(userId: string, text: string, author: string): { id: string; author: string; text: string; createdAt: string } {
    if (!this.state.userNotes[userId]) {
      this.state.userNotes[userId] = [];
    }
    const note = {
      id: `note-${Date.now()}`,
      author,
      text: text.trim(),
      createdAt: new Date().toISOString()
    };
    this.state.userNotes[userId].unshift(note);
    this.saveData();
    return note;
  }

  // --- Entries & Voting Moderation ---

  public loadStageState(): { challenges: any[]; contests: any[]; entries: Record<string, any[]>; votes: Record<string, string[]> } {
    try {
      if (fs.existsSync(STAGE_DATA_FILE)) {
        return JSON.parse(fs.readFileSync(STAGE_DATA_FILE, 'utf-8'));
      }
    } catch (err) {}
    return { challenges: [], contests: [], entries: {}, votes: {} };
  }

  public saveStageState(data: any) {
    try {
      const dir = path.dirname(STAGE_DATA_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(STAGE_DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err) {
      console.error('[AdminDB] Failed to save stage state:', err);
    }
  }

  public getAllEntries(): Array<any & { challengeTitle: string; moderation: EntryModerationRecord }> {
    const stage = this.loadStageState();
    const result: any[] = [];

    for (const challengeId in stage.entries) {
      const challenge = stage.challenges.find(c => c.id === challengeId);
      const entries = stage.entries[challengeId] || [];
      for (const e of entries) {
        const mod = this.state.entryModeration[e.id] || { status: 'APPROVED' };
        // Compute simple anomaly score based on vote rate vs age
        const votes = stage.votes[e.id] || [];
        const entryAgeHours = Math.max(0.5, (Date.now() - new Date(e.createdAt || Date.now()).getTime()) / (1000 * 60 * 60));
        const voteRate = votes.length / entryAgeHours;
        const anomalyScore = voteRate > 15 ? 85 : voteRate > 8 ? 45 : 5;

        result.push({
          ...e,
          challengeId,
          challengeTitle: challenge?.title || 'Weekly Sprint',
          votesCount: e.votesCount || votes.length,
          moderation: {
            ...mod,
            anomalyScore: mod.anomalyScore ?? anomalyScore
          }
        });
      }
    }
    return result;
  }

  public moderateEntry(entryId: string, status: 'PENDING' | 'APPROVED' | 'FLAGGED' | 'DISQUALIFIED', reason: string, adminName: string): EntryModerationRecord {
    const record: EntryModerationRecord = {
      status,
      reason,
      moderatedBy: adminName,
      moderatedAt: new Date().toISOString()
    };
    this.state.entryModeration[entryId] = record;
    this.saveData();

    // If disqualified, we also mark the entry status in stage data
    const stage = this.loadStageState();
    for (const cId in stage.entries) {
      const entry = stage.entries[cId].find((e: any) => e.id === entryId);
      if (entry) {
        entry.moderationStatus = status;
        entry.disqualified = (status === 'DISQUALIFIED');
        break;
      }
    }
    this.saveStageState(stage);

    return record;
  }

  // --- CSV Export Helpers ---

  public exportCsv(type: 'users' | 'challenges' | 'entries' | 'reports' | 'audit'): string {
    switch (type) {
      case 'users': {
        const users = db.getAllUsers();
        const headers = ['ID', 'Full Name', 'Username', 'Email', 'Role', 'Country', 'City', 'Primary Profession', 'Suspended', 'Verified', 'Created At'];
        const rows = users.map(u => [
          u.user.id,
          `"${(u.user.fullName || '').replace(/"/g, '""')}"`,
          u.user.username,
          u.user.email,
          u.user.role,
          u.user.country || '',
          u.user.city || '',
          `"${(u.profile?.primaryProfession || '').replace(/"/g, '""')}"`,
          u.user.isSuspended ? 'YES' : 'NO',
          u.profile?.isVerified ? 'YES' : 'NO',
          u.user.createdAt || ''
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      }

      case 'challenges': {
        const stage = this.loadStageState();
        const headers = ['ID', 'Title', 'Genre', 'Instrument', 'Status', 'Start Date', 'End Date', 'Entries Count', 'Votes Count'];
        const rows = stage.challenges.map(c => [
          c.id,
          `"${(c.title || '').replace(/"/g, '""')}"`,
          `"${(c.genre || '').replace(/"/g, '""')}"`,
          `"${(c.instrument || '').replace(/"/g, '""')}"`,
          c.status,
          c.startAt || c.startDate || '',
          c.endAt || c.endDate || '',
          c.entriesCount || 0,
          c.votesCount || 0
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      }

      case 'entries': {
        const entries = this.getAllEntries();
        const headers = ['ID', 'Challenge Title', 'Entry Title', 'Artist Name', 'Artist Username', 'Votes Count', 'Status', 'Submitted At'];
        const rows = entries.map(e => [
          e.id,
          `"${(e.challengeTitle || '').replace(/"/g, '""')}"`,
          `"${(e.title || '').replace(/"/g, '""')}"`,
          `"${(e.artistName || '').replace(/"/g, '""')}"`,
          e.artistUsername,
          e.votesCount || 0,
          e.moderation?.status || 'APPROVED',
          e.createdAt || ''
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      }

      case 'reports': {
        const reports = db.getReportsList();
        const headers = ['ID', 'Reporter Name', 'Target Name', 'Reason', 'Created At'];
        const rows = reports.map(r => [
          r.id,
          `"${(r.reporterName || '').replace(/"/g, '""')}"`,
          `"${(r.targetName || '').replace(/"/g, '""')}"`,
          `"${(r.reason || '').replace(/"/g, '""')}"`,
          r.createdAt || ''
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      }

      case 'audit': {
        const headers = ['Timestamp', 'Admin Name', 'Action', 'Target Type', 'Target ID', 'Details', 'IP'];
        const rows = this.state.auditLogs.map(l => [
          l.timestamp,
          l.adminName,
          l.action,
          l.targetType,
          l.targetId || '',
          `"${(l.details || '').replace(/"/g, '""')}"`,
          l.ip
        ]);
        return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
      }

      default:
        return '';
    }
  }
}

export const adminDb = new AdminDatabase();
