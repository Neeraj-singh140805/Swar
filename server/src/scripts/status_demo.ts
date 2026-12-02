import { EnvironmentConfig } from '../config/env';
import { db } from '../db/database';

function runStatus() {
  console.log('📊 SWAR Database & Environment Audit\n');
  console.log(`- Production Mode (NODE_ENV=production): ${EnvironmentConfig.isProduction() ? 'YES (Strict Production)' : 'NO (Development/Staging)'}`);
  console.log(`- Demo Accounts Allowed: ${EnvironmentConfig.isDemoAllowed() ? 'YES' : 'NO (Fail-Closed)'}`);

  const stats = db.getDatabaseStats();
  console.log('\nUser & Profile Records:');
  console.log(`  - Real Registered Users: ${stats.realUsers}`);
  console.log(`  - Demo Accounts: ${stats.demoUsers}`);
  console.log(`  - Total Users: ${stats.totalUsers}`);
  console.log(`  - Real Musician Profiles: ${stats.realProfiles}`);
  console.log(`  - Demo Profiles: ${stats.demoProfiles}`);
  console.log(`  - Total Profiles: ${stats.totalProfiles}`);

  const discovery = db.getMusicians({});
  console.log(`\nDiscoverability Query Result:`);
  console.log(`  - Active Discoverable Musicians: ${discovery.total}`);
}

runStatus();
