import assert from 'assert';
import { computeMulticlassMetrics, evaluateToolCalling } from './metrics';
import { classifyProviderOutput } from './intentClassifier';
import { SETU_EVAL_DATASET, getIntentDistribution } from './dataset';
import { SETU_DEV_DATASET } from './devDataset';
import { SETU_HELD_OUT_DATASET } from './heldOutDataset';
import { EvalDatasetExample, ExamplePredictionResult, SETU_EVAL_INTENTS } from './types';

function approxEqual(actual: number, expected: number, epsilon = 1e-9, label = 'value') {
  assert.ok(
    Math.abs(actual - expected) <= epsilon,
    `${label}: expected ${expected}, got ${actual}`
  );
}

console.log('======================================================');
console.log('🧪 RUNNING SETU EVALUATION FRAMEWORK UNIT TESTS');
console.log('======================================================');

let passed = 0;
let total = 0;

function test(name: string, fn: () => void) {
  total++;
  try {
    fn();
    console.log(`✅ [PASS] ${name}`);
    passed++;
  } catch (err: any) {
    console.error(`❌ [FAIL] ${name}: ${err.message}`);
    process.exitCode = 1;
  }
}

test('1. Dataset integrity: >= 100 unique queries covering all 6 intents', () => {
  assert.ok(SETU_EVAL_DATASET.length >= 100, `Dataset size must be >= 100, got ${SETU_EVAL_DATASET.length}`);
  const ids = new Set(SETU_EVAL_DATASET.map(d => d.id));
  assert.strictEqual(ids.size, SETU_EVAL_DATASET.length, 'Every example id must be unique');
  const dist = getIntentDistribution(SETU_EVAL_DATASET);
  for (const intent of SETU_EVAL_INTENTS) {
    assert.ok(dist[intent] >= 10, `Intent '${intent}' should have at least 10 examples, got ${dist[intent]}`);
  }
});

test('2. Perfect multiclass predictions yield Accuracy=1, MacroF1=1, WeightedF1=1', () => {
  const labels = ['A', 'B', 'C'];
  const yTrue = ['A', 'A', 'B', 'C', 'C', 'C'];
  const yPred = ['A', 'A', 'B', 'C', 'C', 'C'];

  const res = computeMulticlassMetrics(yTrue, yPred, labels);
  approxEqual(res.accuracy, 1.0, 1e-9, 'accuracy');
  approxEqual(res.macroF1, 1.0, 1e-9, 'macroF1');
  approxEqual(res.weightedF1, 1.0, 1e-9, 'weightedF1');
  assert.deepStrictEqual(res.confusionMatrix.matrix, [
    [2, 0, 0],
    [0, 1, 0],
    [0, 0, 3]
  ]);
});

test('3. Manually verified imbalanced 3-class confusion matrix calculations', () => {
  // Hand-calculated example:
  // Class A (support 3): yTrue=[A,A,A], yPred=[A,A,B] -> TP=2, FN=1, FP=1 (from C->A) => P=2/3, R=2/3, F1=2/3
  // Class B (support 2): yTrue=[B,B],   yPred=[B,C]   -> TP=1, FN=1, FP=1 (from A->B) => P=1/2, R=1/2, F1=1/2
  // Class C (support 1): yTrue=[C],     yPred=[A]     -> TP=0, FN=1, FP=1 (from B->C) => P=0,   R=0,   F1=0
  // Total samples = 6, Correct = 3 => Accuracy = 3/6 = 0.5
  // Macro F1 = (2/3 + 1/2 + 0) / 3 = (7/6) / 3 = 7/18
  // Weighted F1 = (3*(2/3) + 2*(1/2) + 1*0) / 6 = (2 + 1 + 0) / 6 = 0.5
  const labels = ['A', 'B', 'C'];
  const yTrue = ['A', 'A', 'A', 'B', 'B', 'C'];
  const yPred = ['A', 'A', 'B', 'B', 'C', 'A'];

  const res = computeMulticlassMetrics(yTrue, yPred, labels);

  approxEqual(res.accuracy, 0.5, 1e-9, 'accuracy');
  approxEqual(res.perClass['A'].precision, 2 / 3, 1e-9, 'A precision');
  approxEqual(res.perClass['A'].recall, 2 / 3, 1e-9, 'A recall');
  approxEqual(res.perClass['A'].f1, 2 / 3, 1e-9, 'A f1');

  approxEqual(res.perClass['B'].precision, 0.5, 1e-9, 'B precision');
  approxEqual(res.perClass['B'].recall, 0.5, 1e-9, 'B recall');
  approxEqual(res.perClass['B'].f1, 0.5, 1e-9, 'B f1');

  approxEqual(res.perClass['C'].precision, 0, 1e-9, 'C precision');
  approxEqual(res.perClass['C'].recall, 0, 1e-9, 'C recall');
  approxEqual(res.perClass['C'].f1, 0, 1e-9, 'C f1');

  approxEqual(res.macroF1, 7 / 18, 1e-9, 'macroF1');
  approxEqual(res.weightedF1, 0.5, 1e-9, 'weightedF1');
});

test('4. Safely handles classes with zero predictions and zero support without NaN', () => {
  const labels = ['X', 'Y', 'Z'];
  const yTrue = ['X', 'X', 'Y']; // Z has support = 0
  const yPred = ['X', 'X', 'X']; // Y and Z have predictedCount = 0

  const res = computeMulticlassMetrics(yTrue, yPred, labels);
  assert.ok(!Number.isNaN(res.macroPrecision));
  assert.ok(!Number.isNaN(res.macroRecall));
  assert.ok(!Number.isNaN(res.macroF1));
  assert.ok(!Number.isNaN(res.weightedF1));

  approxEqual(res.accuracy, 2 / 3, 1e-9, 'accuracy');
  approxEqual(res.perClass['X'].precision, 2 / 3, 1e-9, 'X precision');
  approxEqual(res.perClass['X'].recall, 1.0, 1e-9, 'X recall');
  approxEqual(res.perClass['Y'].precision, 0, 1e-9, 'Y precision');
  approxEqual(res.perClass['Y'].recall, 0, 1e-9, 'Y recall');
  approxEqual(res.perClass['Z'].f1, 0, 1e-9, 'Z f1');
});

test('5. Tool-calling evaluation tracks tool selection, param accuracy, and invalid calls', () => {
  const examples: EvalDatasetExample[] = [
    {
      id: 't1',
      query: 'Find a Sufi singer in Delhi',
      expectedIntent: 'search_musicians',
      expectedTool: 'search_musicians',
      expectedParams: { profession: 'Vocalist', genre: 'Sufi', location: 'Delhi' }
    },
    {
      id: 't2',
      query: 'Draft proposal to @aarav',
      expectedIntent: 'draft_collaboration_proposal',
      expectedTool: 'draft_collaboration_proposal',
      expectedParams: { recipientUsername: 'aarav' }
    },
    {
      id: 't3',
      query: 'Weather in Mumbai?',
      expectedIntent: 'out_of_scope',
      expectedTool: null
    }
  ];

  const predictions: ExamplePredictionResult[] = [
    {
      id: 't1',
      query: examples[0].query,
      expectedIntent: 'search_musicians',
      predictedIntent: 'search_musicians',
      expectedTool: 'search_musicians',
      predictedTool: 'search_musicians',
      paramMatches: [
        { key: 'profession', expected: 'Vocalist', actual: 'Vocalist', matched: true },
        { key: 'genre', expected: 'Sufi', actual: 'ALL', matched: false },
        { key: 'location', expected: 'Delhi', actual: 'Delhi', matched: true }
      ],
      intentCorrect: true,
      toolCorrect: true,
      toolCallValid: true,
      latencyMs: 1,
      responsePreview: '',
      failureReasons: ['Parameter mismatch']
    },
    {
      id: 't2',
      query: examples[1].query,
      expectedIntent: 'draft_collaboration_proposal',
      predictedIntent: 'draft_collaboration_proposal',
      expectedTool: 'draft_collaboration_proposal',
      predictedTool: 'draft_collaboration_proposal',
      paramMatches: [
        { key: 'recipientUsername', expected: 'aarav', actual: 'aarav', matched: true }
      ],
      intentCorrect: true,
      toolCorrect: true,
      toolCallValid: false, // e.g., failed schema check
      toolValidationError: 'Missing required field',
      latencyMs: 1,
      responsePreview: '',
      failureReasons: ['Invalid tool call']
    },
    {
      id: 't3',
      query: examples[2].query,
      expectedIntent: 'out_of_scope',
      predictedIntent: 'search_musicians',
      expectedTool: null,
      predictedTool: 'search_musicians',
      paramMatches: [],
      intentCorrect: false,
      toolCorrect: false,
      toolCallValid: true,
      latencyMs: 1,
      responsePreview: '',
      failureReasons: ['False positive tool call']
    }
  ];

  const toolRes = evaluateToolCalling(examples, predictions);
  assert.strictEqual(toolRes.toolIntentExamples, 2);
  assert.strictEqual(toolRes.correctToolSelections, 2);
  approxEqual(toolRes.toolSelectionRate, 1.0, 1e-9, 'toolSelectionRate');
  assert.strictEqual(toolRes.totalRequiredParams, 4);
  assert.strictEqual(toolRes.matchedRequiredParams, 3);
  approxEqual(toolRes.parameterExtractionAccuracy, 0.75, 1e-9, 'paramAccuracy');
  assert.strictEqual(toolRes.totalToolCallsObserved, 3);
  assert.strictEqual(toolRes.invalidToolCalls, 1);
  approxEqual(toolRes.invalidToolCallRate, 1 / 3, 1e-9, 'invalidToolCallRate');
  assert.strictEqual(toolRes.falsePositiveToolCalls, 1);
  assert.strictEqual(toolRes.intentCorrectAndToolCorrect, 0);
  assert.strictEqual(toolRes.intentCorrectButToolFailed, 2);
});

test('6. Output classifier catches invalid unknown tool names and valid schemas', () => {
  const unknown = classifyProviderOutput(
    { id: 'c1', name: 'delete_all_users', arguments: {} },
    ''
  );
  assert.strictEqual(unknown.toolCallValid, false);
  assert.ok(unknown.toolValidationError?.includes('Unknown tool'));

  const invalidDraft = classifyProviderOutput(
    { id: 'c2', name: 'draft_collaboration_proposal', arguments: { recipientUsername: '' } },
    ''
  );
  assert.strictEqual(invalidDraft.predictedIntent, 'draft_collaboration_proposal');
  assert.strictEqual(invalidDraft.toolCallValid, false);

  const welcomeMenu = classifyProviderOutput(
    null,
    'Namaste! I am **SETU**... Here is how I can accelerate your creative journey today: - Audio Intelligence: ... What musical project are you creating today?'
  );
  assert.strictEqual(welcomeMenu.predictedIntent, 'general_music_question');
});

test('7. Dev and Held-Out datasets have unique disjoint IDs/queries and cover all 6 intents', () => {
  assert.strictEqual(SETU_DEV_DATASET.length, 30);
  assert.strictEqual(SETU_HELD_OUT_DATASET.length, 30);

  const baselineQueries = new Set(SETU_EVAL_DATASET.map(d => d.query.toLowerCase()));
  const devIds = new Set(SETU_DEV_DATASET.map(d => d.id));
  const heldIds = new Set(SETU_HELD_OUT_DATASET.map(d => d.id));
  assert.strictEqual(devIds.size, SETU_DEV_DATASET.length);
  assert.strictEqual(heldIds.size, SETU_HELD_OUT_DATASET.length);

  for (const ex of [...SETU_DEV_DATASET, ...SETU_HELD_OUT_DATASET]) {
    assert.ok(!baselineQueries.has(ex.query.toLowerCase()), `Query overlaps baseline: ${ex.id}`);
  }

  const devDist = getIntentDistribution(SETU_DEV_DATASET);
  const heldDist = getIntentDistribution(SETU_HELD_OUT_DATASET);
  for (const intent of SETU_EVAL_INTENTS) {
    assert.strictEqual(devDist[intent], 5, `Dev intent ${intent} count`);
    assert.strictEqual(heldDist[intent], 5, `Held-out intent ${intent} count`);
  }
});

console.log(`\n🎉 SETU EVAL UNIT TEST SUMMARY: ${passed} / ${total} TESTS PASSED`);
