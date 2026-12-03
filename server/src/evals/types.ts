export const SETU_EVAL_INTENTS = [
  'search_musicians',
  'draft_collaboration_proposal',
  'music_advice',
  'audio_analysis',
  'general_music_question',
  'out_of_scope'
] as const;

export type SetuEvalIntent = (typeof SETU_EVAL_INTENTS)[number];

export type ExpectedTool = 'search_musicians' | 'draft_collaboration_proposal' | null;

export interface EvalDatasetExample {
  id: string;
  query: string;
  expectedIntent: SetuEvalIntent;
  expectedTool: ExpectedTool;
  expectedParams?: Record<string, string | boolean>;
  variationTag?: 'standard' | 'paraphrase' | 'typo_variation' | 'ambiguous' | 'hinglish' | 'edge_case';
}

export interface PerClassMetric {
  label: string;
  support: number;
  predictedCount: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface ConfusionMatrixResult {
  labels: string[];
  matrix: number[][]; // matrix[actualIdx][predictedIdx]
}

export interface MulticlassMetricsResult {
  totalSamples: number;
  correctPredictions: number;
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  weightedPrecision: number;
  weightedRecall: number;
  weightedF1: number;
  perClass: Record<string, PerClassMetric>;
  confusionMatrix: ConfusionMatrixResult;
}

export interface ToolEvaluationMetrics {
  toolIntentExamples: number;
  correctToolSelections: number;
  toolSelectionRate: number;
  nonToolExamples: number;
  falsePositiveToolCalls: number;
  totalToolCallsObserved: number;
  invalidToolCalls: number;
  invalidToolCallRate: number;
  totalRequiredParams: number;
  matchedRequiredParams: number;
  parameterExtractionAccuracy: number;
  intentCorrectAndToolCorrect: number;
  intentCorrectButToolFailed: number;
}

export interface ExamplePredictionResult {
  id: string;
  query: string;
  expectedIntent: SetuEvalIntent;
  predictedIntent: SetuEvalIntent;
  expectedTool: ExpectedTool;
  predictedTool: string | null;
  expectedParams?: Record<string, string | boolean>;
  predictedParams?: Record<string, any> | null;
  paramMatches: Array<{ key: string; expected: string | boolean; actual: any; matched: boolean }>;
  intentCorrect: boolean;
  toolCorrect: boolean;
  toolCallValid: boolean;
  toolValidationError?: string;
  latencyMs: number;
  responsePreview: string;
  failureReasons: string[];
}

export interface ProviderEvaluationResult {
  providerKey: 'gemini' | 'fallback';
  providerName: string;
  modelName: string;
  status: 'EVALUATED' | 'SKIPPED';
  skipReason?: string;
  evaluatedAt: string;
  datasetSize: number;
  evaluatedCount: number;
  skippedCount: number;
  metrics?: MulticlassMetricsResult;
  toolMetrics?: ToolEvaluationMetrics;
  failedExamples: ExamplePredictionResult[];
  allPredictions: ExamplePredictionResult[];
}

export interface SetuEvaluationSuiteReport {
  generatedAt: string;
  datasetSize: number;
  intentDistribution: Record<SetuEvalIntent, number>;
  providers: ProviderEvaluationResult[];
}
