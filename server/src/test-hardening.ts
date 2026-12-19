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

  try {
    if (fs.existsSync(tempDbPath)) fs.unlinkSync(tempDbPath);
  } catch {}

  console.log(`\n🎉 SECURITY & HARDENING TEST SUMMARY: ${passed} / ${total} PASSED`);
}

runTests().catch((err) => {
  console.error('❌ Test runner failed:', err);
  process.exit(1);
});
