/**
 * One-time cleanup script for SWAR Database (swar-data.json)
 * 
 * Safety features:
 * 1. Creates an automatic timestamped backup: swar-data.json.bak.<timestamp>
 * 2. Purges all demo & fake accounts (ishaan_vocal, ananya_strings, devraj_beats, tara_songwriter, marcus_keys, jennie, etc.)
 * 3. Cleans orphaned follows, favourites, collaboration requests, and notifications
 * 4. Ensures the platform owner (process.env.ADMIN_EMAIL, if configured) is assigned role: 'ADMIN'
 * 5. Strictly preserves all real registered user accounts and their data
 */

import fs from 'fs';
import path from 'path';

const DATA_FILE = path.resolve(__dirname, '../../swar-data.json');
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();

const DEMO_USERNAMES = new Set([
  'ishaan_vocal',
  'ananya_strings',
  'devraj_beats',
  'tara_songwriter',
  'marcus_keys',
  'jennie'
]);

const DEMO_EMAILS = new Set([
  'ishaan.verma@swar.music',
  'ananya.iyer@swar.music',
  'devraj.gill@swar.music',
  'tara.sen@swar.music',
  'marcus.sterling@swar.music',
  'jennie@gmail.com'
]);

export function runCleanup() {
  if (!fs.existsSync(DATA_FILE)) {
    console.error(`[Cleanup] Error: Database file not found at ${DATA_FILE}`);
    process.exit(1);
  }

  // 1. Read existing data
  const rawData = fs.readFileSync(DATA_FILE, 'utf-8');
  const data = JSON.parse(rawData);

  // 2. Create timestamped backup file
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = `${DATA_FILE}.bak.${timestamp}`;
  fs.writeFileSync(backupFile, rawData, 'utf-8');
  console.log(`[Cleanup] ✅ Safety backup created at: ${backupFile}`);

  const initialUsersCount = data.users?.length || 0;
  const initialProfilesCount = data.profiles?.length || 0;

  // 3. Find demo user IDs
  const demoUserIds = new Set<string>();

  (data.users || []).forEach((u: any) => {
    const isDemoId = typeof u.id === 'string' && u.id.startsWith('user-') && !u.id.match(/^user-\d+$/);
    const isDemoUsername = DEMO_USERNAMES.has(u.username);
    const isDemoEmail = DEMO_EMAILS.has(u.email);
    const isDemoFlag = u.isDemoAccount === true;

    // Check if fake user
    if (isDemoId || isDemoUsername || isDemoEmail || isDemoFlag) {
      // Never delete admin owner
      if (ADMIN_EMAIL && u.email?.toLowerCase() !== ADMIN_EMAIL) {
        demoUserIds.add(u.id);
      } else if (!ADMIN_EMAIL) {
        demoUserIds.add(u.id);
      }
    }
  });

  console.log(`[Cleanup] Identified ${demoUserIds.size} demo user IDs to remove:`, Array.from(demoUserIds));

  // 4. Filter users & profiles
  const remainingUsers = (data.users || []).filter((u: any) => !demoUserIds.has(u.id));
  const remainingProfiles = (data.profiles || []).filter((p: any) => !demoUserIds.has(p.userId) && !demoUserIds.has(p.id));

  // 5. Promote or seed Admin/Owner account
  let adminFound = false;
  if (ADMIN_EMAIL) {
    remainingUsers.forEach((u: any) => {
      if (u.email?.toLowerCase() === ADMIN_EMAIL) {
        u.role = 'ADMIN';
        adminFound = true;
        console.log(`[Cleanup] 👑 Assigned role 'ADMIN' to platform owner account: ${u.email} (${u.username})`);
      }
    });

    if (!adminFound) {
      console.log(`[Cleanup] Notice: Admin user with email ${ADMIN_EMAIL} was not found in users. Will be assigned upon login/signup.`);
    }
  }

  // 6. Filter follows, favourites, collaboration requests, notifications
  const remainingFollows = (data.follows || []).filter(
    (f: any) => !demoUserIds.has(f.followerId) && !demoUserIds.has(f.followingId)
  );

  const remainingFavourites = (data.favourites || []).filter(
    (fav: any) => !demoUserIds.has(fav.userId) && !demoUserIds.has(fav.musicianId)
  );

  const remainingCollabs = (data.collaborationRequests || []).filter(
    (cr: any) => !demoUserIds.has(cr.senderId) && !demoUserIds.has(cr.recipientId)
  );

  const remainingNotifications = (data.notifications || []).filter(
    (n: any) => !demoUserIds.has(n.userId)
  );

  // 7. Write cleaned state
  data.users = remainingUsers;
  data.profiles = remainingProfiles;
  data.follows = remainingFollows;
  data.favourites = remainingFavourites;
  data.collaborationRequests = remainingCollabs;
  data.notifications = remainingNotifications;

  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');

  console.log('\n[Cleanup Summary]');
  console.log(`- Users: ${initialUsersCount} -> ${remainingUsers.length} (Removed ${initialUsersCount - remainingUsers.length})`);
  console.log(`- Profiles: ${initialProfilesCount} -> ${remainingProfiles.length} (Removed ${initialProfilesCount - remainingProfiles.length})`);
  console.log(`- Remaining real users:`, remainingUsers.map((u: any) => `${u.fullName} (@${u.username}) [${u.role}]`));
  console.log('✅ Cleanup completed successfully.');
}

if (require.main === module) {
  runCleanup();
}
