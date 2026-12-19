import { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import {
  CollaborationRequest,
  CollabRequestStatus,
  CompensationType,
  MusicianProfile,
  PortfolioItem,
  User,
  UserRole
} from '../../../shared/types';
import { EnvironmentConfig } from '../config/env';

export function hasPostgresUrl(): boolean {
  const url = (process.env.DATABASE_URL || '').trim();
  return url.startsWith('postgres://') || url.startsWith('postgresql://');
}

export function makeSlug(value: string): string {
  return (
    value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || value.toLowerCase().trim()
  );
}

/**
 * Deduplicates catalog labels by a canonical key (e.g. slug or lowercase name)
 * while preserving the first human-readable capitalization.
 */
export function dedupeCatalogEntries(
  values: string[] | undefined,
  canonicalKeyFn: (value: string) => string
): Array<{ name: string; key: string }> {
  const seen = new Map<string, string>();
  for (const raw of values || []) {
    const clean = typeof raw === 'string' ? raw.trim() : '';
    if (!clean) continue;
    const key = canonicalKeyFn(clean);
    if (!key || seen.has(key)) continue;
    seen.set(key, clean);
  }
  return Array.from(seen.entries()).map(([key, name]) => ({ key, name }));
}

async function resolveCatalogIdSafe(
  findExisting: () => Promise<{ id: string } | null>,
  createOrUpsert: () => Promise<{ id: string }>
): Promise<string> {
  const existing = await findExisting();
  if (existing) {
    return existing.id;
  }
  try {
    const created = await createOrUpsert();
    return created.id;
  } catch (err: any) {
    // Handle concurrent inserts racing on unique name/slug without failing the transaction
    if (err?.code === 'P2002') {
      const raced = await findExisting();
      if (raced) {
        return raced.id;
      }
    }
    throw err;
  }
}

function mapPrismaUser(row: any): User {
  const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const isConfiguredAdmin = Boolean(envAdminEmail && row.email?.toLowerCase() === envAdminEmail);

  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    username: row.username,
    role: (isConfiguredAdmin ? 'ADMIN' : row.role) as UserRole,
    country: row.country || 'India',
    city: row.city || 'Mumbai',
    avatarUrl: row.avatarUrl || undefined,
    isDemoAccount: Boolean(row.isDemoAccount),
    isVerified: Boolean(row.isVerified),
    isSuspended: Boolean(row.isSuspended),
    favoriteGenres: Array.isArray(row.favoriteGenres) ? row.favoriteGenres : [],
    xp: typeof row.xp === 'number' ? row.xp : 0,
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString()
  };
}

function mapPrismaPortfolioItem(item: any): PortfolioItem {
  return {
    id: item.id,
    title: item.title,
    type: item.type,
    url: item.url,
    duration: item.duration || undefined,
    genre: item.genre || undefined,
    description: item.description || undefined,
    audioKey: item.audioKey || undefined,
    lyricsText: item.lyricsText || undefined,
    meterNotes: item.meterNotes || undefined,
    productionBpm: typeof item.productionBpm === 'number' ? item.productionBpm : undefined,
    productionKey: item.productionKey || undefined,
    stemsIncluded: typeof item.stemsIncluded === 'boolean' ? item.stemsIncluded : undefined,
    playsCount: typeof item.playsCount === 'number' ? item.playsCount : 0,
    featured: Boolean(item.featured)
  };
}

function mapPrismaProfile(row: any): MusicianProfile {
  const user = row.user;
  const professions = (row.professions || [])
    .map((p: any) => p.profession?.name)
    .filter(Boolean);
  const genres = (row.genres || [])
    .map((g: any) => g.genre?.name)
    .filter(Boolean);
  const skills = (row.skills || [])
    .map((s: any) => s.skill?.name)
    .filter(Boolean);
  const languages = (row.languages || [])
    .map((l: any) => l.language?.name)
    .filter(Boolean);

  return {
    id: row.id,
    userId: row.userId,
    fullName: user?.fullName || '',
    username: user?.username || '',
    avatarUrl:
      user?.avatarUrl ||
      `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(user?.fullName || 'Artist')}`,
    coverUrl:
      row.coverUrl ||
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
    tagline: row.tagline || '',
    bio: row.bio || '',
    primaryProfession: row.primaryProfession,
    professions: professions.length > 0 ? professions : [row.primaryProfession],
    genres,
    favoriteGenres: Array.isArray(user?.favoriteGenres) ? user.favoriteGenres : [],
    skills,
    experienceLevel: row.experienceLevel,
    yearsOfExperience: row.yearsOfExperience,
    country: user?.country || 'India',
    city: user?.city || 'Mumbai',
    languages,
    availability: row.availability,
    remoteAvailable: Boolean(row.remoteAvailable),
    isDemoAccount: Boolean(row.isDemoAccount || user?.isDemoAccount),
    isVerified: Boolean(row.isVerified || user?.isVerified),
    socialLinks: {
      spotify: row.socialSpotify || undefined,
      youtube: row.socialYoutube || undefined,
      instagram: row.socialInstagram || undefined,
      soundcloud: row.socialSoundcloud || undefined
    },
    portfolio: (row.portfolioItems || []).map(mapPrismaPortfolioItem),
    endorsements: Array.isArray(row.endorsements) ? row.endorsements : [],
    achievements: Array.isArray(row.achievements) ? row.achievements : [],
    badges: Array.isArray(row.badges) ? row.badges : undefined,
    musicalInfluences: Array.isArray(row.musicalInfluences) ? row.musicalInfluences : [],
    equipmentList: Array.isArray(row.equipmentList) ? row.equipmentList : [],
    audioHookUrl: row.audioHookUrl || undefined,
    audioHookDuration: typeof row.audioHookDuration === 'number' ? row.audioHookDuration : undefined,
    publicStems: Array.isArray(row.publicStems) ? row.publicStems : undefined,
    lookingFor: row.lookingFor || undefined,
    compensationPreference: row.compensationPreference || undefined,
    completedCollaborationsCount: row.completedCollaborationsCount ?? 0,
    followersCount: row.followersCount ?? 0,
    followingCount: row.followingCount ?? 0,
    xp: row.xp ?? 0,
    rootSa: row.rootSa || undefined,
    vocalRange: row.vocalRange || undefined,
    soundDna: (row.soundDna as any) || undefined,
    collaborationPreferences: {
      seekingProfessions: Array.isArray(row.seekingProfessions) ? row.seekingProfessions : [],
      preferredDAW: row.preferredDAW || undefined,
      workingStyle: row.workingStyle || 'Friendly and creative',
      compensationPreference: row.compensationPreference || undefined
    },
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString()
  };
}

function mapPrismaCollabRequest(row: any): CollaborationRequest {
  const senderUser = row.sender;
  const senderProfile = senderUser?.profile;
  const recipientUser = row.recipient;
  const recipientProfile = recipientUser?.profile;

  return {
    id: row.id,
    senderId: row.senderId,
    sender: {
      id: row.senderId,
      fullName: senderUser?.fullName || 'Artist',
      username: senderUser?.username || '',
      avatarUrl: senderUser?.avatarUrl || '',
      profession: senderProfile?.primaryProfession || 'Musician'
    },
    recipientId: row.recipientId,
    recipient: {
      id: row.recipientId,
      fullName: recipientUser?.fullName || 'Artist',
      username: recipientUser?.username || '',
      avatarUrl: recipientUser?.avatarUrl || '',
      profession: recipientProfile?.primaryProfession || 'Musician'
    },
    projectTitle: row.projectTitle,
    projectConcept: row.projectConcept,
    targetGenre: row.targetGenre,
    roleRequested: row.roleRequested,
    collaborationType: row.collaborationType as CollaborationRequest['collaborationType'],
    compensationType: (row.compensationType || 'ROYALTY_SPLIT') as CompensationType,
    budget: row.budget || undefined,
    deadline: row.deadline || undefined,
    expectedContribution: row.expectedContribution || undefined,
    referenceLink: row.referenceLink || undefined,
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    timeline: row.timeline || undefined,
    status: row.status as CollabRequestStatus,
    responseMessage: row.responseMessage || undefined,
    stems: Array.isArray(row.stems) ? row.stems : [],
    timecodeComments: Array.isArray(row.timecodeComments) ? row.timecodeComments : [],
    chatMessages: Array.isArray(row.chatMessages) ? row.chatMessages : [],
    splitSheet: (row.splitSheet as any) || {
      masterSplit: { senderPercent: 50, recipientPercent: 50 },
      publishingSplit: { senderPercent: 50, recipientPercent: 50 },
      terms:
        'SWAR Mutual Production & Master Split Agreement: Both artists retain an undivided 50% ownership in the Master Sound Recording and 50% ownership in Musical Composition & Publishing. Commercial distribution across DSPs requires mutual consent.',
      isFullySigned: false
    },
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString()
  };
}

export async function syncProfileJoinTables(
  tx: Prisma.TransactionClient,
  profileId: string,
  profile: MusicianProfile
): Promise<void> {
  const profEntries = dedupeCatalogEntries(
    profile.professions && profile.professions.length > 0
      ? profile.professions
      : [profile.primaryProfession],
    makeSlug
  );
  await tx.profileProfession.deleteMany({ where: { profileId } });
  for (const { name, key: slug } of profEntries) {
    const profId = await resolveCatalogIdSafe(
      () => tx.profession.findFirst({ where: { OR: [{ slug }, { name: { equals: name, mode: 'insensitive' } }] }, select: { id: true } }),
      () => tx.profession.upsert({ where: { slug }, update: {}, create: { name, slug }, select: { id: true } })
    );
    await tx.profileProfession.create({ data: { profileId, professionId: profId } });
  }

  const genreEntries = dedupeCatalogEntries(profile.genres, makeSlug);
  await tx.profileGenre.deleteMany({ where: { profileId } });
  for (const { name, key: slug } of genreEntries) {
    const genreId = await resolveCatalogIdSafe(
      () => tx.genre.findFirst({ where: { OR: [{ slug }, { name: { equals: name, mode: 'insensitive' } }] }, select: { id: true } }),
      () => tx.genre.upsert({ where: { slug }, update: {}, create: { name, slug }, select: { id: true } })
    );
    await tx.profileGenre.create({ data: { profileId, genreId } });
  }

  const skillEntries = dedupeCatalogEntries(profile.skills, (v) => v.toLowerCase());
  await tx.profileSkill.deleteMany({ where: { profileId } });
  for (const { name } of skillEntries) {
    const skillId = await resolveCatalogIdSafe(
      () => tx.skill.findFirst({ where: { name: { equals: name, mode: 'insensitive' } }, select: { id: true } }),
      () => tx.skill.upsert({ where: { name }, update: {}, create: { name }, select: { id: true } })
    );
    await tx.profileSkill.create({ data: { profileId, skillId } });
  }

  const langEntries = dedupeCatalogEntries(profile.languages, (v) => v.toLowerCase());
  await tx.profileLanguage.deleteMany({ where: { profileId } });
  for (const { name } of langEntries) {
    const languageId = await resolveCatalogIdSafe(
      () => tx.language.findFirst({ where: { name: { equals: name, mode: 'insensitive' } }, select: { id: true } }),
      () => tx.language.upsert({ where: { name }, update: {}, create: { name }, select: { id: true } })
    );
    await tx.profileLanguage.create({ data: { profileId, languageId } });
  }

  if (Array.isArray(profile.portfolio)) {
    await tx.portfolioItem.deleteMany({ where: { profileId } });
    for (const item of profile.portfolio) {
      await tx.portfolioItem.create({
        data: {
          id: item.id,
          profileId,
          title: item.title,
          type: item.type,
          url: item.url,
          duration: item.duration ?? null,
          genre: item.genre ?? null,
          description: item.description ?? null,
          audioKey: item.audioKey ?? null,
          lyricsText: item.lyricsText ?? null,
          meterNotes: item.meterNotes ?? null,
          productionBpm: item.productionBpm ?? null,
          productionKey: item.productionKey ?? null,
          stemsIncluded: item.stemsIncluded ?? null,
          playsCount: item.playsCount ?? 0,
          featured: Boolean(item.featured)
        }
      });
    }
  }
}

export interface DirectorySnapshot {
  users: User[];
  profiles: MusicianProfile[];
  follows: { followerId: string; followingId: string; createdAt: string }[];
  favourites: { userId: string; musicianId: string; createdAt: string }[];
  collabRequests: CollaborationRequest[];
}

export class PostgresDirectoryStore {
  public static async loadSnapshot(): Promise<DirectorySnapshot> {
    const allowDemo = !EnvironmentConfig.isProduction() && EnvironmentConfig.isDemoAllowed();

    const [userRows, profileRows, followRows, favRows, collabRows] = await Promise.all([
      prisma.user.findMany({
        where: allowDemo ? undefined : { isDemoAccount: false },
        orderBy: { createdAt: 'asc' }
      }),
      prisma.musicianProfile.findMany({
        where: allowDemo ? undefined : { isDemoAccount: false },
        include: {
          user: true,
          professions: { include: { profession: true } },
          genres: { include: { genre: true } },
          skills: { include: { skill: true } },
          languages: { include: { language: true } },
          portfolioItems: { orderBy: { createdAt: 'asc' } }
        },
        orderBy: { createdAt: 'asc' }
      }),
      prisma.follow.findMany(),
      prisma.favouritedMusician.findMany(),
      prisma.collaborationRequest.findMany({
        include: {
          sender: { include: { profile: true } },
          recipient: { include: { profile: true } }
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    return {
      users: userRows.map(mapPrismaUser),
      profiles: profileRows.map(mapPrismaProfile),
      follows: followRows.map((f) => ({
        followerId: f.followerId,
        followingId: f.followingId,
        createdAt: f.createdAt.toISOString()
      })),
      favourites: favRows.map((fav) => ({
        userId: fav.userId,
        musicianId: fav.musicianId,
        createdAt: fav.createdAt.toISOString()
      })),
      collabRequests: collabRows.map(mapPrismaCollabRequest)
    };
  }

  public static async upsertUserAndProfile(
    user: User,
    profile: MusicianProfile,
    passwordHash = '',
    txClient?: Prisma.TransactionClient
  ): Promise<void> {
    const run = async (tx: Prisma.TransactionClient) => {
      await tx.user.upsert({
        where: { id: user.id },
        update: {
          email: user.email,
          fullName: user.fullName,
          username: user.username,
          role: user.role,
          country: user.country,
          city: user.city,
          avatarUrl: user.avatarUrl ?? null,
          isDemoAccount: Boolean(user.isDemoAccount),
          isVerified: Boolean(user.isVerified),
          isSuspended: Boolean(user.isSuspended),
          favoriteGenres: user.favoriteGenres || [],
          xp: user.xp ?? 0,
          ...(passwordHash ? { passwordHash } : {})
        },
        create: {
          id: user.id,
          email: user.email,
          passwordHash,
          fullName: user.fullName,
          username: user.username,
          role: user.role,
          country: user.country,
          city: user.city,
          avatarUrl: user.avatarUrl ?? null,
          isDemoAccount: Boolean(user.isDemoAccount),
          isVerified: Boolean(user.isVerified),
          isSuspended: Boolean(user.isSuspended),
          favoriteGenres: user.favoriteGenres || [],
          xp: user.xp ?? 0,
          createdAt: user.createdAt ? new Date(user.createdAt) : new Date()
        }
      });

      await tx.musicianProfile.upsert({
        where: { userId: user.id },
        update: {
          tagline: profile.tagline ?? null,
          bio: profile.bio,
          primaryProfession: profile.primaryProfession,
          experienceLevel: profile.experienceLevel,
          yearsOfExperience: profile.yearsOfExperience,
          availability: profile.availability,
          remoteAvailable: Boolean(profile.remoteAvailable),
          isDemoAccount: Boolean(profile.isDemoAccount),
          isVerified: Boolean(profile.isVerified),
          coverUrl: profile.coverUrl ?? null,
          socialSpotify: profile.socialLinks?.spotify ?? null,
          socialYoutube: profile.socialLinks?.youtube ?? null,
          socialInstagram: profile.socialLinks?.instagram ?? null,
          socialSoundcloud: profile.socialLinks?.soundcloud ?? null,
          seekingProfessions: profile.collaborationPreferences?.seekingProfessions || [],
          preferredDAW: profile.collaborationPreferences?.preferredDAW ?? null,
          workingStyle: profile.collaborationPreferences?.workingStyle ?? null,
          lookingFor: profile.lookingFor ?? null,
          compensationPreference:
            profile.compensationPreference ??
            profile.collaborationPreferences?.compensationPreference ??
            null,
          completedCollaborationsCount: profile.completedCollaborationsCount ?? 0,
          followersCount: profile.followersCount ?? 0,
          followingCount: profile.followingCount ?? 0,
          xp: profile.xp ?? 0,
          rootSa: profile.rootSa ?? null,
          vocalRange: profile.vocalRange ?? null,
          audioHookUrl: profile.audioHookUrl ?? null,
          audioHookDuration: profile.audioHookDuration ?? null,
          musicalInfluences: profile.musicalInfluences || [],
          equipmentList: profile.equipmentList || [],
          achievements: profile.achievements || [],
          soundDna: (profile.soundDna as any) ?? Prisma.JsonNull,
          endorsements: (profile.endorsements as any) ?? [],
          badges: (profile.badges as any) ?? Prisma.JsonNull,
          publicStems: (profile.publicStems as any) ?? Prisma.JsonNull
        },
        create: {
          id: profile.id,
          userId: user.id,
          tagline: profile.tagline ?? null,
          bio: profile.bio,
          primaryProfession: profile.primaryProfession,
          experienceLevel: profile.experienceLevel,
          yearsOfExperience: profile.yearsOfExperience,
          availability: profile.availability,
          remoteAvailable: Boolean(profile.remoteAvailable),
          isDemoAccount: Boolean(profile.isDemoAccount),
          isVerified: Boolean(profile.isVerified),
          coverUrl: profile.coverUrl ?? null,
          socialSpotify: profile.socialLinks?.spotify ?? null,
          socialYoutube: profile.socialLinks?.youtube ?? null,
          socialInstagram: profile.socialLinks?.instagram ?? null,
          socialSoundcloud: profile.socialLinks?.soundcloud ?? null,
          seekingProfessions: profile.collaborationPreferences?.seekingProfessions || [],
          preferredDAW: profile.collaborationPreferences?.preferredDAW ?? null,
          workingStyle: profile.collaborationPreferences?.workingStyle ?? null,
          lookingFor: profile.lookingFor ?? null,
          compensationPreference:
            profile.compensationPreference ??
            profile.collaborationPreferences?.compensationPreference ??
            null,
          completedCollaborationsCount: profile.completedCollaborationsCount ?? 0,
          followersCount: profile.followersCount ?? 0,
          followingCount: profile.followingCount ?? 0,
          xp: profile.xp ?? 0,
          rootSa: profile.rootSa ?? null,
          vocalRange: profile.vocalRange ?? null,
          audioHookUrl: profile.audioHookUrl ?? null,
          audioHookDuration: profile.audioHookDuration ?? null,
          musicalInfluences: profile.musicalInfluences || [],
          equipmentList: profile.equipmentList || [],
          achievements: profile.achievements || [],
          soundDna: (profile.soundDna as any) ?? Prisma.JsonNull,
          endorsements: (profile.endorsements as any) ?? [],
          badges: (profile.badges as any) ?? Prisma.JsonNull,
          publicStems: (profile.publicStems as any) ?? Prisma.JsonNull
        }
      });

      const savedProfile = await tx.musicianProfile.findUniqueOrThrow({
        where: { userId: user.id },
        select: { id: true }
      });

      await syncProfileJoinTables(tx, savedProfile.id, profile);
    };

    if (txClient) {
      await run(txClient);
    } else {
      await prisma.$transaction(run);
    }
  }

  public static async deleteUser(userId: string): Promise<void> {
    await prisma.user.deleteMany({ where: { id: userId } });
  }

  public static async setUserSuspended(userId: string, isSuspended: boolean): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: { isSuspended }
    });
  }

  public static async syncFollow(
    followerId: string,
    targetUserId: string,
    isFollowing: boolean,
    targetFollowersCount: number,
    followerFollowingCount: number
  ): Promise<void> {
    await prisma.$transaction(async (tx) => {
      if (isFollowing) {
        await tx.follow.upsert({
          where: {
            followerId_followingId: { followerId, followingId: targetUserId }
          },
          update: {},
          create: { followerId, followingId: targetUserId }
        });
      } else {
        await tx.follow.deleteMany({
          where: { followerId, followingId: targetUserId }
        });
      }

      await tx.musicianProfile.updateMany({
        where: { userId: targetUserId },
        data: { followersCount: targetFollowersCount }
      });

      await tx.musicianProfile.updateMany({
        where: { userId: followerId },
        data: { followingCount: followerFollowingCount }
      });
    });
  }

  public static async syncFavourite(
    userId: string,
    targetUserId: string,
    isFavourited: boolean
  ): Promise<void> {
    if (isFavourited) {
      await prisma.favouritedMusician.upsert({
        where: {
          userId_musicianId: { userId, musicianId: targetUserId }
        },
        update: {},
        create: { userId, musicianId: targetUserId }
      });
    } else {
      await prisma.favouritedMusician.deleteMany({
        where: { userId, musicianId: targetUserId }
      });
    }
  }

  public static async createCollabRequest(
    req: CollaborationRequest,
    txClient?: Prisma.TransactionClient
  ): Promise<void> {
    const client = txClient || prisma;
    await client.collaborationRequest.create({
      data: {
        id: req.id,
        senderId: req.senderId,
        recipientId: req.recipientId,
        projectTitle: req.projectTitle,
        projectConcept: req.projectConcept,
        targetGenre: req.targetGenre,
        roleRequested: req.roleRequested,
        collaborationType: req.collaborationType,
        compensationType: req.compensationType,
        budget: req.budget ?? null,
        deadline: req.deadline ?? null,
        expectedContribution: req.expectedContribution ?? null,
        referenceLink: req.referenceLink ?? null,
        timeline: req.timeline ?? null,
        attachments: (req.attachments || []) as any,
        stems: (req.stems || []) as any,
        timecodeComments: (req.timecodeComments || []) as any,
        chatMessages: (req.chatMessages || []) as any,
        splitSheet: (req.splitSheet || {}) as any,
        status: req.status,
        responseMessage: req.responseMessage ?? null,
        createdAt: new Date(req.createdAt)
      }
    });
  }

  public static async transitionCollabRequestStatus(
    requestId: string,
    userId: string,
    status: CollabRequestStatus,
    responseMessage?: string
  ): Promise<CollaborationRequest> {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.collaborationRequest.findUnique({
        where: { id: requestId }
      });
      if (!existing) {
        throw new Error('Collaboration request not found');
      }

      if (status === 'CANCELLED') {
        if (existing.senderId !== userId) {
          throw new Error('Only the sender can cancel a collaboration request');
        }
      } else if (existing.recipientId !== userId) {
        throw new Error('Only the recipient can accept or decline this collaboration request');
      }

      if (existing.status !== 'PENDING') {
        throw new Error(`Cannot change collaboration request status from ${existing.status} to ${status}`);
      }

      const updated = await tx.collaborationRequest.updateMany({
        where: { id: requestId, status: 'PENDING' },
        data: {
          status,
          ...(responseMessage ? { responseMessage: responseMessage.trim() } : {})
        }
      });

      if (updated.count !== 1) {
        throw new Error('Collaboration request has already been processed');
      }

      if (status === 'ACCEPTED') {
        await tx.musicianProfile.updateMany({
          where: { userId: { in: [existing.senderId, existing.recipientId] } },
          data: { completedCollaborationsCount: { increment: 1 } }
        });
      }

      const fresh = await tx.collaborationRequest.findUniqueOrThrow({
        where: { id: requestId },
        include: {
          sender: { include: { profile: true } },
          recipient: { include: { profile: true } }
        }
      });

      return mapPrismaCollabRequest(fresh);
    });
  }

  public static async updateCollabRoomFields(req: CollaborationRequest): Promise<void> {
    await prisma.collaborationRequest.update({
      where: { id: req.id },
      data: {
        stems: (req.stems || []) as any,
        timecodeComments: (req.timecodeComments || []) as any,
        chatMessages: (req.chatMessages || []) as any,
        splitSheet: (req.splitSheet || {}) as any
      }
    });
  }
}
