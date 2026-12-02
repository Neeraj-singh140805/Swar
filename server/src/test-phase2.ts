import { db } from './db/database';

console.log('======================================================');
console.log('🧪 RUNNING COMPREHENSIVE PHASE 2 VERIFICATION SUITE');
console.log('======================================================');

let passedTests = 0;
let totalTests = 0;

function assert(condition: boolean, desc: string) {
  totalTests++;
  if (condition) {
    console.log(`✅ [PASS] ${desc}`);
    passedTests++;
  } else {
    console.error(`❌ [FAIL] ${desc}`);
    process.exitCode = 1;
  }
}

// 1. Initial Seeding Verification
const all = db.getMusicians({});
assert(all.total >= 12, `Database properly initialized with at least 12 musicians (found ${all.total})`);

// 2. Search by Query (Hindustani / Classical)
const searchResult = db.getMusicians({ query: 'Kirana' });
assert(searchResult.total >= 1 && searchResult.profiles[0].username === 'aarav_vocalist', 'Search by query "Kirana" returns Aarav Sharma');

// 3. Filter by Profession
const vocalists = db.getMusicians({ profession: 'Singer & Vocalist' });
assert(vocalists.total >= 2, `Filter by profession "Singer & Vocalist" returns at least 2 vocalists (found ${vocalists.total})`);

const producers = db.getMusicians({ profession: 'Music Producer' });
assert(producers.total >= 2, `Filter by profession "Music Producer" returns producers (found ${producers.total})`);

// 4. Filter by Music Genre
const sufiArtists = db.getMusicians({ genre: 'Sufi' });
assert(sufiArtists.total >= 2, `Filter by genre "Sufi" returns Sufi musicians (found ${sufiArtists.total})`);

// 5. Filter by Experience
const masters = db.getMusicians({ experience: 'MASTER' });
assert(masters.total >= 3, `Filter by experience level "MASTER" returns master musicians (found ${masters.total})`);

// 6. Filter by Availability
const availableNow = db.getMusicians({ availability: 'AVAILABLE' });
assert(availableNow.total >= 5, `Filter by availability "AVAILABLE" returns available artists (found ${availableNow.total})`);

// 7. Filter by Remote Only
const remoteOnly = db.getMusicians({ remoteOnly: true });
assert(remoteOnly.total >= 12, 'Seeded artists support remote collaboration');

// 8. Sorting by Followers
const sortedFollowers = db.getMusicians({ sortBy: 'followers' });
assert(
  sortedFollowers.profiles[0].followersCount >= sortedFollowers.profiles[1].followersCount,
  `Sort by followers orders descending (${sortedFollowers.profiles[0].followersCount} >= ${sortedFollowers.profiles[1].followersCount})`
);

// 9. Artist Detail Retrieval
const aarav = db.getMusicianByUsername('aarav_vocalist');
assert(aarav !== null && aarav.fullName === 'Aarav Sharma', 'Retrieve musician by username "aarav_vocalist"');
assert(aarav?.portfolio.length === 3, `Aarav has 3 portfolio items (found ${aarav?.portfolio.length})`);
assert(aarav?.portfolio[0].type === 'AUDIO', 'Featured portfolio item is playable audio');
assert(aarav?.collaborationPreferences?.seekingProfessions.length! > 0, 'Artist has defined collaboration preferences');

// 10. Follow / Unfollow System
const initialFollowers = aarav!.followersCount;
const followRes1 = db.toggleFollow('user-elena', 'user-aarav');
assert(followRes1.isFollowing === true, 'Elena followed Aarav successfully');
assert(followRes1.newFollowerCount === initialFollowers + 1, `Follower count incremented to ${initialFollowers + 1}`);

const followRes2 = db.toggleFollow('user-elena', 'user-aarav');
assert(followRes2.isFollowing === false, 'Elena unfollowed Aarav successfully');
assert(followRes2.newFollowerCount === initialFollowers, `Follower count decremented back to ${initialFollowers}`);

// 11. Self-follow prevention
let selfFollowBlocked = false;
try {
  db.toggleFollow('user-aarav', 'user-aarav');
} catch (e) {
  selfFollowBlocked = true;
}
assert(selfFollowBlocked, 'System correctly blocks self-following');

// 12. Favourite / Bookmark System
const favRes1 = db.toggleFavourite('user-aarav', 'user-elena');
assert(favRes1.isFavourited === true, 'Aarav favourited Elena');
const favsList = db.getUserFavourites('user-aarav');
assert(favsList.some(p => p.username === 'elena_strings'), 'Elena appears in Aarav favourites list');

const favRes2 = db.toggleFavourite('user-aarav', 'user-elena');
assert(favRes2.isFavourited === false, 'Aarav removed Elena from favourites');

// 13. Collaboration Request Creation & Flow
const newReq = db.createCollabRequest({
  senderId: 'user-kabir',
  recipientId: 'user-rohan',
  projectTitle: 'Dusk Over Sahyadri',
  projectConcept: 'An evocative acoustic indie composition combining DADGAD guitar with Hindi lyrics.',
  targetGenre: 'Indie Folk',
  roleRequested: 'Acoustic Guitarist',
  collaborationType: 'REMOTE',
  referenceLink: 'https://soundcloud.com/demo/sahyadri',
  timeline: '2 weeks',
  compensationType: 'ROYALTY_SPLIT',
  budget: '50/50 master split on streaming royalties',
  deadline: '2026-12-15',
  expectedContribution: 'Lead acoustic picking and backing rhythmic layer in DADGAD',
  attachments: [{ name: 'Acoustic scratch idea.mp3', url: 'https://swar.audio/scratch.mp3' }]
});
assert(newReq.status === 'PENDING', 'New collaboration request created with PENDING status');
assert(newReq.projectTitle === 'Dusk Over Sahyadri', 'Project title matches proposal');
assert(newReq.compensationType === 'ROYALTY_SPLIT', 'Compensation type correctly stored');
assert(newReq.budget === '50/50 master split on streaming royalties', 'Budget details correctly stored');
assert(newReq.attachments?.length === 1, 'Attachments correctly saved in request');

// 14. Check Collaboration Requests Retrieval
const kabirRequests = db.getCollabRequests('user-kabir');
assert(kabirRequests.sent.some(r => r.id === newReq.id), 'Sent request appears in sender requests list');

const rohanRequests = db.getCollabRequests('user-rohan');
assert(rohanRequests.received.some(r => r.id === newReq.id), 'Received request appears in recipient requests list');

// 15. Accept Collaboration Request
const acceptedReq = db.updateCollabRequestStatus(newReq.id, 'user-rohan', 'ACCEPTED', 'Excited to record the guitar stems!');
assert(acceptedReq.status === 'ACCEPTED', 'Recipient accepted collaboration request');
assert(acceptedReq.responseMessage === 'Excited to record the guitar stems!', 'Response message recorded');

// 16. Verify Duplicate Pending Request Prevention
let dupBlocked = false;
try {
  db.createCollabRequest({
    senderId: 'user-kabir',
    recipientId: 'user-aarav', // existing pending request already exists in seed
    projectTitle: 'Duplicate Check',
    projectConcept: 'Should fail',
    targetGenre: 'Indie',
    roleRequested: 'Vocalist',
    collaborationType: 'REMOTE'
  });
} catch (e) {
  dupBlocked = true;
}
assert(dupBlocked, 'System correctly blocks duplicate pending collaboration requests between same artists');

// 17. Reporting System
const report = db.createReport('user-maya', 'user-aarav', 'Test moderation reporting function');
assert(report.id.startsWith('report-'), 'Moderation report filed successfully');

// 18. Authenticity Flags & Portfolio Diversity
assert(aarav?.isDemoAccount === true, 'Aarav is marked with isDemoAccount: true');
assert(aarav?.isVerified === true, 'Aarav has authentic isVerified: true status');

const kabir = db.getMusicianByUsername('kabir_lyrics');
assert(kabir?.portfolio.some(p => p.type === 'LYRICS' && !!p.lyricsText), 'Kabir has formatted lyrics & poetry in portfolio');

const maya = db.getMusicianByUsername('mayachen_producer');
assert(maya?.portfolio.some(p => p.type === 'PRODUCTION' && p.stemsIncluded), 'Maya has production pack with multitrack stems in portfolio');

// 19. Available Filter Options
const filterOptions = db.getAvailableFilterOptions();
assert(filterOptions.locations.length >= 5, `Dynamic locations populated (${filterOptions.locations.length} found)`);
assert(filterOptions.languages.length >= 5, `Dynamic languages populated (${filterOptions.languages.length} found)`);

// 20. Location & Language Filtering
const mumbaiArtists = db.getMusicians({ location: 'Mumbai' });
assert(mumbaiArtists.total >= 1 && mumbaiArtists.profiles.some(p => p.city === 'Mumbai'), 'Filtering by location Mumbai returns artists');

const hindiArtists = db.getMusicians({ language: 'Hindi' });
assert(hindiArtists.total >= 1 && hindiArtists.profiles.some(p => p.languages.includes('Hindi')), 'Filtering by language Hindi returns artists');

// 21. Notification System
const rohanNotifications = db.getNotifications('user-rohan');
assert(rohanNotifications.notifications.length > 0, `Rohan received notifications (${rohanNotifications.notifications.length} found)`);

const kabirNotifications = db.getNotifications('user-kabir');
assert(
  kabirNotifications.notifications.some(n => n.type === 'COLLAB_ACCEPTED'),
  'Kabir received COLLAB_ACCEPTED notification when Rohan accepted proposal'
);

const unreadNotif = kabirNotifications.notifications.find(n => !n.read);
if (unreadNotif) {
  const readRes = db.markNotificationRead(unreadNotif.id, 'user-kabir');
  assert(readRes === true, 'Notification marked as read successfully');
}
db.markAllNotificationsRead('user-kabir');
const allRead = db.getNotifications('user-kabir').notifications.every(n => n.read);
assert(allRead === true, 'All notifications marked read successfully');

console.log('======================================================');
console.log(`🎉 TEST SUMMARY: ${passedTests} / ${totalTests} TESTS PASSED`);
console.log('======================================================');

if (passedTests === totalTests) {
  console.log('✨ All Phase 2 specifications verified successfully!');
  process.exit(0);
} else {
  process.exit(1);
}
