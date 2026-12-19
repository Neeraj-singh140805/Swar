import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { prisma } from '../db/prisma';
import { hasPostgresUrl } from '../db/postgresDirectory';
import { executeJsonMigration, validateMigrationPayload } from '../db/migrationService';

async function main() {
  if (!hasPostgresUrl()) {
    console.error('❌ DATABASE_URL must be set to a PostgreSQL connection string before running migration.');
    process.exit(1);
  }

  const jsonPath = process.env.SWAR_DATA_FILE
    ? path.resolve(process.env.SWAR_DATA_FILE)
    : path.resolve(__dirname, '../../swar-data.json');

  if (!fs.existsSync(jsonPath)) {
    console.error(`❌ Source JSON file not found at ${jsonPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const parsed = JSON.parse(raw);

  // Run full pre-flight validation before starting transaction
  const validation = validateMigrationPayload(parsed);
  for (const warning of validation.warnings) {
    console.warn(`⚠️  ${warning}`);
  }
  if (!validation.valid) {
    console.error('❌ Pre-flight validation failed. Zero database writes performed:');
    for (const err of validation.errors) {
      console.error(`   - ${err}`);
    }
    process.exit(1);
  }

  if (process.argv.includes('--dry-run')) {
    console.log('✅ Dry-run validation passed (zero database writes performed):', {
      users: validation.plan.userProfiles.length,
      profiles: validation.plan.userProfiles.length,
      follows: validation.plan.follows.length,
      favourites: validation.plan.favourites.length,
      collabRequests: validation.plan.collabRequests.length,
      notifications: validation.plan.notifications.length,
      skippedOrphanedFollows: validation.plan.skippedOrphanedFollows,
      skippedOrphanedFavourites: validation.plan.skippedOrphanedFavourites,
      skippedOrphanedNotifications: validation.plan.skippedOrphanedNotifications,
      normalizedSlugs: validation.plan.normalizedSlugs
    });
    return;
  }

  const summary = await executeJsonMigration(parsed);
  console.log('✅ Atomic PostgreSQL migration complete:', summary);
}

main()
  .catch((err) => {
    console.error('❌ Migration aborted cleanly (transaction rolled back):', err?.message || err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
