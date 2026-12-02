import http from 'http';

const BASE_URL = 'http://127.0.0.1:5001';

function makeRequest(
  method: string, 
  path: string, 
  body?: any, 
  headers: Record<string, string> = {}
): Promise<{ status: number; body: any; headers: http.IncomingHttpHeaders }> {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers
    };

    const payload = body ? JSON.stringify(body) : undefined;
    if (payload) {
      reqHeaders['Content-Length'] = Buffer.byteLength(payload).toString();
    }

    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname + url.search,
        method,
        headers: reqHeaders
      },
      (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const parsed = data ? JSON.parse(data) : {};
            resolve({ status: res.statusCode || 500, body: parsed, headers: res.headers });
          } catch {
            resolve({ status: res.statusCode || 500, body: data, headers: res.headers });
          }
        });
      }
    );

    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function assert(condition: boolean, msg: string) {
  if (!condition) {
    console.error(`❌ ASSERTION FAILED: ${msg}`);
    throw new Error(msg);
  } else {
    console.log(`  ✓ ${msg}`);
  }
}

async function run() {
  console.log('====================================================');
  console.log('🧪 SWAR AI DAILY CONTENT ENGINE END-TO-END VERIFICATION');
  console.log('====================================================');

  // TEST 1: GET /api/daily/today (Guest / Non-authenticated)
  console.log('\n[1/8] Testing GET /api/daily/today?genre=Hindustani as Guest...');
  const todayRes = await makeRequest('GET', '/api/daily/today?genre=Hindustani');
  assert(todayRes.status === 200, 'GET /api/daily/today returns 200 OK');
  assert(todayRes.body.success === true, 'Response success is true');
  const dailyData = todayRes.body.data;
  assert(dailyData.genre === 'Hindustani', 'Genre is Hindustani');
  assert(!!dailyData.quiz, 'Daily quiz is present');
  assert(dailyData.quiz.questions.length === 5, 'Quiz contains exactly 5 questions');

  // CRITICAL SECURITY CHECK: Ensure correctAnswerIndex is stripped
  const hasLeakedAnswer = dailyData.quiz.questions.some((q: any) => typeof q.correctAnswerIndex !== 'undefined');
  assert(!hasLeakedAnswer, 'CRITICAL: correctAnswerIndex is strictly stripped from guest response');

  assert(!!dailyData.challenge, 'Daily Micro-Challenge is present');
  assert(!!dailyData.challenge.title, `Challenge title: "${dailyData.challenge.title}"`);
  assert(!!dailyData.challenge.constraints, 'Challenge constraints defined');
  const quizId = dailyData.quiz.id;
  const challengeId = dailyData.challenge.id;

  // TEST 2: User Sign Up with Genre Preferences
  console.log('\n[2/8] Testing User Registration with Genre Preferences...');
  const rand1 = Math.random().toString(36).slice(2, 6);
  const user1Email = `swar_test_${Date.now()}_${rand1}@test.com`;
  const user1Username = `art_${Date.now().toString().slice(-6)}_${rand1}`;
  const registerRes = await makeRequest('POST', '/api/auth/register', {
    email: user1Email,
    password: 'Password123!',
    fullName: 'Ravi Shankar Junior',
    username: user1Username,
    country: 'India',
    city: 'Varanasi',
    primaryProfession: 'Sitarist',
    favoriteGenres: ['Hindustani', 'Carnatic', 'Classical fusion']
  });

  assert(registerRes.status === 201, 'User registration returned 201 Created');
  const user1Token = registerRes.body.data.token;
  const user1 = registerRes.body.data.user;
  assert(!!user1Token, 'User 1 received JWT token');
  assert(Array.isArray(user1.favoriteGenres) && user1.favoriteGenres.includes('Hindustani'), 'User 1 favoriteGenres saved');

  // Verify /api/auth/me
  const meRes = await makeRequest('GET', '/api/auth/me', undefined, {
    'Authorization': `Bearer ${user1Token}`
  });
  assert(meRes.status === 200, 'GET /api/auth/me returned 200 OK');
  assert(meRes.body.data.user.favoriteGenres.length === 3, 'Favorite genres preserved on session restore');

  // TEST 3: Quiz Submission & Server-Side Verification
  console.log('\n[3/8] Testing Daily Quiz Submission & Server Verification...');
  // Submit answers: pick option 0 for all questions
  const answers: Record<string, number> = {};
  dailyData.quiz.questions.forEach((q: any) => {
    answers[q.id] = 0;
  });

  const attemptRes = await makeRequest('POST', `/api/daily/quiz/${quizId}/attempt`, {
    genre: 'Hindustani',
    answers
  }, {
    'Authorization': `Bearer ${user1Token}`
  });

  assert(attemptRes.status === 200, 'Quiz attempt returned 200 OK');
  const attemptData = attemptRes.body.data;
  assert(typeof attemptData.score === 'number', `Score calculated: ${attemptData.score}/5`);
  assert(attemptData.pointsEarned > 0 || attemptData.score === 0, `Points earned: ${attemptData.pointsEarned}`);
  assert(!!attemptData.streak, 'User streak returned');
  assert(attemptData.streak.currentStreak === 1, `Current streak incremented to ${attemptData.streak.currentStreak}`);
  assert(attemptData.breakdown.length === 5, 'Explanations and correct answers revealed post-submission');
  assert(typeof attemptData.breakdown[0].correctAnswerIndex === 'number', 'Breakdown includes correct answer indices');

  // Test duplicate attempt prevention
  console.log('\n[4/8] Testing Duplicate Attempt Prevention...');
  const dupRes = await makeRequest('POST', `/api/daily/quiz/${quizId}/attempt`, {
    genre: 'Hindustani',
    answers
  }, {
    'Authorization': `Bearer ${user1Token}`
  });
  assert(dupRes.status === 400, 'Duplicate attempt in same UTC day blocked with 400 Bad Request');
  assert(dupRes.body.message.includes('already completed'), 'Rejection message explains daily limit');

  // TEST 4: Micro-Challenge Submission
  console.log('\n[5/8] Testing Micro-Challenge Submission & Peer Gallery...');
  const entryRes = await makeRequest('POST', `/api/daily/challenge/${challengeId}/entries`, {
    audioUrl: 'https://swar.music/samples/test-alaap.mp3',
    notes: 'Morning Bhairav alaap phrase in 16 beats'
  }, {
    'Authorization': `Bearer ${user1Token}`
  });
  assert(entryRes.status === 201, 'Micro-Challenge entry submitted with 201 Created');
  const entryId = entryRes.body.data.entry.id;
  assert(!!entryId, `Entry created: ${entryId}`);

  // Fetch gallery
  const galleryRes = await makeRequest('GET', `/api/daily/challenge/${challengeId}/entries`, undefined, {
    'Authorization': `Bearer ${user1Token}`
  });
  assert(galleryRes.status === 200, 'GET /entries returned 200 OK');
  const galleryEntries = galleryRes.body.data;
  assert(galleryEntries.some((e: any) => e.id === entryId), 'Submitted entry visible in community gallery');
  const userEntry = galleryEntries.find((e: any) => e.id === entryId);
  assert(userEntry.isOwner === true, 'Entry correctly flagged as owned by user');

  // TEST 5: Peer Voting (Prevent self-voting, allow peer vote)
  console.log('\n[6/8] Testing Peer Voting & Self-Vote Prevention...');
  // Self vote attempt
  const selfVoteRes = await makeRequest('POST', `/api/daily/entries/${entryId}/vote`, {}, {
    'Authorization': `Bearer ${user1Token}`
  });
  assert(selfVoteRes.status === 400, 'Self-voting strictly blocked with 400 Bad Request');

  // Register second user for peer voting
  const rand2 = Math.random().toString(36).slice(2, 6);
  const user2Email = `swar_voter_${Date.now()}_${rand2}@test.com`;
  const user2Username = `vote_${Date.now().toString().slice(-6)}_${rand2}`;
  const reg2Res = await makeRequest('POST', '/api/auth/register', {
    email: user2Email,
    password: 'Password123!',
    fullName: 'Ananya Roy',
    username: user2Username,
    favoriteGenres: ['Hindustani', 'Sufi']
  });
  const user2Token = reg2Res.body.data.token;

  // Second user votes
  const peerVoteRes = await makeRequest('POST', `/api/daily/entries/${entryId}/vote`, {}, {
    'Authorization': `Bearer ${user2Token}`
  });
  assert(peerVoteRes.status === 200, 'Peer vote accepted with 200 OK');
  assert(peerVoteRes.body.data.newVotesCount === 1, 'Votes count incremented to 1');

  // TEST 6: Question Inaccuracy Reporting
  console.log('\n[7/8] Testing Question Inaccuracy Reporting...');
  const firstQId = dailyData.quiz.questions[0].id;
  const reportQRes = await makeRequest('POST', '/api/daily/quiz/report-question', {
    quizId,
    questionId: firstQId,
    reason: 'The komal re note in this raga has an alternate microtonal variant in old Gharana tradition.'
  });
  assert(reportQRes.status === 200, 'Question report submitted successfully');
  assert(reportQRes.body.message.includes('quarantined'), 'Confirmation mentions quarantine for curator review');

  // TEST 7: Admin AI Content Review Queue & Governance
  console.log('\n[8/8] Testing Admin AI Content Review Queue & Security...');
  // Non-admin request blocked
  const nonAdminRes = await makeRequest('GET', '/api/admin/ai-content/queue', undefined, {
    'Authorization': `Bearer ${user1Token}`
  });
  assert(nonAdminRes.status === 401 || nonAdminRes.status === 403, 'Non-admin request blocked from admin AI queue');

  // Admin Login
  const adminLoginRes = await makeRequest('POST', '/api/admin/login', {
    adminName: 'Neeraj Singh',
    password: 'AdminPassword2026!',
    secretKey: 'SwarSpecialAdminKey2026#'
  });
  assert(adminLoginRes.status === 200, 'Admin login succeeded');
  const adminToken = adminLoginRes.body.data.token;

  // Admin access queue
  const queueRes = await makeRequest('GET', '/api/admin/ai-content/queue', undefined, {
    'x-admin-token': adminToken
  });
  assert(queueRes.status === 200, 'Admin AI queue returned 200 OK');
  assert(Array.isArray(queueRes.body.data.quizzes), 'Quizzes array present in review queue');
  assert(Array.isArray(queueRes.body.data.challenges), 'Challenges array present in review queue');
  assert(!!queueRes.body.data.settings, 'AI Settings present in queue response');

  // Admin manual generation trigger for Ghazal
  console.log('  Testing admin manual generation for Ghazal...');
  const genRes = await makeRequest('POST', '/api/admin/ai-content/generate', {
    genre: 'Ghazal',
    force: true
  }, {
    'x-admin-token': adminToken
  });
  if (genRes.status !== 200) {
    console.error('Manual generation failed with body:', genRes.body);
  }
  assert(genRes.status === 200, 'Manual generation returned 200 OK');
  assert(genRes.body.data.quiz.genre === 'Ghazal', 'Generated content is for Ghazal');

  // Admin approves quiz
  const ghazalQuizId = genRes.body.data.quiz.id;
  const approveRes = await makeRequest('POST', `/api/admin/ai-content/quiz/${ghazalQuizId}/approve`, {}, {
    'x-admin-token': adminToken
  });
  assert(approveRes.status === 200, 'Quiz approved successfully');
  assert(approveRes.body.data.status === 'APPROVED', 'Quiz status updated to APPROVED');

  // Admin checks logs
  const logsRes = await makeRequest('GET', '/api/admin/ai-content/logs', undefined, {
    'x-admin-token': adminToken
  });
  assert(logsRes.status === 200, 'Generation logs returned 200 OK');
  assert(logsRes.body.data.logs.length > 0, 'Audit log records past generations');

  // Leaderboard check
  console.log('  Testing Daily Leaderboard feed...');
  const lbRes = await makeRequest('GET', '/api/daily/leaderboard');
  assert(lbRes.status === 200, 'Daily leaderboard returned 200 OK');
  assert(Array.isArray(lbRes.body.data), 'Leaderboard is an array');
  assert(lbRes.body.data.some((u: any) => u.userId === user1.id), 'User 1 is ranked on real daily leaderboard');

  console.log('\n====================================================');
  console.log('🎉 ALL 8/8 END-TO-END VERIFICATION SUITES PASSED CLEANLY!');
  console.log('====================================================');
}

run().catch(err => {
  console.error('\n💥 VERIFICATION FAILED:', err);
  process.exit(1);
});
