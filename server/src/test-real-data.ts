import assert from 'assert';
import path from 'path';
import fs from 'fs';
import { db } from './db/database';
import { EnvironmentConfig } from './config/env';

async function runRealDataVerification() {
  console.log('🧪 Starting SWAR Real Musician Data & Production Safety Verification...\n');

  // Clean test accounts before starting
  const currentRaw = fs.readFileSync(path.resolve(__dirname, '../swar-data.json'), 'utf-8');
  const parsed = JSON.parse(currentRaw);
  parsed.users = (parsed.users || []).filter((u: any) => !u.isDemoAccount && u.username !== 'tanya_sufi' && u.username !== 'arjun_grooves');
  parsed.profiles = (parsed.profiles || []).filter((p: any) => !p.isDemoAccount && p.username !== 'tanya_sufi' && p.username !== 'arjun_grooves');
  fs.writeFileSync(
    path.resolve(__dirname, '../swar-data.json'),
    JSON.stringify(parsed, null, 2),
    'utf-8'
  );

  // Force re-load
  (db as any).state = (db as any).loadData();

  // Test 1: Empty Production Database Verification (0 Demo Accounts)
  console.log('Test 1: Clean Production Database Verification');
  process.env.NODE_ENV = 'production';
  assert.strictEqual(EnvironmentConfig.isProduction(), true, 'Must report isProduction = true');
  assert.strictEqual(EnvironmentConfig.isDemoAllowed(), false, 'Must report isDemoAllowed = false in production');

  const initialStats = db.getDatabaseStats();
  console.log(`  Initial database stats: ${JSON.stringify(initialStats)}`);
  assert.strictEqual(initialStats.demoUsers, 0, 'Demo users must be 0 in production');

  const initialDiscovery = db.getMusicians({});
  assert.strictEqual(initialDiscovery.total, initialStats.realProfiles, 'Production discovery must report genuine musicians count');
  assert.ok(initialDiscovery.profiles.every((p: any) => !p.isDemoAccount), 'No demo profiles should be returned');
  console.log(`  ✓ Production database honestly reports ${initialDiscovery.total} genuine registered musicians (0 demo accounts, no fake fallbacks)`);

  // Test 2: Fail-Closed Protection for Demo Seeding and Switching in Production
  console.log('\nTest 2: Fail-Closed Production Guardrails');
  try {
    EnvironmentConfig.assertDemoAllowed('Demo data seeding');
    assert.fail('Should have thrown in production');
  } catch (err: any) {
    assert.ok(err.message.includes('forbidden in production'), 'Must forbid demo operations in production');
    console.log(`  ✓ Blocked demo operation in production: "${err.message}"`);
  }

  // Test 3: Genuine User Registration Pipeline
  console.log('\nTest 3: Genuine Real Musician Registration');
  const realUserData = {
    id: `real-user-${Date.now()}`,
    email: 'tanya.singer@gmail.com',
    fullName: 'Tanya Sengupta',
    username: 'tanya_sufi',
    role: 'USER' as const,
    country: 'India',
    city: 'Kolkata',
    avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2',
    createdAt: new Date().toISOString()
  };

  const { user: registeredUser, profile: registeredProfile } = db.createUser(realUserData, {
    primaryProfession: 'Singer & Vocalist',
    professions: ['Singer & Vocalist', 'Songwriter'],
    genres: ['Sufi', 'Indie Folk'],
    skills: ['Lead Vocals', 'Classical Alaap', 'Harmonium'],
    bio: 'Independent vocalist blending Bengali folk with contemporary Sufi compositions.',
    city: 'Kolkata',
    country: 'India',
    languages: ['Bengali', 'Hindi', 'English'],
    experienceLevel: 'ADVANCED',
    yearsOfExperience: 6
  });

  assert.strictEqual(registeredUser.isDemoAccount, false, 'User must not be marked as demo account');
  assert.strictEqual(registeredProfile.isDemoAccount, false, 'Profile must not be marked as demo account');
  assert.strictEqual(registeredProfile.followersCount, 0, 'Initial followers must be exactly 0 (no fake numbers)');
  assert.strictEqual(registeredProfile.followingCount, 0, 'Initial following must be exactly 0');
  assert.strictEqual(registeredProfile.completedCollaborationsCount, 0, 'Completed collabs must be 0');
  console.log('  ✓ Real musician registered with zero fabricated metrics (followers: 0, demo: false)');

  // Register a second real musician to test collaborations & favourites
  const secondUserData = {
    id: `real-user-${Date.now()}-2`,
    email: 'arjun.drums@gmail.com',
    fullName: 'Arjun Nambiar',
    username: 'arjun_grooves',
    role: 'USER' as const,
    country: 'India',
    city: 'Bengaluru',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d',
    createdAt: new Date().toISOString()
  };

  const { profile: secondProfile } = db.createUser(secondUserData, {
    primaryProfession: 'Drummer & Percussionist',
    genres: ['Fusion', 'Rock'],
    skills: ['Drums', 'Mridangam'],
    city: 'Bengaluru',
    country: 'India',
    languages: ['Malayalam', 'English', 'Hindi']
  });

  const updatedStats = db.getDatabaseStats();
  assert.strictEqual(updatedStats.realUsers, initialStats.realUsers + 2, 'Should increment real users by 2');
  assert.strictEqual(updatedStats.demoUsers, 0, 'Should have 0 demo users in production');
  console.log(`  ✓ Database stats accurately reflect genuine accounts: ${updatedStats.realUsers} real, ${updatedStats.demoUsers} demo`);

  // Test 4: Real Musician Discovery, Filtering & Honest Counts
  console.log('\nTest 4: Real Musician Discovery & Search');
  const allRealDiscovery = db.getMusicians({});
  assert.strictEqual(allRealDiscovery.total, initialStats.realProfiles + 2, 'Discovery count must match real database records');
  assert.ok(allRealDiscovery.profiles.some(p => p.username === 'tanya_sufi'), 'tanya_sufi should be in discovery');
  console.log(`  ✓ Discovery returns only genuine database-backed profiles (Total: ${allRealDiscovery.total})`);

  // Search by keyword
  const searchSufi = db.getMusicians({ query: 'sufi' });
  assert.ok(searchSufi.total >= 1 && searchSufi.profiles.some(p => p.username === 'tanya_sufi'), 'Search for "sufi" should match Tanya Sengupta');
  console.log('  ✓ Search correctly identifies registered artist by genre / bio keyword');

  // Filter by profession
  const drumFilter = db.getMusicians({ profession: 'Drummer & Percussionist' });
  assert.ok(drumFilter.total >= 1 && drumFilter.profiles.some(p => p.username === 'arjun_grooves'), 'Profession filter returns matching registered musician');
  console.log('  ✓ Profession filter returns matching registered musician');

  // Filter by non-existent criteria returns honest 0 count
  const nonExistentFilter = db.getMusicians({ location: 'Tokyo' });
  assert.strictEqual(nonExistentFilter.total, 0, 'Non-matching filter must return 0 count');
  assert.strictEqual(nonExistentFilter.profiles.length, 0);
  console.log('  ✓ Non-matching filter honestly returns 0 results with no fake fill-ins');

  // Test 5: Dynamic Filter Options Derivation
  console.log('\nTest 5: Filter Options Derived Exclusively from Real Profiles');
  const filterOptions = db.getAvailableFilterOptions();
  console.log(`  Locations in filter: ${JSON.stringify(filterOptions.locations)}`);
  console.log(`  Languages in filter: ${JSON.stringify(filterOptions.languages)}`);
  assert.ok(filterOptions.locations.includes('Kolkata'), 'Should include Kolkata from registered artist');
  assert.ok(filterOptions.locations.includes('Bengaluru'), 'Should include Bengaluru from registered artist');
  assert.ok(!filterOptions.locations.includes('Singapore'), 'Should NOT include Singapore from demo accounts');
  console.log('  ✓ Dynamic filter options populated strictly from genuine registered artists');

  // Test 6: Favourite & Follow Real User Interactions
  console.log('\nTest 6: Genuine Follow & Favourite Persistence');
  const favResult = db.toggleFavourite(registeredUser.id, secondUserData.id);
  assert.strictEqual(favResult.isFavourited, true);

  const tanyaFavs = db.getUserFavourites(registeredUser.id);
  assert.strictEqual(tanyaFavs.length, 1);
  assert.strictEqual(tanyaFavs[0].username, 'arjun_grooves');
  console.log('  ✓ Favourites persist accurately for real user accounts');

  const followResult = db.toggleFollow(registeredUser.id, secondUserData.id);
  assert.strictEqual(followResult.isFollowing, true);
  assert.strictEqual(followResult.newFollowerCount, 1);

  const updatedArjun = db.getMusicianById(secondUserData.id);
  assert.strictEqual(updatedArjun?.followersCount, 1);
  console.log('  ✓ Follow count updates genuinely based on real user actions (0 -> 1)');

  // Test 7: Controlled Development Seeding & Purging in Development Mode
  console.log('\nTest 7: Controlled Dev Demo Seeding & Isolation');
  process.env.NODE_ENV = 'development';
  process.env.SWAR_ALLOW_DEMO = 'true';
  assert.strictEqual(EnvironmentConfig.isProduction(), false);
  assert.strictEqual(EnvironmentConfig.isDemoAllowed(), true);

  const seedResult = db.seedDemoData();
  console.log(`  Seeded in dev mode: ${seedResult.seededUsers} users`);
  assert.strictEqual(seedResult.seededUsers, 12, 'Should seed 12 fixture personas in dev');

  const devStats = db.getDatabaseStats();
  assert.strictEqual(devStats.realUsers, initialStats.realUsers + 2, 'Real users must be untouched');
  assert.strictEqual(devStats.demoUsers, 12, 'Demo users should be 12');
  console.log(`  ✓ Real users strictly preserved during dev seeding: ${devStats.realUsers} real, ${devStats.demoUsers} demo`);

  // Purge demo accounts in development
  const clearResult = db.clearDemoData();
  console.log(`  Purged in dev mode: ${clearResult.removedUsers} demo users`);
  assert.strictEqual(clearResult.removedUsers, 12);

  const postPurgeStats = db.getDatabaseStats();
  assert.strictEqual(postPurgeStats.realUsers, initialStats.realUsers + 2, 'Real users must remain intact after demo purge');
  assert.strictEqual(postPurgeStats.demoUsers, 0, 'Demo users must be 0 after purge');
  console.log('  ✓ Demo purge cleanly removed demo accounts without touching real users');

  // Test 8: Clean Production Reset (Remove only test accounts tanya_sufi and arjun_grooves)
  console.log('\nTest 8: Clean Production Reset');
  process.env.NODE_ENV = 'production';
  const cleanData = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../swar-data.json'), 'utf-8'));
  cleanData.users = cleanData.users.filter((u: any) => u.username !== 'tanya_sufi' && u.username !== 'arjun_grooves' && !u.isDemoAccount);
  cleanData.profiles = cleanData.profiles.filter((p: any) => p.username !== 'tanya_sufi' && p.username !== 'arjun_grooves' && !p.isDemoAccount);
  fs.writeFileSync(
    path.resolve(__dirname, '../swar-data.json'),
    JSON.stringify(cleanData, null, 2),
    'utf-8'
  );

  console.log('\n🎉 ALL REAL USER DATA & PRODUCTION SAFETY TESTS PASSED! (8/8)');
}

runRealDataVerification().catch((err) => {
  console.error('❌ Verification Failure:', err);
  process.exit(1);
});
