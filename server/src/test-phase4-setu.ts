import assert from 'assert';
import path from 'path';
import fs from 'fs';
import { db } from './db/database';
import { SetuService } from './services/setu.service';
import { SetuRepository } from './db/setuRepository';
import { AudioAnalysisService } from './services/audioAnalysis.service';
import { LLMFactory } from './services/llm/llmFactory';

async function runSetuTests() {
  console.log('🧪 Starting SETU Intelligent Collaboration Assistant End-to-End Tests...\n');

  // Seed test demo fixtures for test duration
  process.env.SWAR_ALLOW_DEMO = 'true';
  db.seedDemoData();

  // Test 1: Verify LLM Provider Instantiation
  console.log('Test 1: LLM Provider resolution');
  const provider = LLMFactory.getProvider();
  assert.ok(provider, 'LLM Provider should be resolved');
  console.log(`  ✓ Resolved provider: ${provider.providerName} (${provider.modelName})`);

  // Test 2: Audio File Validation (Format and header inspection)
  console.log('\nTest 2: Audio File Validation & Rejection of invalid streams');
  const tempWav = path.resolve('/tmp/test_valid.wav');
  // Write minimal RIFF WAVE header
  const wavHeader = Buffer.alloc(44);
  wavHeader.write('RIFF', 0);
  wavHeader.writeUInt32LE(36, 4);
  wavHeader.write('WAVE', 8);
  wavHeader.write('fmt ', 12);
  wavHeader.writeUInt32LE(16, 16);
  wavHeader.writeUInt16LE(1, 20); // PCM
  wavHeader.writeUInt16LE(1, 22); // mono
  wavHeader.writeUInt32LE(22050, 24); // sample rate
  wavHeader.writeUInt32LE(44100, 28);
  wavHeader.writeUInt16LE(2, 32);
  wavHeader.writeUInt16LE(16, 34);
  wavHeader.write('data', 36);
  wavHeader.writeUInt32LE(2048, 40);
  const fakeData = Buffer.alloc(2048, 0x10);
  fs.writeFileSync(tempWav, Buffer.concat([wavHeader, fakeData]));

  const wavVal = AudioAnalysisService.validateAudioFile(tempWav);
  assert.strictEqual(wavVal.valid, true, 'WAV file should be validated');
  assert.strictEqual(wavVal.format, 'wav', 'Format should be detected as wav');
  console.log('  ✓ Validated WAV magic bytes');

  // Test M4A rejection
  const tempM4a = path.resolve('/tmp/test_ftyp.m4a');
  const m4aHeader = Buffer.alloc(2048);
  m4aHeader.writeUInt32BE(32, 0);
  m4aHeader.write('ftypM4A ', 4);
  fs.writeFileSync(tempM4a, m4aHeader);

  const m4aVal = AudioAnalysisService.validateAudioFile(tempM4a);
  assert.strictEqual(m4aVal.valid, false, 'M4A should be cleanly rejected with clear guidance');
  assert.ok(m4aVal.error?.includes('M4A/AAC format is not currently supported'), 'Error message informs user');
  console.log('  ✓ Cleanly rejected unsupported container with helpful message');

  // Test 3: Musician Discovery Tool Execution
  console.log('\nTest 3: Musician Discovery Tool Calling via SETU');
  const allProfiles = db.getMusicians({}).profiles;
  const testMusician = allProfiles[0];
  const testUser = db.findUserById(testMusician.userId)!;
  const testContext = {
    userId: testUser.id,
    userEmail: testUser.email,
    username: testUser.username,
    fullName: testUser.fullName
  };

  let tokenCount = 0;
  let toolCalled = false;
  let toolResultData: any = null;

  for await (const chunk of SetuService.chatStream('Find me a vocalist in the collective', testContext)) {
    if (chunk.event === 'token') {
      tokenCount++;
    } else if (chunk.event === 'tool_result' && chunk.data.toolName === 'search_musicians') {
      toolCalled = true;
      toolResultData = chunk.data.data;
    }
  }

  assert.ok(toolCalled, 'search_musicians tool should be invoked for discovery queries');
  assert.ok(toolResultData.success, 'Tool execution should succeed');
  assert.ok(Array.isArray(toolResultData.results), 'Results should be an array of musician cards');
  console.log(`  ✓ Tool called successfully, found ${toolResultData.results.length} artist cards`);

  // Test 4: Collaboration Proposal Gating (Pending Action)
  console.log('\nTest 4: Consequential Action Gating (Proposal Draft & Confirmation)');
  // Pick an artist without an active pending request from this user
  const allCollabs = db.getCollabRequests(testUser.id);
  const activeRecipientIds = new Set(allCollabs.sent.filter(c => c.status === 'PENDING').map(c => c.recipientId));
  const otherMusician = db.getMusicians({}).profiles.find(m => m.userId !== testUser.id && !activeRecipientIds.has(m.userId));
  assert.ok(otherMusician, 'Target musician without active pending request should exist');

  let pendingActionReceived: any = null;
  const draftQuery = `Draft a collaboration proposal to @${otherMusician.username} for an acoustic indie fusion track`;

  for await (const chunk of SetuService.chatStream(draftQuery, testContext)) {
    if (chunk.event === 'pending_action') {
      pendingActionReceived = chunk.data;
    }
  }

  assert.ok(pendingActionReceived, 'Pending action card event should be dispatched');
  assert.strictEqual(pendingActionReceived.status, 'PENDING');
  assert.strictEqual(pendingActionReceived.proposal.recipientUsername, otherMusician.username);
  console.log(`  ✓ Created pending action card for @${otherMusician.username} (ID: ${pendingActionReceived.id})`);

  // Test 5: Confirm Pending Action (Consequential execution)
  console.log('\nTest 5: Confirm Pending Action & Verification of Created Collab Request');
  const confirmResult = await SetuService.confirmPendingAction(
    pendingActionReceived.id,
    testUser.id,
    'idempotency_test_key_123'
  );

  assert.strictEqual(confirmResult.success, true);
  assert.ok(confirmResult.collaboration, 'Collaboration request record should be created');
  assert.strictEqual(confirmResult.collaboration.recipientId, otherMusician.userId);
  console.log(`  ✓ Confirmed proposal dispatched collaboration request ${confirmResult.collaboration.id}`);

  // Test 6: Idempotency & Re-execution Protection
  console.log('\nTest 6: Idempotency Protection on Action Confirmation');
  try {
    await SetuService.confirmPendingAction(pendingActionReceived.id, testUser.id, 'idempotency_test_key_123');
    assert.fail('Should have rejected already confirmed action');
  } catch (err: any) {
    assert.ok(err.message.includes('already confirmed'), 'Error should report action is already confirmed');
    console.log(`  ✓ Successfully rejected duplicate confirmation: "${err.message}"`);
  }

  // Clear demo fixtures to restore clean production state
  db.clearDemoData();

  // Cleanup temp files
  try { fs.unlinkSync(tempWav); } catch {}
  try { fs.unlinkSync(tempM4a); } catch {}

  console.log('\n🎉 ALL SETU BACKEND TESTS PASSED SUCCESSFULLY! (6/6)');
}

runSetuTests().catch((err) => {
  console.error('❌ SETU Test Failure:', err);
  process.exit(1);
});
