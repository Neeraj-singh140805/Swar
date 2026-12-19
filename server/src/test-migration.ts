import assert from 'assert';
import fs from 'fs';
import path from 'path';
import {
  executeJsonMigration,
  MigrationValidationError,
  validateMigrationPayload
} from './db/migrationService';
import { makeSlug, syncProfileJoinTables } from './db/postgresDirectory';

/**
 * Isolated in-memory transactional store simulating Prisma delegates + rollback
 * without touching PostgreSQL or server/swar-data.json.
 */
class InMemoryMigrationStore {
  public users = new Map<string, any>();
  public profiles = new Map<string, any>();
  public genres = new Map<string, { id: string; name: string; slug: string }>();
  public professions = new Map<string, { id: string; name: string; slug: string }>();
  public skills = new Map<string, { id: string; name: string }>();
  public languages = new Map<string, { id: string; name: string }>();
  public profileGenres: Array<{ profileId: string; genreId: string }> = [];
  public profileProfessions: Array<{ profileId: string; professionId: string }> = [];
  public profileSkills: Array<{ profileId: string; skillId: string }> = [];
  public profileLanguages: Array<{ profileId: string; languageId: string }> = [];
  public portfolioItems: Array<any> = [];
  public follows = new Map<string, any>();
  public favourites = new Map<string, any>();
  public collabRequests = new Map<string, any>();
  public notifications = new Map<string, any>();

  public snapshot() {
    return JSON.stringify({
      users: Array.from(this.users.entries()),
      profiles: Array.from(this.profiles.entries()),
      genres: Array.from(this.genres.entries()),
      professions: Array.from(this.professions.entries()),
      skills: Array.from(this.skills.entries()),
      languages: Array.from(this.languages.entries()),
      profileGenres: [...this.profileGenres],
      profileProfessions: [...this.profileProfessions],
      profileSkills: [...this.profileSkills],
      profileLanguages: [...this.profileLanguages],
      portfolioItems: [...this.portfolioItems],
      follows: Array.from(this.follows.entries()),
      favourites: Array.from(this.favourites.entries()),
      collabRequests: Array.from(this.collabRequests.entries()),
      notifications: Array.from(this.notifications.entries())
    });
  }

  public restore(raw: string) {
    const d = JSON.parse(raw);
    this.users = new Map(d.users);
    this.profiles = new Map(d.profiles);
    this.genres = new Map(d.genres);
    this.professions = new Map(d.professions);
    this.skills = new Map(d.skills);
    this.languages = new Map(d.languages);
    this.profileGenres = d.profileGenres;
    this.profileProfessions = d.profileProfessions;
    this.profileSkills = d.profileSkills;
    this.profileLanguages = d.profileLanguages;
    this.portfolioItems = d.portfolioItems;
    this.follows = new Map(d.follows);
    this.favourites = new Map(d.favourites);
    this.collabRequests = new Map(d.collabRequests);
    this.notifications = new Map(d.notifications);
  }

  public createMockTx(options?: { simulateSlugRaceOnce?: boolean }): any {
    let racedOnce = false;
    const matchCatalog = (
      map: Map<string, any>,
      where: any
    ) => {
      const clauses = where?.OR || [where];
      for (const row of map.values()) {
        for (const c of clauses) {
          if (c?.slug && row.slug === c.slug) return row;
          if (c?.name?.equals && row.name.toLowerCase() === c.name.equals.toLowerCase()) return row;
          if (typeof c?.name === 'string' && row.name === c.name) return row;
        }
      }
      return null;
    };

    const makeCatalogDelegate = (map: Map<string, any>, prefix: string, hasSlug: boolean) => ({
      findFirst: async ({ where }: any) => matchCatalog(map, where),
      upsert: async ({ where, create }: any) => {
        if (options?.simulateSlugRaceOnce && !racedOnce) {
          racedOnce = true;
          const id = `${prefix}-${map.size + 1}`;
          map.set(id, { id, ...create });
          const err: any = new Error('Unique constraint failed on the fields: (slug)');
          err.code = 'P2002';
          throw err;
        }
        const existing = hasSlug
          ? Array.from(map.values()).find((r) => r.slug === where.slug)
          : Array.from(map.values()).find((r) => r.name === where.name);
        if (existing) return existing;
        // Enforce @unique slug / @unique name constraints strictly like Postgres
        if (hasSlug && Array.from(map.values()).some((r) => r.slug === create.slug)) {
          const err: any = new Error('P2002 slug');
          err.code = 'P2002';
          throw err;
        }
        if (Array.from(map.values()).some((r) => r.name === create.name)) {
          const err: any = new Error('P2002 name');
          err.code = 'P2002';
          throw err;
        }
        const id = `${prefix}-${map.size + 1}`;
        const row = { id, ...create };
        map.set(id, row);
        return row;
      }
    });

    return {
      profession: makeCatalogDelegate(this.professions, 'prof', true),
      genre: makeCatalogDelegate(this.genres, 'genre', true),
      skill: makeCatalogDelegate(this.skills, 'skill', false),
      language: makeCatalogDelegate(this.languages, 'lang', false),
      profileProfession: {
        deleteMany: async ({ where }: any) => {
          this.profileProfessions = this.profileProfessions.filter((r) => r.profileId !== where.profileId);
        },
        create: async ({ data }: any) => {
          if (this.profileProfessions.some((r) => r.profileId === data.profileId && r.professionId === data.professionId)) {
            const err: any = new Error('P2002 ProfileProfession');
            err.code = 'P2002';
            throw err;
          }
          this.profileProfessions.push(data);
        }
      },
      profileGenre: {
        deleteMany: async ({ where }: any) => {
          this.profileGenres = this.profileGenres.filter((r) => r.profileId !== where.profileId);
        },
        create: async ({ data }: any) => {
          if (this.profileGenres.some((r) => r.profileId === data.profileId && r.genreId === data.genreId)) {
            const err: any = new Error('P2002 ProfileGenre');
            err.code = 'P2002';
            throw err;
          }
          this.profileGenres.push(data);
        }
      },
      profileSkill: {
        deleteMany: async ({ where }: any) => {
          this.profileSkills = this.profileSkills.filter((r) => r.profileId !== where.profileId);
        },
        create: async ({ data }: any) => {
          this.profileSkills.push(data);
        }
      },
      profileLanguage: {
        deleteMany: async ({ where }: any) => {
          this.profileLanguages = this.profileLanguages.filter((r) => r.profileId !== where.profileId);
        },
        create: async ({ data }: any) => {
          this.profileLanguages.push(data);
        }
      },
      portfolioItem: {
        deleteMany: async ({ where }: any) => {
          this.portfolioItems = this.portfolioItems.filter((i) => i.profileId !== where.profileId);
        },
        create: async ({ data }: any) => {
          this.portfolioItems.push(data);
        }
      },
      follow: {
        upsert: async ({ where, create }: any) => {
          const key = `${where.followerId_followingId.followerId}:${where.followerId_followingId.followingId}`;
          if (!this.follows.has(key)) this.follows.set(key, create);
          return this.follows.get(key);
        }
      },
      favouritedMusician: {
        upsert: async ({ where, create }: any) => {
          const key = `${where.userId_musicianId.userId}:${where.userId_musicianId.musicianId}`;
          if (!this.favourites.has(key)) this.favourites.set(key, create);
          return this.favourites.get(key);
        }
      },
      collaborationRequest: {
        findUnique: async ({ where }: any) => this.collabRequests.get(where.id) || null
      },
      notification: {
        upsert: async ({ where, create }: any) => {
          if (!this.notifications.has(where.id)) this.notifications.set(where.id, create);
          return this.notifications.get(where.id);
        }
      }
    };
  }
}

function buildSamplePayload() {
  return {
    users: [
      {
        id: 'u-1',
        email: 'alpha@example.com',
        fullName: 'Alpha Artist',
        username: 'alpha_artist',
        role: 'ADMIN',
        country: 'India',
        city: 'Mumbai',
        isDemoAccount: false,
        createdAt: '2026-11-23T07:00:00.000Z'
      },
      {
        id: 'u-2',
        email: 'beta@example.com',
        fullName: 'Beta Artist',
        username: 'beta_artist',
        role: 'USER',
        country: 'India',
        city: 'Delhi',
        isDemoAccount: false,
        createdAt: '2026-11-24T07:00:00.000Z'
      },
      {
        id: 'u-3',
        email: 'gamma@example.com',
        fullName: 'Gamma Artist',
        username: 'gamma_artist',
        role: 'USER',
        country: 'India',
        city: 'Pune',
        isDemoAccount: false,
        createdAt: '2026-11-25T07:00:00.000Z'
      },
      {
        id: 'u-demo',
        email: 'demo@example.com',
        fullName: 'Demo User',
        username: 'demo_user',
        role: 'USER',
        country: 'India',
        city: 'Jaipur',
        isDemoAccount: true,
        createdAt: '2026-11-25T07:00:00.000Z'
      }
    ],
    profiles: [
      {
        id: 'p-1',
        userId: 'u-1',
        fullName: 'Alpha Artist',
        username: 'alpha_artist',
        bio: 'Classical and Sufi fusion vocalist',
        primaryProfession: 'Singer & Vocalist',
        professions: ['Singer & Vocalist'],
        genres: ['Classical Fusion', 'Sufi'],
        skills: ['Vocals'],
        languages: ['Hindi'],
        experienceLevel: 'INTERMEDIATE',
        yearsOfExperience: 5,
        availability: 'BUSY',
        remoteAvailable: true,
        isDemoAccount: false,
        portfolio: [
          {
            id: 'port-1',
            title: 'Demo Audio',
            type: 'AUDIO',
            url: '/uploads/audio/demo.mp3',
            playsCount: 0,
            featured: true
          }
        ]
      },
      {
        id: 'p-2',
        userId: 'u-2',
        fullName: 'Beta Artist',
        username: 'beta_artist',
        bio: 'Producer exploring Classical fusion and indie',
        primaryProfession: 'Music Producer',
        professions: ['Music Producer', 'music producer'],
        genres: ['Classical fusion', 'Classical Fusion'],
        skills: ['Mixing'],
        languages: ['English', 'english'],
        experienceLevel: 'ADVANCED',
        yearsOfExperience: 4,
        availability: 'WEEKENDS_ONLY',
        remoteAvailable: true,
        isDemoAccount: false,
        portfolio: []
      },
      {
        id: 'p-3',
        userId: 'u-3',
        fullName: 'Gamma Artist',
        username: 'gamma_artist',
        bio: 'Percussionist',
        primaryProfession: 'Tabla & Percussion',
        professions: ['Tabla & Percussion'],
        genres: ['Classical fusion'],
        skills: ['Tabla'],
        languages: ['Hindi'],
        experienceLevel: 'INTERMEDIATE',
        yearsOfExperience: 3,
        availability: 'AVAILABLE',
        remoteAvailable: true,
        isDemoAccount: false,
        portfolio: []
      },
      {
        id: 'p-demo',
        userId: 'u-demo',
        fullName: 'Demo User',
        username: 'demo_user',
        bio: 'Demo',
        primaryProfession: 'Guitarist',
        professions: ['Guitarist'],
        genres: ['Rock'],
        skills: ['Guitar'],
        languages: ['English'],
        experienceLevel: 'INTERMEDIATE',
        yearsOfExperience: 2,
        availability: 'AVAILABLE',
        remoteAvailable: true,
        isDemoAccount: true,
        portfolio: []
      }
    ],
    follows: [
      { followerId: 'u-1', followingId: 'u-2' },
      { followerId: 'u-deleted', followingId: 'u-1' }
    ],
    favourites: [
      { userId: 'u-2', musicianId: 'u-1' },
      { userId: 'u-1', musicianId: 'u-deleted' }
    ],
    collabRequests: [
      {
        id: 'collab-1',
        senderId: 'u-1',
        recipientId: 'u-2',
        projectTitle: 'Monsoon Ghazal',
        projectConcept: 'Acoustic fusion track',
        targetGenre: 'Classical Fusion',
        roleRequested: 'Music Producer',
        collaborationType: 'REMOTE',
        compensationType: 'ROYALTY_SPLIT',
        status: 'ACCEPTED',
        stems: [],
        timecodeComments: [],
        chatMessages: [],
        splitSheet: {
          masterSplit: { senderPercent: 50, recipientPercent: 50 },
          publishingSplit: { senderPercent: 50, recipientPercent: 50 },
          terms: 'Mutual 50/50 split',
          isFullySigned: false
        },
        createdAt: '2026-11-26T08:00:00.000Z',
        updatedAt: '2026-11-26T09:00:00.000Z'
      },
      {
        id: 'collab-demo',
        senderId: 'u-demo',
        recipientId: 'u-1',
        projectTitle: 'Demo Collab',
        projectConcept: 'Should be skipped because demo user',
        targetGenre: 'Rock',
        roleRequested: 'Vocalist',
        collaborationType: 'REMOTE',
        compensationType: 'ROYALTY_SPLIT',
        status: 'PENDING',
        createdAt: '2026-11-26T08:00:00.000Z',
        updatedAt: '2026-11-26T08:00:00.000Z'
      }
    ],
    notifications: [
      {
        id: 'notif-1',
        userId: 'u-2',
        title: 'New Collaboration Proposal',
        message: 'Alpha proposed collaborating.',
        type: 'COLLAB_RECEIVED',
        link: '/studio?tab=received',
        read: true,
        createdAt: '2026-11-26T08:00:00.000Z'
      },
      {
        id: 'notif-orphaned',
        userId: 'u-deleted',
        title: 'Orphaned Alert',
        message: 'Should be skipped',
        type: 'FOLLOW',
        link: '/explore',
        read: false,
        createdAt: '2026-11-26T08:00:00.000Z'
      }
    ]
  };
}

async function run() {
  console.log('======================================================');
  console.log('🧪 RUNNING JSON-TO-POSTGRES MIGRATION SAFETY TESTS');
  console.log('======================================================');

  let passed = 0;
  let total = 0;

  async function test(name: string, fn: () => Promise<void> | void) {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`❌ [FAIL] ${name}: ${err.message}`);
      process.exitCode = 1;
    }
  }

  await test('1 & 2. BUSY and WEEKENDS_ONLY AvailabilityStatus values are accepted and preserved', () => {
    const payload = buildSamplePayload();
    const res = validateMigrationPayload(payload);
    assert.strictEqual(res.valid, true, `Expected valid payload, errors: ${res.errors.join(', ')}`);
    const availMap = new Map(res.plan.userProfiles.map((up) => [up.user.id, up.profile.availability]));
    assert.strictEqual(availMap.get('u-1'), 'BUSY');
    assert.strictEqual(availMap.get('u-2'), 'WEEKENDS_ONLY');
    assert.strictEqual(availMap.get('u-3'), 'AVAILABLE');
  });

  await test('3. Classical Fusion capitalization collision + concurrent P2002 race resolve cleanly', async () => {
    const store = new InMemoryMigrationStore();
    const tx = store.createMockTx({ simulateSlugRaceOnce: true });
    const payload = buildSamplePayload();

    for (const item of validateMigrationPayload(payload).plan.userProfiles) {
      await syncProfileJoinTables(tx, item.profile.id, item.profile);
    }

    assert.strictEqual(store.genres.size, 2, 'Expected exactly 2 genres (classical-fusion and sufi)');
    const classicalGenre = Array.from(store.genres.values()).find((g) => g.slug === 'classical-fusion');
    assert.ok(classicalGenre, 'classical-fusion genre should exist');
    assert.strictEqual(classicalGenre!.name, 'Classical Fusion', 'First canonical casing preserved without overwrite');

    // Verify all 3 profiles link cleanly to the same classical-fusion genre
    const classicalLinks = store.profileGenres.filter((pg) => pg.genreId === classicalGenre!.id);
    assert.strictEqual(classicalLinks.length, 3);
    assert.strictEqual(makeSlug('Classical Fusion'), makeSlug('Classical fusion'));
  });

  await test('4 & 7. Duplicate migration execution is idempotent and preserves notifications with IDs/timestamps/read', async () => {
    const store = new InMemoryMigrationStore();
    const txRunner = async <T>(fn: (tx: any) => Promise<T>): Promise<T> => {
      const snap = store.snapshot();
      try {
        return await fn(store.createMockTx());
      } catch (err) {
        store.restore(snap);
        throw err;
      }
    };

    const upsertMock = async (user: any, profile: any, _pw: string, tx?: any) => {
      store.users.set(user.id, user);
      store.profiles.set(profile.userId, profile);
      await syncProfileJoinTables(tx, profile.id, profile);
    };
    const createCollabMock = async (req: any) => {
      store.collabRequests.set(req.id, req);
    };

    const payload = buildSamplePayload();
    const first = await executeJsonMigration(payload, txRunner, upsertMock as any, createCollabMock as any);
    assert.strictEqual(first.users, 3);
    assert.strictEqual(first.follows, 1);
    assert.strictEqual(first.favourites, 1);
    assert.strictEqual(first.collabRequests, 1);
    assert.strictEqual(first.notifications, 1);
    assert.strictEqual(first.skippedDemoUsers, 1);
    assert.strictEqual(first.skippedOrphanedFollows, 1);
    assert.strictEqual(first.skippedOrphanedFavourites, 1);
    assert.strictEqual(first.skippedOrphanedNotifications, 1);

    const savedNotif = store.notifications.get('notif-1');
    assert.strictEqual(savedNotif.id, 'notif-1');
    assert.strictEqual(savedNotif.read, true);
    assert.strictEqual(savedNotif.createdAt.toISOString(), '2026-11-26T08:00:00.000Z');

    // Re-run migration a second time -> zero duplicates
    const second = await executeJsonMigration(payload, txRunner, upsertMock as any, createCollabMock as any);
    assert.strictEqual(second.collabRequests, 0);
    assert.strictEqual(second.collabRequestsSkippedExisting, 1);
    assert.strictEqual(store.users.size, 3);
    assert.strictEqual(store.profiles.size, 3);
    assert.strictEqual(store.collabRequests.size, 1);
    assert.strictEqual(store.notifications.size, 1);
    assert.strictEqual(store.follows.size, 1);
    assert.strictEqual(store.favourites.size, 1);
  });

  await test('5. Missing user references in collabRequests fail pre-flight; orphaned follows/favs/notifs skip safely', () => {
    const payload = buildSamplePayload();
    payload.collabRequests.push({
      id: 'collab-broken',
      senderId: 'u-1',
      recipientId: 'u-nonexistent',
      projectTitle: 'Broken',
      projectConcept: 'Missing recipient',
      targetGenre: 'Sufi',
      roleRequested: 'Vocalist',
      collaborationType: 'REMOTE',
      compensationType: 'ROYALTY_SPLIT',
      status: 'PENDING',
      createdAt: '2026-11-26T08:00:00.000Z',
      updatedAt: '2026-11-26T08:00:00.000Z'
    } as any);

    const res = validateMigrationPayload(payload);
    assert.strictEqual(res.valid, false);
    assert.ok(res.errors.some((e) => e.includes('collab-broken') && e.includes('u-nonexistent')));
    assert.strictEqual(res.plan.skippedOrphanedFollows, 1);
    assert.strictEqual(res.plan.skippedOrphanedFavourites, 1);
    assert.strictEqual(res.plan.skippedOrphanedNotifications, 1);
  });

  await test('6. Duplicate email or username (case-insensitive) fails pre-flight before DB writes', async () => {
    const payloadDupEmail = buildSamplePayload();
    payloadDupEmail.users[1].email = 'ALPHA@example.com';
    const resEmail = validateMigrationPayload(payloadDupEmail);
    assert.strictEqual(resEmail.valid, false);
    assert.ok(resEmail.errors.some((e) => e.includes('Duplicate email')));

    const payloadDupUser = buildSamplePayload();
    payloadDupUser.users[2].username = 'Alpha_Artist';
    const resUser = validateMigrationPayload(payloadDupUser);
    assert.strictEqual(resUser.valid, false);
    assert.ok(resUser.errors.some((e) => e.includes('Duplicate username')));

    let txInvoked = false;
    await assert.rejects(
      () =>
        executeJsonMigration(payloadDupEmail, async () => {
          txInvoked = true;
          throw new Error('Should not run tx');
        }),
      MigrationValidationError
    );
    assert.strictEqual(txInvoked, false, 'Validation failure must abort before starting transaction');
  });

  await test('8. Mid-transaction failure rolls back atomically with zero partial records', async () => {
    const store = new InMemoryMigrationStore();
    const txRunner = async <T>(fn: (tx: any) => Promise<T>): Promise<T> => {
      const snap = store.snapshot();
      try {
        return await fn(store.createMockTx());
      } catch (err) {
        store.restore(snap);
        throw err;
      }
    };

    let writes = 0;
    const failingUpsert = async (user: any, profile: any, _pw: string, tx?: any) => {
      writes++;
      if (writes === 2) {
        throw new Error('Simulated mid-transaction Neon connection drop');
      }
      store.users.set(user.id, user);
      store.profiles.set(profile.userId, profile);
      await syncProfileJoinTables(tx, profile.id, profile);
    };

    await assert.rejects(
      () =>
        executeJsonMigration(
          buildSamplePayload(),
          txRunner,
          failingUpsert as any,
          (async () => {}) as any
        ),
      /Simulated mid-transaction Neon connection drop/
    );

    assert.strictEqual(store.users.size, 0, 'Users must roll back completely on error');
    assert.strictEqual(store.profiles.size, 0, 'Profiles must roll back completely on error');
    assert.strictEqual(store.genres.size, 0, 'Genres must roll back completely on error');
    assert.strictEqual(store.collabRequests.size, 0, 'Collabs must roll back completely on error');
    assert.strictEqual(store.notifications.size, 0, 'Notifications must roll back completely on error');
  });

  await test('9. Pre-flight dry-run validation passes on actual read-only server/swar-data.json', () => {
    const jsonPath = path.resolve(__dirname, '../swar-data.json');
    const raw = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
    const res = validateMigrationPayload(raw);
    assert.strictEqual(res.valid, true, `Real swar-data.json validation errors: ${res.errors.join('; ')}`);
    assert.strictEqual(res.plan.userProfiles.length, 11);
    assert.strictEqual(res.plan.collabRequests.length, 5);
    assert.strictEqual(res.plan.notifications.length, 10);
    assert.strictEqual(res.plan.skippedOrphanedNotifications, 6);
    assert.ok(
      res.plan.normalizedSlugs.some((s) => s.table === 'Genre' && s.slug === 'classical-fusion'),
      'Should detect and normalize Classical Fusion / Classical fusion onto classical-fusion'
    );
  });

  console.log(`\n🎉 MIGRATION SAFETY TEST SUMMARY: ${passed} / ${total} PASSED`);
}

run().catch((err) => {
  console.error('❌ Migration test runner failed:', err);
  process.exit(1);
});
