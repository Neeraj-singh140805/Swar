import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { prisma } from '../db/prisma';
import { hasPostgresUrl, PostgresDirectoryStore } from '../db/postgresDirectory';
import { CollaborationRequest, MusicianProfile, User } from '../../../shared/types';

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

  const users: User[] = (parsed.users || []).filter((u: any) => !u.isDemoAccount);
  const profiles: MusicianProfile[] = (parsed.profiles || []).filter((p: any) => !p.isDemoAccount);
  const follows: Array<{ followerId: string; followingId: string }> = parsed.follows || [];
  const favourites: Array<{ userId: string; musicianId: string }> = parsed.favourites || [];
  const collabRequests: CollaborationRequest[] = parsed.collabRequests || [];

  const migratedUserIds = new Set<string>();
  let profileCount = 0;

  for (const user of users) {
    const profile = profiles.find((p) => p.userId === user.id);
    if (!profile) continue;
    await PostgresDirectoryStore.upsertUserAndProfile(user, profile);
    migratedUserIds.add(user.id);
    profileCount++;
  }

  let followCount = 0;
  for (const f of follows) {
    if (!migratedUserIds.has(f.followerId) || !migratedUserIds.has(f.followingId)) continue;
    await prisma.follow.upsert({
      where: { followerId_followingId: { followerId: f.followerId, followingId: f.followingId } },
      update: {},
      create: { followerId: f.followerId, followingId: f.followingId }
    });
    followCount++;
  }

  let favCount = 0;
  for (const fav of favourites) {
    if (!migratedUserIds.has(fav.userId) || !migratedUserIds.has(fav.musicianId)) continue;
    await prisma.favouritedMusician.upsert({
      where: { userId_musicianId: { userId: fav.userId, musicianId: fav.musicianId } },
      update: {},
      create: { userId: fav.userId, musicianId: fav.musicianId }
    });
    favCount++;
  }

  let collabCount = 0;
  for (const req of collabRequests) {
    if (!migratedUserIds.has(req.senderId) || !migratedUserIds.has(req.recipientId)) continue;
    const exists = await prisma.collaborationRequest.findUnique({ where: { id: req.id } });
    if (!exists) {
      await PostgresDirectoryStore.createCollabRequest(req);
      collabCount++;
    }
  }

  console.log('✅ PostgreSQL directory migration complete:', {
    users: migratedUserIds.size,
    profiles: profileCount,
    follows: followCount,
    favourites: favCount,
    collabRequests: collabCount
  });
}

main()
  .catch((err) => {
    console.error('❌ Migration failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
