import { EnvironmentConfig } from '../config/env';
import { db } from '../db/database';

function runSeed() {
  console.log('🌱 SWAR Controlled Demo Seeding Tool\n');

  try {
    EnvironmentConfig.assertDemoAllowed('Demo data seeding');
  } catch (err: any) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }

  const result = db.seedDemoData();
  const stats = db.getDatabaseStats();

  console.log(`✅ Successfully seeded demo personas:`);
  console.log(`   - Seeded Users: ${result.seededUsers}`);
  console.log(`   - Seeded Profiles: ${result.seededProfiles}`);
  console.log(`\n📊 Current Database Status:`);
  console.log(`   - Total Users: ${stats.totalUsers} (${stats.realUsers} real, ${stats.demoUsers} demo)`);
  console.log(`   - Total Profiles: ${stats.totalProfiles} (${stats.realProfiles} real, ${stats.demoProfiles} demo)`);
}

runSeed();
