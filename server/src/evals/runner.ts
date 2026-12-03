import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load server environment variables before inspecting provider availability
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

// Isolate any incidental DB references from production swar-data.json
process.env.SWAR_DATA_FILE = path.join('/tmp', 'swar-eval-data.json');

import { SETU_TOOLS } from '../services/setu.service';
import { SWAR_PLATFORM_KNOWLEDGE } from '../services/platformKnowledge';
import { GeminiProvider } from '../services/llm/geminiProvider';
import { MusicalIntelligenceProvider } from '../services/llm/musicalIntelligenceProvider';
import { ILLMProvider, LLMMessage, LLMToolCall } from '../services/llm/llmProvider.interface';
import { SETU_EVAL_DATASET, getIntentDistribution } from './dataset';
import { SETU_DEV_DATASET } from './devDataset';
import { SETU_HELD_OUT_DATASET } from './heldOutDataset';
import { classifyProviderOutput, matchToolParameters } from './intentClassifier';
import { computeMulticlassMetrics, evaluateToolCalling } from './metrics';
import { renderMarkdownReport } from './reportGenerator';
import {
  EvalDatasetExample,
  ExamplePredictionResult,
  ProviderEvaluationResult,
  SETU_EVAL_INTENTS,
  SetuEvaluationSuiteReport
} from './types';

function buildEvalSystemPrompt(): string {
  return `You are SETU (सेतु), the intelligent AI music collaboration assistant for the SWAR music collective.
${SWAR_PLATFORM_KNOWLEDGE}

CURRENT USER CONTEXT:
- Name: Eval Musician (@eval_musician)
- User ID: eval-user-001

INSTRUCTIONS:
1. Speak with warmth, deep musical empathy, and artistic respect.
2. For artist searches, execute the \`search_musicians\` tool with appropriate criteria.
3. For collaboration proposals, use the \`draft_collaboration_proposal\` tool. Always emphasize that proposals are drafted as review cards and require explicit human confirmation.
4. For songwriting, provide vivid imagery, evocative rhyming schemes, and clear structure (Mukhda, Antara, Chorus, Bridge).
5. For audio questions, explain stem standards (24-bit 48kHz WAV, -6dB headroom) and scientific uncertainty in automated BPM/key detection.
6. If a request is clearly unrelated to music, audio, songwriting, or SWAR collaboration (such as weather, programming code, cooking recipes, travel bookings, stocks, or math homework), politely state that it is outside your scope as a music collaboration assistant and do NOT invoke any tools.
`;
}

async function runSingleExample(
  provider: ILLMProvider,
  example: EvalDatasetExample,
  systemPrompt: string
): Promise<{ result: ExamplePredictionResult; errored: boolean; errorMsg?: string }> {
  const start = Date.now();
  const messages: LLMMessage[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: example.query }
  ];

  let responseText = '';
  let capturedToolCall: LLMToolCall | null = null;
  let streamError: string | undefined;

  try {
    for await (const chunk of provider.streamChat(messages, SETU_TOOLS, { temperature: 0 })) {
      if (chunk.type === 'token') {
        responseText += chunk.content;
      } else if (chunk.type === 'tool_call' && !capturedToolCall) {
        capturedToolCall = chunk.toolCall;
      } else if (chunk.type === 'error') {
        streamError = chunk.error;
      }
    }
  } catch (err: any) {
    streamError = err?.message || 'Unexpected provider stream failure';
  }

  const latencyMs = Date.now() - start;

  if (streamError) {
    return {
      errored: true,
      errorMsg: streamError,
      result: {
        id: example.id,
        query: example.query,
        expectedIntent: example.expectedIntent,
        predictedIntent: 'out_of_scope',
        expectedTool: example.expectedTool,
        predictedTool: null,
        expectedParams: example.expectedParams,
        predictedParams: null,
        paramMatches: [],
        intentCorrect: false,
        toolCorrect: false,
        toolCallValid: false,
        toolValidationError: streamError,
        latencyMs,
        responsePreview: '',
        failureReasons: [`Provider error: ${streamError}`]
      }
    };
  }

  const classified = classifyProviderOutput(capturedToolCall, responseText);
  const paramMatches =
    example.expectedTool !== null && classified.predictedTool === example.expectedTool
      ? matchToolParameters(example.expectedParams, classified.predictedParams)
      : matchToolParameters(example.expectedParams, null);

  const intentCorrect = classified.predictedIntent === example.expectedIntent;
  const toolCorrect = classified.predictedTool === example.expectedTool;

  const failureReasons: string[] = [];
  if (!intentCorrect) {
    failureReasons.push(`Intent mismatch: expected '${example.expectedIntent}', got '${classified.predictedIntent}'`);
  }
  if (!toolCorrect) {
    failureReasons.push(`Tool mismatch: expected '${example.expectedTool ?? 'none'}', got '${classified.predictedTool ?? 'none'}'`);
  }
  if (!classified.toolCallValid && classified.toolValidationError) {
    failureReasons.push(`Invalid tool call: ${classified.toolValidationError}`);
  }
  const failedParams = paramMatches.filter(p => !p.matched);
  if (failedParams.length > 0 && toolCorrect) {
    failureReasons.push(
      `Parameter mismatch: ${failedParams.map(p => `${p.key} expected '${p.expected}' got '${p.actual}'`).join(', ')}`
    );
  }

  return {
    errored: false,
    result: {
      id: example.id,
      query: example.query,
      expectedIntent: example.expectedIntent,
      predictedIntent: classified.predictedIntent,
      expectedTool: example.expectedTool,
      predictedTool: classified.predictedTool,
      expectedParams: example.expectedParams,
      predictedParams: classified.predictedParams,
      paramMatches,
      intentCorrect,
      toolCorrect,
      toolCallValid: classified.toolCallValid,
      toolValidationError: classified.toolValidationError,
      latencyMs,
      responsePreview: responseText.replace(/\s+/g, ' ').trim().slice(0, 140),
      failureReasons
    }
  };
}

async function runBatch<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;

  async function next() {
    while (cursor < items.length) {
      const idx = cursor++;
      results[idx] = await worker(items[idx]);
    }
  }

  const workers = Array.from({ length: Math.min(concurrency, items.length) }, () => next());
  await Promise.all(workers);
  return results;
}

async function evaluateProvider(
  providerKey: 'gemini' | 'fallback',
  dataset: EvalDatasetExample[]
): Promise<ProviderEvaluationResult> {
  const evaluatedAt = new Date().toISOString();

  if (providerKey === 'gemini') {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (!geminiKey) {
      return {
        providerKey: 'gemini',
        providerName: 'google-gemini',
        modelName: 'gemini-2.5-flash',
        status: 'SKIPPED',
        skipReason:
          'GEMINI_API_KEY environment variable is not configured; live Gemini evaluation skipped without fabricating or falling back to mock predictions.',
        evaluatedAt,
        datasetSize: dataset.length,
        evaluatedCount: 0,
        skippedCount: dataset.length,
        failedExamples: [],
        allPredictions: []
      };
    }

    const geminiProvider = new GeminiProvider(geminiKey);
    const systemPrompt = buildEvalSystemPrompt();
    const outcomes = await runBatch(dataset, 2, (ex) => runSingleExample(geminiProvider, ex, systemPrompt));

    const validPairs: Array<{ ex: EvalDatasetExample; pred: ExamplePredictionResult }> = [];
    let skippedCount = 0;
    const errorReasons = new Set<string>();

    outcomes.forEach((o, i) => {
      if (o.errored) {
        skippedCount++;
        if (o.errorMsg) errorReasons.add(o.errorMsg);
      } else {
        validPairs.push({ ex: dataset[i], pred: o.result });
      }
    });

    if (validPairs.length === 0) {
      return {
        providerKey: 'gemini',
        providerName: geminiProvider.providerName,
        modelName: geminiProvider.modelName,
        status: 'SKIPPED',
        skipReason: `All Gemini API requests failed: ${Array.from(errorReasons).join('; ')}`,
        evaluatedAt,
        datasetSize: dataset.length,
        evaluatedCount: 0,
        skippedCount,
        failedExamples: [],
        allPredictions: []
      };
    }

    const evaluatedExamples = validPairs.map(v => v.ex);
    const predictions = validPairs.map(v => v.pred);
    const metrics = computeMulticlassMetrics(
      evaluatedExamples.map(e => e.expectedIntent),
      predictions.map(p => p.predictedIntent),
      SETU_EVAL_INTENTS
    );
    const toolMetrics = evaluateToolCalling(evaluatedExamples, predictions);
    const failedExamples = predictions.filter(p => p.failureReasons.length > 0);

    return {
      providerKey: 'gemini',
      providerName: geminiProvider.providerName,
      modelName: geminiProvider.modelName,
      status: 'EVALUATED',
      skipReason: skippedCount > 0 ? `${skippedCount} examples skipped due to API errors: ${Array.from(errorReasons).join('; ')}` : undefined,
      evaluatedAt,
      datasetSize: dataset.length,
      evaluatedCount: predictions.length,
      skippedCount,
      metrics,
      toolMetrics,
      failedExamples,
      allPredictions: predictions
    };
  }

  // Fallback MusicalIntelligenceProvider
  const fallbackProvider = new MusicalIntelligenceProvider();
  const systemPrompt = buildEvalSystemPrompt();
  const outcomes = await runBatch(dataset, 12, (ex) => runSingleExample(fallbackProvider, ex, systemPrompt));

  const predictions = outcomes.map(o => o.result);
  const metrics = computeMulticlassMetrics(
    dataset.map(e => e.expectedIntent),
    predictions.map(p => p.predictedIntent),
    SETU_EVAL_INTENTS
  );
  const toolMetrics = evaluateToolCalling(dataset, predictions);
  const failedExamples = predictions.filter(p => p.failureReasons.length > 0);

  return {
    providerKey: 'fallback',
    providerName: fallbackProvider.providerName,
    modelName: fallbackProvider.modelName,
    status: 'EVALUATED',
    evaluatedAt,
    datasetSize: dataset.length,
    evaluatedCount: predictions.length,
    skippedCount: 0,
    metrics,
    toolMetrics,
    failedExamples,
    allPredictions: predictions
  };
}

interface DatasetConfig {
  key: 'baseline' | 'dev' | 'heldout';
  title: string;
  examples: EvalDatasetExample[];
  jsonFilename: string;
  mdFilename: string;
}

async function runDatasetSuite(
  config: DatasetConfig,
  targets: Array<'gemini' | 'fallback'>,
  outputDir: string
): Promise<void> {
  console.log('======================================================');
  console.log(`🧪 SETU AI EVALUATION FRAMEWORK — ${config.title.toUpperCase()}`);
  console.log('======================================================');
  console.log(`Dataset size: ${config.examples.length} labeled queries`);
  console.log('Intent distribution:', JSON.stringify(getIntentDistribution(config.examples)));

  const providerResults: ProviderEvaluationResult[] = [];

  for (const target of targets) {
    console.log(`\n▶ Evaluating provider: ${target}...`);
    const res = await evaluateProvider(target, config.examples);
    providerResults.push(res);

    if (res.status === 'SKIPPED') {
      console.log(`  ⚠ SKIPPED: ${res.skipReason}`);
    } else if (res.metrics && res.toolMetrics) {
      console.log(`  ✓ Evaluated ${res.evaluatedCount}/${res.datasetSize} examples`);
      console.log(`    Accuracy:     ${(res.metrics.accuracy * 100).toFixed(2)}%`);
      console.log(`    Macro F1:     ${(res.metrics.macroF1 * 100).toFixed(2)}%`);
      console.log(`    Weighted F1:  ${(res.metrics.weightedF1 * 100).toFixed(2)}%`);
      console.log(`    Tool Select:  ${(res.toolMetrics.toolSelectionRate * 100).toFixed(2)}% (${res.toolMetrics.correctToolSelections}/${res.toolMetrics.toolIntentExamples})`);
      console.log(`    Param Acc:    ${(res.toolMetrics.parameterExtractionAccuracy * 100).toFixed(2)}% (${res.toolMetrics.matchedRequiredParams}/${res.toolMetrics.totalRequiredParams})`);
      console.log(`    Failed cases: ${res.failedExamples.length}`);
    }
  }

  const suiteReport: SetuEvaluationSuiteReport = {
    generatedAt: new Date().toISOString(),
    datasetSize: config.examples.length,
    intentDistribution: getIntentDistribution(config.examples),
    providers: providerResults
  };

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  const jsonPath = path.join(outputDir, config.jsonFilename);
  const mdPath = path.join(outputDir, config.mdFilename);

  fs.writeFileSync(jsonPath, JSON.stringify(suiteReport, null, 2), 'utf-8');
  fs.writeFileSync(mdPath, renderMarkdownReport(suiteReport), 'utf-8');

  console.log('\n📄 Reports generated:');
  console.log(`  - JSON:     ${jsonPath}`);
  console.log(`  - Markdown: ${mdPath}`);
}

async function main() {
  const args = process.argv.slice(2);
  const providerArg = args.find(a => a.startsWith('--provider='))?.split('=')[1] || 'all';
  const datasetArg = args.find(a => a.startsWith('--dataset='))?.split('=')[1] || 'baseline';
  const outputDirArg = args.find(a => a.startsWith('--output-dir='))?.split('=')[1];
  const outputDir = outputDirArg
    ? path.resolve(outputDirArg)
    : path.resolve(__dirname, '../../eval-reports');

  const targets: Array<'gemini' | 'fallback'> =
    providerArg === 'gemini'
      ? ['gemini']
      : providerArg === 'fallback'
      ? ['fallback']
      : ['gemini', 'fallback'];

  const allConfigs: Record<'baseline' | 'dev' | 'heldout', DatasetConfig> = {
    baseline: {
      key: 'baseline',
      title: 'Baseline Dataset (120)',
      examples: SETU_EVAL_DATASET,
      jsonFilename: 'setu-eval-report.json',
      mdFilename: 'SETU_EVAL_REPORT.md'
    },
    dev: {
      key: 'dev',
      title: 'Development Edge-Case Dataset',
      examples: SETU_DEV_DATASET,
      jsonFilename: 'setu-dev-eval-report.json',
      mdFilename: 'SETU_DEV_EVAL_REPORT.md'
    },
    heldout: {
      key: 'heldout',
      title: 'Held-Out Generalization Dataset',
      examples: SETU_HELD_OUT_DATASET,
      jsonFilename: 'setu-heldout-eval-report.json',
      mdFilename: 'SETU_HELDOUT_EVAL_REPORT.md'
    }
  };

  const selectedConfigs: DatasetConfig[] =
    datasetArg === 'all'
      ? [allConfigs.baseline, allConfigs.dev, allConfigs.heldout]
      : datasetArg === 'dev'
      ? [allConfigs.dev]
      : datasetArg === 'heldout'
      ? [allConfigs.heldout]
      : [allConfigs.baseline];

  for (const config of selectedConfigs) {
    await runDatasetSuite(config, targets, outputDir);
  }

  // Clean up temporary eval DB file if created
  try {
    if (fs.existsSync('/tmp/swar-eval-data.json')) {
      fs.unlinkSync('/tmp/swar-eval-data.json');
    }
  } catch {}
}

main().catch((err) => {
  console.error('❌ Evaluation runner error:', err);
  process.exit(1);
});
