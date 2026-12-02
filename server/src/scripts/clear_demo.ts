import { EnvironmentConfig } from '../config/env';
import { db } from '../db/database';

function runClear() {
  console.log('🧹 SWAR Demo Data Purge Tool\n');

  try {
    EnvironmentConfig.assertDemoAllowed('Demo data clearing');
  } catch (err: any) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }

  const result = db.clearDemoData();
  const stats = db.getDatabaseStats();

  console.log(`✅ Successfully purged demo accounts:`);
  console.log(`   - Purged Users: ${result.removedUsers}`);
  console.log(`   - Purged Profiles: ${result.removedProfiles}`);
  console.log(`   - Genuine Real Users Preserved: ${stats.realUsers}`);
  console.log(`\n📊 Current Database Status:`);
  console.log(`   - Total Users: ${stats.totalUsers} (${stats.realUsers} real, ${stats.demoUsers} demo)`);
  console.log(`   - Total Profiles: ${stats.totalProfiles} (${stats.realProfiles} real, ${stats.demoProfiles} demo)`);
}

runClear();
