import assert from 'assert';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { execFileSync } from 'child_process';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

// Isolate hardening tests from live PostgreSQL so test users/collabs never touch production DB
process.env.DATABASE_URL = '';
process.env.DIRECT_URL = '';

const tempDbPath = path.join('/tmp', `swar-hardening-test-${Date.now()}.json`);
process.env.SWAR_DATA_FILE = tempDbPath;
process.env.NODE_ENV = 'test';

async function runTests() {
  console.log('======================================================');
  console.log('🔐 RUNNING SECURITY, AUTH & COLLAB HARDENING TESTS');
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

  // 1. Fail-closed secret enforcement on server startup
  await test('1. Server refuses to start when JWT_SECRET or ADMIN_SESSION_SECRET is missing', () => {
    const cleanEnv = { ...process.env };
    delete cleanEnv.JWT_SECRET;
    delete cleanEnv.ADMIN_SESSION_SECRET;
    cleanEnv.DOTENV_CONFIG_PATH = '/tmp/nonexistent.env';

    // Run EnvironmentConfig directly without loading server/.env
    let jwtThrew = false;
    try {
      execFileSync(
        path.resolve(__dirname, '../node_modules/.bin/tsx'),
        ['-e', "delete process.env.JWT_SECRET; import { EnvironmentConfig } from './src/config/env'; EnvironmentConfig.getJwtSecret();"],
        { cwd: path.resolve(__dirname, '..'), env: cleanEnv, stdio: 'pipe' }
      );
    } catch (e: any) {
      const stderr = String(e.stderr || '');
      jwtThrew = stderr.includes('JWT_SECRET');
    }
    assert.ok(jwtThrew, 'getJwtSecret must throw when JWT_SECRET is missing');

    let adminSecretThrew = false;
    try {
      execFileSync(
        path.resolve(__dirname, '../node_modules/.bin/tsx'),
        ['-e', "delete process.env.ADMIN_SESSION_SECRET; import { EnvironmentConfig } from './src/config/env'; EnvironmentConfig.getAdminSessionSecret();"],
        { cwd: path.resolve(__dirname, '..'), env: cleanEnv, stdio: 'pipe' }
      );
    } catch (e: any) {
      const stderr = String(e.stderr || '');
      adminSecretThrew = stderr.includes('ADMIN_SESSION_SECRET');
    }
    assert.ok(adminSecretThrew, 'getAdminSessionSecret must throw when ADMIN_SESSION_SECRET is missing');
  });

  // 2. Removed 'neeraj' / default email from ADMIN promotion & admin name allowlist
  await test('2. Hardcoded neeraj username & default email no longer grant ADMIN access', async () => {
    const { db } = await import('./db/database');
    const prevAdminEmail = process.env.ADMIN_EMAIL;
    const prevAdminName = process.env.ADMIN_NAME;
    delete process.env.ADMIN_EMAIL;
    delete process.env.ADMIN_NAME;

    try {
      const fixtureData = {
        users: [
          {
            id: 'u-test-1',
            email: 'neeraj@gmail.com',
            fullName: 'Test User',
            username: 'neeraj',
            role: 'USER',
            country: 'India',
            city: 'Mumbai',
            createdAt: new Date().toISOString()
          }
        ],
        profiles: [
          {
            id: 'p-test-1',
            userId: 'u-test-1',
            fullName: 'Test User',
            username: 'neeraj',
            primaryProfession: 'Vocalist',
            bio: 'Bio',
            tagline: 'Tag',
            professions: ['Vocalist'],
            genres: ['Indie'],
            skills: ['Vocals'],
            languages: ['Hindi'],
            experienceLevel: 'INTERMEDIATE',
            yearsOfExperience: 2,
            country: 'India',
            city: 'Mumbai',
            availability: 'AVAILABLE',
            remoteAvailable: true,
            isDemoAccount: false,
            isVerified: false,
            socialLinks: {},
            portfolio: [],
            endorsements: [],
            achievements: [],
            completedCollaborationsCount: 0,
            followersCount: 0,
            followingCount: 0,
            updatedAt: new Date().toISOString()
          }
        ]
      };
      fs.writeFileSync(tempDbPath, JSON.stringify(fixtureData, null, 2), 'utf-8');

      (db as any).state = (db as any).loadData();
      const loadedUser = db.findUserById('u-test-1');
      assert.ok(loadedUser, 'User should load');
      assert.strictEqual(loadedUser!.role, 'USER', 'Must NOT auto-promote username "neeraj" or fallback email to ADMIN');

      const { verifyAdminCredentials } = await import('./middleware/adminAuth.middleware');
      const resNeeraj = await verifyAdminCredentials('neeraj', 'AdminPassword2026!', 'SwarSpecialAdminKey2026#');
      const resNeerajSingh = await verifyAdminCredentials('neeraj singh', 'AdminPassword2026!', 'SwarSpecialAdminKey2026#');
      assert.strictEqual(resNeeraj.success, false, '"neeraj" must not be allowed in admin name list');
      assert.strictEqual(resNeerajSingh.success, false, '"neeraj singh" must not be allowed in admin name list');
    } finally {
      if (prevAdminEmail !== undefined) process.env.ADMIN_EMAIL = prevAdminEmail;
      if (prevAdminName !== undefined) process.env.ADMIN_NAME = prevAdminName;
    }
  });

  // 3 & 4. Collab status single-transition guard + participant guard on comment resolution
  await test('3. updateCollabRequestStatus accepts once and rejects repeat transitions', async () => {
    const { db } = await import('./db/database');
    const sender = db.createUser({
      id: 'u-sender-guard',
      email: 'sender-guard@example.com',
      fullName: 'Sender Guard',
      username: 'sender_guard',
      role: 'USER',
      country: 'India',
      city: 'Mumbai',
      createdAt: new Date().toISOString()
    });
    const recip = db.createUser({
      id: 'u-recip-guard',
      email: 'recip-guard@example.com',
      fullName: 'Recipient Guard',
      username: 'recip_guard',
      role: 'USER',
      country: 'India',
      city: 'Delhi',
      createdAt: new Date().toISOString()
    });

    const req = db.createCollabRequest({
      senderId: sender.user.id,
      recipientId: recip.user.id,
      projectTitle: 'Single Accept Project',
      projectConcept: 'Guard test',
      targetGenre: 'Indie',
      roleRequested: 'Vocalist',
      collaborationType: 'REMOTE'
    });

    const accepted = db.updateCollabRequestStatus(req.id, recip.user.id, 'ACCEPTED', 'Welcome!');
    assert.strictEqual(accepted.status, 'ACCEPTED');
    assert.strictEqual(db.findProfileByUserId(sender.user.id)?.completedCollaborationsCount, 1);
    assert.strictEqual(db.findProfileByUserId(recip.user.id)?.completedCollaborationsCount, 1);

    assert.throws(
      () => db.updateCollabRequestStatus(req.id, recip.user.id, 'ACCEPTED', 'Duplicate accept'),
      /Cannot change collaboration request status from ACCEPTED/
    );
    assert.throws(
      () => db.updateCollabRequestStatus(req.id, sender.user.id, 'CANCELLED'),
      /Cannot change collaboration request status from ACCEPTED/
    );
    // Counts must remain 1 (no double increment)
    assert.strictEqual(db.findProfileByUserId(sender.user.id)?.completedCollaborationsCount, 1);
    assert.strictEqual(db.findProfileByUserId(recip.user.id)?.completedCollaborationsCount, 1);
  });

  await test('4. updateCollabComment allows only room participants and returns HTTP 403 for outsiders', async () => {
    const { db } = await import('./db/database');
    const { generateToken } = await import('./middleware/auth.middleware');
    const { default: app } = await import('./server');

    const outsider = db.createUser({
      id: 'u-outsider-guard',
      email: 'outsider@example.com',
      fullName: 'Outsider Artist',
      username: 'outsider_artist',
      role: 'USER',
      country: 'India',
      city: 'Pune',
      createdAt: new Date().toISOString()
    });

    const senderReqs = db.getCollabRequests('u-sender-guard').sent;
    assert.ok(senderReqs.length >= 1);
    const req = senderReqs[0];

    const updatedWithComment = db.addCollabComment(req.id, 'u-sender-guard', {
      timecodeSec: 12.5,
      text: 'Check chorus harmony here'
    });
    const commentId = updatedWithComment.timecodeComments![0].id;

    // Direct call from outsider must throw
    assert.throws(
      () => db.updateCollabComment(req.id, commentId, outsider.user.id, { resolved: true }),
      /Unauthorized/i
    );

    // HTTP endpoint check via running Express app (stdlib http.request)
    const httpReq = (
      method: string,
      urlStr: string,
      token?: string,
      body?: unknown
    ): Promise<{ status: number; json: any }> =>
      new Promise((resolve, reject) => {
        const u = new URL(urlStr);
        const payload = body !== undefined ? JSON.stringify(body) : undefined;
        const r = http.request(
          u,
          {
            method,
            headers: {
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
              ...(payload
                ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(payload).toString() }
                : {})
            }
          },
          (res) => {
            let data = '';
            res.on('data', (chunk) => (data += chunk));
            res.on('end', () => {
              let parsedJson: any = null;
              try {
                parsedJson = JSON.parse(data);
              } catch {}
              resolve({ status: res.statusCode || 0, json: parsedJson });
            });
          }
        );
        r.on('error', reject);
        if (payload) r.write(payload);
        r.end();
      });

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
    const addr = server.address() as { port: number };
    const baseUrl = `http://127.0.0.1:${addr.port}`;

    try {
      const outsiderToken = generateToken(outsider.user);
      const recipToken = generateToken(db.findUserById('u-recip-guard')!);

      const resOutsider = await httpReq(
        'PUT',
        `${baseUrl}/api/collaborations/requests/${req.id}/comments/${commentId}`,
        outsiderToken,
        { resolved: true }
      );
      assert.strictEqual(resOutsider.status, 403, `Expected 403 for outsider, got ${resOutsider.status}`);

      const resRecip = await httpReq(
        'PUT',
        `${baseUrl}/api/collaborations/requests/${req.id}/comments/${commentId}`,
        recipToken,
        { resolved: true, reply: 'Done!' }
      );
      assert.strictEqual(resRecip.status, 200, `Expected 200 for room participant, got ${resRecip.status}`);
      assert.strictEqual(resRecip.json.data.timecodeComments[0].resolved, true);
      assert.strictEqual(resRecip.json.data.timecodeComments[0].reply, 'Done!');

      // 5. Vercel serverless /tmp persistence guard (requires DATABASE_URL on Vercel)
      const prevVercel = process.env.VERCEL;
      const prevDbUrl = process.env.DATABASE_URL;
      process.env.VERCEL = '1';
      delete process.env.DATABASE_URL;
      const resVercelNoPg = await httpReq('GET', `${baseUrl}/api/musicians`);
      if (prevVercel !== undefined) process.env.VERCEL = prevVercel;
      else delete process.env.VERCEL;
      if (prevDbUrl !== undefined) process.env.DATABASE_URL = prevDbUrl;

      assert.strictEqual(resVercelNoPg.status, 503, 'Vercel without DATABASE_URL must return 503 instead of using /tmp JSON');
    } finally {
      server.close();
    }
  });

  // 5. admin_reset updates only ADMIN_PASSWORD_HASH and ADMIN_SECRET_KEY_HASH with 12-round bcrypt
  await test('5. admin_reset updates only password & secret-key hashes while preserving other .env entries and permissions', async () => {
    const bcrypt = (await import('bcryptjs')).default;
    const { resetAdminHashes } = await import('./scripts/admin_reset');

    const tempEnvPath = path.join('/tmp', `swar-env-reset-test-${Date.now()}.env`);
    const initialEnv = [
      '# Preserve comment',
      'ADMIN_NAME="owner_preserved"',
      'ADMIN_EMAIL="owner@example.com"',
      'ADMIN_PASSWORD_HASH="old-pass-hash"',
      'ADMIN_SECRET_KEY_HASH="old-key-hash"',
      'ADMIN_SESSION_SECRET="keep-session-secret"',
      'DATABASE_URL="postgres://preserve-me"',
      ''
    ].join('\n');

    fs.writeFileSync(tempEnvPath, initialEnv, { mode: 0o600 });
    fs.chmodSync(tempEnvPath, 0o600);

    try {
      const res = await resetAdminHashes({ envPath: tempEnvPath });
      assert.ok(res.password.length >= 24, 'Generated password should be high entropy');
      assert.ok(res.secretKey.length >= 32, 'Generated secret key should be high entropy');
      assert.notStrictEqual(res.password, res.secretKey, 'Password and secret key must be distinct');
      assert.strictEqual(bcrypt.getRounds(res.passwordHash), 12, 'Password hash must use 12 bcrypt rounds');
      assert.strictEqual(bcrypt.getRounds(res.secretKeyHash), 12, 'Secret key hash must use 12 bcrypt rounds');
      assert.strictEqual(await bcrypt.compare(res.password, res.passwordHash), true);
      assert.strictEqual(await bcrypt.compare(res.secretKey, res.secretKeyHash), true);

      const updatedContent = fs.readFileSync(tempEnvPath, 'utf-8');
      assert.ok(updatedContent.includes('# Preserve comment'), 'Comments must be preserved');
      assert.ok(updatedContent.includes('ADMIN_NAME="owner_preserved"'), 'ADMIN_NAME must be preserved');
      assert.ok(updatedContent.includes('ADMIN_EMAIL="owner@example.com"'), 'ADMIN_EMAIL must be preserved');
      assert.ok(updatedContent.includes('ADMIN_SESSION_SECRET="keep-session-secret"'), 'ADMIN_SESSION_SECRET must be preserved');
      assert.ok(updatedContent.includes('DATABASE_URL="postgres://preserve-me"'), 'DATABASE_URL must be preserved');
      assert.ok(updatedContent.includes(`ADMIN_PASSWORD_HASH="${res.passwordHash}"`), 'ADMIN_PASSWORD_HASH must be updated');
      assert.ok(updatedContent.includes(`ADMIN_SECRET_KEY_HASH="${res.secretKeyHash}"`), 'ADMIN_SECRET_KEY_HASH must be updated');
      assert.strictEqual(fs.statSync(tempEnvPath).mode & 0o777, 0o600, 'File permissions must remain 0600');
    } finally {
      if (fs.existsSync(tempEnvPath)) fs.unlinkSync(tempEnvPath);
    }
  });

  // 6. adminAuth rejects hardcoded fallbacks & relies strictly on bcrypt hashes + ADMIN_NAME
  await test('6. Admin auth rejects legacy fallback credentials and enforces bcrypt hashes + ADMIN_NAME + ADMIN_SESSION_SECRET', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    const { verifyAdminCredentials, issueAdminToken, getAdminSessionSecret } = await import('./middleware/adminAuth.middleware');
    const { resetAdminHashes } = await import('./scripts/admin_reset');

    const prevName = process.env.ADMIN_NAME;
    const prevPassHash = process.env.ADMIN_PASSWORD_HASH;
    const prevKeyHash = process.env.ADMIN_SECRET_KEY_HASH;

    const tempEnvPath = path.join('/tmp', `swar-env-auth-test-${Date.now()}.env`);
    try {
      const generated = await resetAdminHashes({ envPath: tempEnvPath });
      process.env.ADMIN_NAME = 'custom_owner';
      process.env.ADMIN_PASSWORD_HASH = generated.passwordHash;
      process.env.ADMIN_SECRET_KEY_HASH = generated.secretKeyHash;

      // Valid standalone credentials succeed
      const ok = await verifyAdminCredentials('custom_owner', generated.password, generated.secretKey);
      assert.strictEqual(ok.success, true, 'Valid ADMIN_NAME + bcrypt-verified password & key must succeed');

      // Standalone token uses ADMIN_SESSION_SECRET
      const token = issueAdminToken('custom_owner');
      const verified = jwt.verify(token, getAdminSessionSecret()) as any;
      assert.strictEqual(verified.adminName, 'custom_owner');
      assert.strictEqual(verified.role, 'OWNER');
      assert.strictEqual(verified.isAdmin, true);

      // Legacy hardcoded fallback credentials must ALL fail
      const fallbackChecks = [
        await verifyAdminCredentials('custom_owner', 'AdminPassword2026!', 'SwarSpecialAdminKey2026#'),
        await verifyAdminCredentials('custom_owner', 'password123', 'password123'),
        await verifyAdminCredentials('custom_owner', generated.password, 'SwarSpecialAdminKey2026#'),
        await verifyAdminCredentials('custom_owner', 'AdminPassword2026!', generated.secretKey),
        await verifyAdminCredentials('custom_owner', generated.password, 'admin123'),
        await verifyAdminCredentials('admin', generated.password, generated.secretKey)
      ];
      fallbackChecks.forEach((res, idx) => {
        assert.strictEqual(res.success, false, `Fallback/mismatched check #${idx + 1} must be rejected`);
      });

      // Missing hashes must fail closed
      delete process.env.ADMIN_PASSWORD_HASH;
      delete process.env.ADMIN_SECRET_KEY_HASH;
      const missingHashes = await verifyAdminCredentials('custom_owner', generated.password, generated.secretKey);
      assert.strictEqual(missingHashes.success, false, 'Missing hashes must fail closed');
    } finally {
      if (prevName !== undefined) process.env.ADMIN_NAME = prevName;
      else delete process.env.ADMIN_NAME;
      if (prevPassHash !== undefined) process.env.ADMIN_PASSWORD_HASH = prevPassHash;
      else delete process.env.ADMIN_PASSWORD_HASH;
      if (prevKeyHash !== undefined) process.env.ADMIN_SECRET_KEY_HASH = prevKeyHash;
      else delete process.env.ADMIN_SECRET_KEY_HASH;
      if (fs.existsSync(tempEnvPath)) fs.unlinkSync(tempEnvPath);
    }
  });

  // 7. ADMIN_EMAIL must never promote regular users to ADMIN in database.ts, mapPrismaUser, or cleanup_demo_users.ts
  await test('7. ADMIN_EMAIL does not auto-promote regular users to ADMIN anywhere', async () => {
    const { db } = await import('./db/database');
    const { mapPrismaUser } = await import('./db/postgresDirectory');
    const { runCleanup } = await import('./scripts/cleanup_demo_users');

    const prevAdminEmail = process.env.ADMIN_EMAIL;
    process.env.ADMIN_EMAIL = 'regular.artist@example.com';

    const tempCleanupPath = path.join('/tmp', `swar-cleanup-test-${Date.now()}.json`);
    const cleanupPrefix = path.basename(tempCleanupPath) + '.bak.';

    try {
      // 7a. JSON database.ts loadData() must not promote matching ADMIN_EMAIL
      const jsonFixture = {
        users: [
          {
            id: 'u-regular-1',
            email: 'regular.artist@example.com',
            fullName: 'Regular Artist',
            username: 'regular_artist',
            role: 'USER',
            country: 'India',
            city: 'Mumbai',
            createdAt: new Date().toISOString()
          }
        ],
        profiles: []
      };
      fs.writeFileSync(tempDbPath, JSON.stringify(jsonFixture, null, 2), 'utf-8');
      (db as any).state = (db as any).loadData();
      assert.strictEqual(db.findUserById('u-regular-1')?.role, 'USER', 'database.ts must not promote ADMIN_EMAIL to ADMIN');

      // 7b. Postgres mapPrismaUser() must not promote matching ADMIN_EMAIL
      const mapped = mapPrismaUser({
        id: 'u-pg-regular-1',
        email: 'regular.artist@example.com',
        fullName: 'Regular Artist',
        username: 'regular_artist',
        role: 'USER',
        country: 'India',
        city: 'Mumbai'
      });
      assert.strictEqual(mapped.role, 'USER', 'mapPrismaUser must not promote ADMIN_EMAIL to ADMIN');

      // 7c. cleanup_demo_users.ts runCleanup() must not promote matching ADMIN_EMAIL
      fs.writeFileSync(tempCleanupPath, JSON.stringify(jsonFixture, null, 2), 'utf-8');
      runCleanup(tempCleanupPath);
      const cleaned = JSON.parse(fs.readFileSync(tempCleanupPath, 'utf-8'));
      assert.strictEqual(cleaned.users[0].role, 'USER', 'cleanup_demo_users.ts must not promote ADMIN_EMAIL to ADMIN');
    } finally {
      if (prevAdminEmail !== undefined) process.env.ADMIN_EMAIL = prevAdminEmail;
      else delete process.env.ADMIN_EMAIL;
      if (fs.existsSync(tempCleanupPath)) fs.unlinkSync(tempCleanupPath);
      for (const entry of fs.readdirSync('/tmp')) {
        if (entry.startsWith(cleanupPrefix)) {
          try { fs.unlinkSync(path.join('/tmp', entry)); } catch {}
        }
      }
    }
  });

  try {
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
  } catch {}

  console.log(`\n🎉 SECURITY & HARDENING TEST SUMMARY: ${passed} / ${total} PASSED`);
}

runTests().catch((err) => {
  console.error('❌ Test runner failed:', err);
  process.exit(1);
});
