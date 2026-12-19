import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { makeSlug, PostgresDirectoryStore } from './postgresDirectory';
import {
  AvailabilityStatus,
  CollaborationRequest,
  ExperienceLevel,
  MusicianProfile,
  Notification,
  User,
  UserRole
} from '../../../shared/types';

const VALID_ROLES = new Set<UserRole>(['USER', 'ADMIN', 'OWNER']);
const VALID_AVAILABILITY = new Set<AvailabilityStatus>([
  'AVAILABLE',
  'OPEN_TO_COLLAB',
  'WEEKENDS_ONLY',
  'CURRENTLY_BUSY',
  'BUSY'
]);
const VALID_EXPERIENCE = new Set<ExperienceLevel>([
  'BEGINNER',
  'INTERMEDIATE',
  'ADVANCED',
  'PROFESSIONAL',
  'MASTER'
]);
const VALID_PORTFOLIO_TYPES = new Set(['AUDIO', 'VIDEO', 'LYRICS', 'PRODUCTION']);
const VALID_COLLAB_STATUS = new Set(['PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED']);

export class MigrationValidationError extends Error {
  public readonly errors: string[];

  constructor(errors: string[]) {
    super(`Migration pre-flight validation failed with ${errors.length} error(s):\n- ${errors.join('\n- ')}`);
    this.name = 'MigrationValidationError';
    this.errors = errors;
  }
}

export interface MigrationPlan {
  userProfiles: Array<{ user: User; profile: MusicianProfile; passwordHash: string }>;
  follows: Array<{ followerId: string; followingId: string; createdAt?: string }>;
  favourites: Array<{ userId: string; musicianId: string; createdAt?: string }>;
  collabRequests: CollaborationRequest[];
  notifications: Notification[];
  skippedDemoUsers: number;
  skippedOrphanedFollows: number;
  skippedOrphanedFavourites: number;
  skippedOrphanedNotifications: number;
  normalizedSlugs: Array<{ table: 'Genre' | 'Profession'; slug: string; variants: string[] }>;
}

export interface MigrationValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  plan: MigrationPlan;
}

export interface MigrationSummary {
  users: number;
  profiles: number;
  follows: number;
  favourites: number;
  collabRequests: number;
  collabRequestsSkippedExisting: number;
  notifications: number;
  skippedDemoUsers: number;
  skippedOrphanedFollows: number;
  skippedOrphanedFavourites: number;
  skippedOrphanedNotifications: number;
  normalizedSlugs: Array<{ table: 'Genre' | 'Profession'; slug: string; variants: string[] }>;
}

/**
 * Validates the full JSON dataset in memory before any PostgreSQL write executes.
 * Catches enum mismatches, duplicate IDs/emails/usernames, broken collaboration refs,
 * invalid dates, and tracks normalized slug merges and orphaned secondary records.
 */
export function validateMigrationPayload(raw: any): MigrationValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!raw || typeof raw !== 'object') {
    return {
      valid: false,
      errors: ['Source JSON root must be a valid object.'],
      warnings,
      plan: {
        userProfiles: [],
        follows: [],
        favourites: [],
        collabRequests: [],
        notifications: [],
        skippedDemoUsers: 0,
        skippedOrphanedFollows: 0,
        skippedOrphanedFavourites: 0,
        skippedOrphanedNotifications: 0,
        normalizedSlugs: []
      }
    };
  }

  const allUsers: any[] = Array.isArray(raw.users) ? raw.users : [];
  const allProfiles: any[] = Array.isArray(raw.profiles) ? raw.profiles : [];
  const rawFollows: any[] = Array.isArray(raw.follows) ? raw.follows : [];
  const rawFavourites: any[] = Array.isArray(raw.favourites) ? raw.favourites : [];
  const rawCollabs: any[] = Array.isArray(raw.collabRequests) ? raw.collabRequests : [];
  const rawNotifications: any[] = Array.isArray(raw.notifications) ? raw.notifications : [];

  const demoUserIds = new Set<string>(
    allUsers.filter((u) => u?.isDemoAccount === true && u?.id).map((u) => String(u.id))
  );
  const users = allUsers.filter((u) => u && u.isDemoAccount !== true);
  const profiles = allProfiles.filter((p) => p && p.isDemoAccount !== true);

  const seenUserIds = new Set<string>();
  const seenEmails = new Map<string, string>();
  const seenUsernames = new Map<string, string>();
  const seenProfileIds = new Set<string>();
  const seenProfileUserIds = new Set<string>();
  const seenPortfolioIds = new Set<string>();

  const genreVariantsBySlug = new Map<string, Set<string>>();
  const profVariantsBySlug = new Map<string, Set<string>>();

  const profilesByUserId = new Map<string, any>();
  for (const p of profiles) {
    if (!p.id) errors.push('Musician profile is missing required id.');
    else if (seenProfileIds.has(p.id)) errors.push(`Duplicate profile id detected: ${p.id}`);
    else seenProfileIds.add(p.id);

    if (!p.userId) errors.push(`Profile ${p.id || '(unknown)'} is missing userId.`);
    else if (seenProfileUserIds.has(p.userId)) errors.push(`Duplicate profile for userId: ${p.userId}`);
    else {
      seenProfileUserIds.add(p.userId);
      profilesByUserId.set(p.userId, p);
    }
  }

  const userProfiles: Array<{ user: User; profile: MusicianProfile; passwordHash: string }> = [];
  const migratedUserIds = new Set<string>();

  for (const u of users) {
    if (!u.id) {
      errors.push(`User ${u.email || u.username || '(unknown)'} is missing required id.`);
      continue;
    }
    if (seenUserIds.has(u.id)) {
      errors.push(`Duplicate user id detected: ${u.id}`);
      continue;
    }
    seenUserIds.add(u.id);

    const emailKey = String(u.email || '').trim().toLowerCase();
    if (!emailKey) {
      errors.push(`User ${u.id} is missing email.`);
    } else if (seenEmails.has(emailKey)) {
      errors.push(`Duplicate email detected: "${emailKey}" (users ${seenEmails.get(emailKey)} and ${u.id})`);
    } else {
      seenEmails.set(emailKey, u.id);
    }

    const usernameKey = String(u.username || '').trim().toLowerCase();
    if (!usernameKey) {
      errors.push(`User ${u.id} is missing username.`);
    } else if (seenUsernames.has(usernameKey)) {
      errors.push(`Duplicate username detected: "${usernameKey}" (users ${seenUsernames.get(usernameKey)} and ${u.id})`);
    } else {
      seenUsernames.set(usernameKey, u.id);
    }

    if (u.role && !VALID_ROLES.has(u.role)) {
      errors.push(`Invalid User.role "${u.role}" on user ${u.id}.`);
    }

    if (u.createdAt && isNaN(Date.parse(u.createdAt))) {
      errors.push(`Invalid createdAt timestamp on user ${u.id}: ${u.createdAt}`);
    }

    const profile = profilesByUserId.get(u.id);
    if (!profile) {
      errors.push(`User ${u.id} (${u.username || emailKey}) does not have a matching non-demo MusicianProfile.`);
      continue;
    }

    const avail = profile.availability || 'OPEN_TO_COLLAB';
    if (!VALID_AVAILABILITY.has(avail)) {
      errors.push(`Invalid AvailabilityStatus "${avail}" on profile ${profile.id} (user ${u.id}).`);
    }

    const exp = profile.experienceLevel || 'INTERMEDIATE';
    if (!VALID_EXPERIENCE.has(exp)) {
      errors.push(`Invalid ExperienceLevel "${exp}" on profile ${profile.id} (user ${u.id}).`);
    }

    const profNames = Array.isArray(profile.professions) && profile.professions.length > 0
      ? profile.professions
      : [profile.primaryProfession].filter(Boolean);
    for (const rawProf of profNames) {
      const clean = String(rawProf || '').trim();
      if (!clean) continue;
      const s = makeSlug(clean);
      if (!profVariantsBySlug.has(s)) profVariantsBySlug.set(s, new Set());
      profVariantsBySlug.get(s)!.add(clean);
    }

    for (const rawGenre of Array.isArray(profile.genres) ? profile.genres : []) {
      const clean = String(rawGenre || '').trim();
      if (!clean) continue;
      const s = makeSlug(clean);
      if (!genreVariantsBySlug.has(s)) genreVariantsBySlug.set(s, new Set());
      genreVariantsBySlug.get(s)!.add(clean);
    }

    for (const item of Array.isArray(profile.portfolio) ? profile.portfolio : []) {
      if (!item.id) {
        errors.push(`PortfolioItem missing id on profile ${profile.id}.`);
      } else if (seenPortfolioIds.has(item.id)) {
        errors.push(`Duplicate PortfolioItem id detected: ${item.id}`);
      } else {
        seenPortfolioIds.add(item.id);
      }

      if (!VALID_PORTFOLIO_TYPES.has(item.type)) {
        errors.push(`Invalid PortfolioType "${item.type}" on item ${item.id || '(unknown)'}.`);
      }
    }

    migratedUserIds.add(u.id);
    userProfiles.push({
      user: {
        ...u,
        email: String(u.email || '').trim(),
        username: String(u.username || '').trim(),
        role: u.role || 'USER',
        country: u.country || 'India',
        city: u.city || 'Mumbai'
      },
      profile: {
        ...profile,
        availability: avail,
        experienceLevel: exp
      },
      passwordHash: typeof u.passwordHash === 'string' ? u.passwordHash : ''
    });
  }

  for (const p of profiles) {
    if (!migratedUserIds.has(p.userId)) {
      errors.push(`Orphaned non-demo profile ${p.id} references missing userId ${p.userId}.`);
    }
  }

  const normalizedSlugs: Array<{ table: 'Genre' | 'Profession'; slug: string; variants: string[] }> = [];
  for (const [slug, set] of profVariantsBySlug.entries()) {
    if (set.size > 1) {
      const variants = Array.from(set);
      normalizedSlugs.push({ table: 'Profession', slug, variants });
      warnings.push(`Normalized Profession variants [${variants.join(', ')}] onto slug "${slug}".`);
    }
  }
  for (const [slug, set] of genreVariantsBySlug.entries()) {
    if (set.size > 1) {
      const variants = Array.from(set);
      normalizedSlugs.push({ table: 'Genre', slug, variants });
      warnings.push(`Normalized Genre variants [${variants.join(', ')}] onto slug "${slug}".`);
    }
  }

  const follows: Array<{ followerId: string; followingId: string; createdAt?: string }> = [];
  const seenFollowPairs = new Set<string>();
  let skippedOrphanedFollows = 0;
  for (const f of rawFollows) {
    if (!f?.followerId || !f?.followingId) {
      errors.push('Follow record is missing followerId or followingId.');
      continue;
    }
    if (f.followerId === f.followingId) {
      errors.push(`Invalid self-follow record for user ${f.followerId}.`);
      continue;
    }
    if (!migratedUserIds.has(f.followerId) || !migratedUserIds.has(f.followingId)) {
      skippedOrphanedFollows++;
      continue;
    }
    const key = `${f.followerId}:${f.followingId}`;
    if (!seenFollowPairs.has(key)) {
      seenFollowPairs.add(key);
      follows.push(f);
    }
  }
  if (skippedOrphanedFollows > 0) {
    warnings.push(`Skipped ${skippedOrphanedFollows} follow record(s) referencing non-existent or demo user IDs.`);
  }

  const favourites: Array<{ userId: string; musicianId: string; createdAt?: string }> = [];
  const seenFavPairs = new Set<string>();
  let skippedOrphanedFavourites = 0;
  for (const fav of rawFavourites) {
    if (!fav?.userId || !fav?.musicianId) {
      errors.push('Favourite record is missing userId or musicianId.');
      continue;
    }
    if (!migratedUserIds.has(fav.userId) || !migratedUserIds.has(fav.musicianId)) {
      skippedOrphanedFavourites++;
      continue;
    }
    const key = `${fav.userId}:${fav.musicianId}`;
    if (!seenFavPairs.has(key)) {
      seenFavPairs.add(key);
      favourites.push(fav);
    }
  }
  if (skippedOrphanedFavourites > 0) {
    warnings.push(`Skipped ${skippedOrphanedFavourites} favourite record(s) referencing non-existent or demo user IDs.`);
  }

  const collabRequests: CollaborationRequest[] = [];
  const seenCollabIds = new Set<string>();
  for (const cr of rawCollabs) {
    if (!cr?.id) {
      errors.push('CollaborationRequest is missing required id.');
      continue;
    }
    if (seenCollabIds.has(cr.id)) {
      errors.push(`Duplicate CollaborationRequest id detected: ${cr.id}`);
      continue;
    }
    seenCollabIds.add(cr.id);

    if (demoUserIds.has(cr.senderId) || demoUserIds.has(cr.recipientId)) {
      continue;
    }
    if (!migratedUserIds.has(cr.senderId) || !migratedUserIds.has(cr.recipientId)) {
      errors.push(`CollaborationRequest ${cr.id} references missing user(s): sender=${cr.senderId}, recipient=${cr.recipientId}.`);
      continue;
    }
    if (cr.senderId === cr.recipientId) {
      errors.push(`CollaborationRequest ${cr.id} has identical senderId and recipientId (${cr.senderId}).`);
      continue;
    }
    if (!VALID_COLLAB_STATUS.has(cr.status || 'PENDING')) {
      errors.push(`Invalid CollabRequestStatus "${cr.status}" on request ${cr.id}.`);
    }
    if (cr.createdAt && isNaN(Date.parse(cr.createdAt))) {
      errors.push(`Invalid createdAt timestamp on CollaborationRequest ${cr.id}: ${cr.createdAt}`);
    }
    collabRequests.push(cr);
  }

  const notifications: Notification[] = [];
  const seenNotifIds = new Set<string>();
  let skippedOrphanedNotifications = 0;
  for (const n of rawNotifications) {
    if (!n?.id) {
      errors.push('Notification record is missing required id.');
      continue;
    }
    if (seenNotifIds.has(n.id)) {
      errors.push(`Duplicate Notification id detected: ${n.id}`);
      continue;
    }
    seenNotifIds.add(n.id);

    if (!n.userId || !migratedUserIds.has(n.userId)) {
      skippedOrphanedNotifications++;
      continue;
    }
    if (n.createdAt && isNaN(Date.parse(n.createdAt))) {
      errors.push(`Invalid createdAt timestamp on Notification ${n.id}: ${n.createdAt}`);
    }
    notifications.push(n);
  }
  if (skippedOrphanedNotifications > 0) {
    warnings.push(`Skipped ${skippedOrphanedNotifications} notification(s) referencing non-existent or demo user IDs.`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    plan: {
      userProfiles,
      follows,
      favourites,
      collabRequests,
      notifications,
      skippedDemoUsers: demoUserIds.size,
      skippedOrphanedFollows,
      skippedOrphanedFavourites,
      skippedOrphanedNotifications,
      normalizedSlugs
    }
  };
}

export type TransactionRunner = <T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) => Promise<T>;

const defaultTxRunner: TransactionRunner = (fn) =>
  prisma.$transaction(fn, { timeout: 60000, maxWait: 10000 });

/**
 * Validates and applies the full JSON migration inside a single atomic transaction
 * so any failure rolls back cleanly without partial imports.
 */
export async function executeJsonMigration(
  rawPayload: unknown,
  txRunner: TransactionRunner = defaultTxRunner,
  upsertUserAndProfileFn: typeof PostgresDirectoryStore.upsertUserAndProfile = PostgresDirectoryStore.upsertUserAndProfile,
  createCollabRequestFn: typeof PostgresDirectoryStore.createCollabRequest = PostgresDirectoryStore.createCollabRequest
): Promise<MigrationSummary> {
  const validation = validateMigrationPayload(rawPayload);
  if (!validation.valid) {
    throw new MigrationValidationError(validation.errors);
  }

  const { plan } = validation;

  return txRunner(async (tx) => {
    for (const { user, profile, passwordHash } of plan.userProfiles) {
      await upsertUserAndProfileFn(user, profile, passwordHash, tx);
    }

    for (const f of plan.follows) {
      await tx.follow.upsert({
        where: { followerId_followingId: { followerId: f.followerId, followingId: f.followingId } },
        update: {},
        create: {
          followerId: f.followerId,
          followingId: f.followingId,
          ...(f.createdAt ? { createdAt: new Date(f.createdAt) } : {})
        }
      });
    }

    for (const fav of plan.favourites) {
      await tx.favouritedMusician.upsert({
        where: { userId_musicianId: { userId: fav.userId, musicianId: fav.musicianId } },
        update: {},
        create: {
          userId: fav.userId,
          musicianId: fav.musicianId,
          ...(fav.createdAt ? { createdAt: new Date(fav.createdAt) } : {})
        }
      });
    }

    let collabCreated = 0;
    let collabSkippedExisting = 0;
    for (const req of plan.collabRequests) {
      const exists = await tx.collaborationRequest.findUnique({ where: { id: req.id } });
      if (exists) {
        collabSkippedExisting++;
      } else {
        await createCollabRequestFn(req, tx);
        collabCreated++;
      }
    }

    let notifCount = 0;
    for (const notif of plan.notifications) {
      await tx.notification.upsert({
        where: { id: notif.id },
        update: {},
        create: {
          id: notif.id,
          userId: notif.userId,
          title: notif.title,
          message: notif.message,
          type: notif.type,
          read: Boolean(notif.read),
          link: notif.link ?? null,
          createdAt: notif.createdAt ? new Date(notif.createdAt) : new Date()
        }
      });
      notifCount++;
    }

    return {
      users: plan.userProfiles.length,
      profiles: plan.userProfiles.length,
      follows: plan.follows.length,
      favourites: plan.favourites.length,
      collabRequests: collabCreated,
      collabRequestsSkippedExisting: collabSkippedExisting,
      notifications: notifCount,
      skippedDemoUsers: plan.skippedDemoUsers,
      skippedOrphanedFollows: plan.skippedOrphanedFollows,
      skippedOrphanedFavourites: plan.skippedOrphanedFavourites,
      skippedOrphanedNotifications: plan.skippedOrphanedNotifications,
      normalizedSlugs: plan.normalizedSlugs
    };
  });
}
