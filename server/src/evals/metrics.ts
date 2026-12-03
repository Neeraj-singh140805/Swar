import {
  ConfusionMatrixResult,
  EvalDatasetExample,
  ExamplePredictionResult,
  MulticlassMetricsResult,
  PerClassMetric,
  ToolEvaluationMetrics
} from './types';

export function computeMulticlassMetrics(
  yTrue: string[],
  yPred: string[],
  labels: readonly string[]
): MulticlassMetricsResult {
  if (yTrue.length !== yPred.length) {
    throw new Error(`Label length mismatch: yTrue (${yTrue.length}) !== yPred (${yPred.length})`);
  }

  const labelIndex = new Map<string, number>();
  labels.forEach((label, idx) => labelIndex.set(label, idx));

  const n = labels.length;
  const matrix: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));

  let correctPredictions = 0;

  for (let i = 0; i < yTrue.length; i++) {
    const actual = yTrue[i];
    const predicted = yPred[i];
    if (actual === predicted) {
      correctPredictions++;
    }
    const r = labelIndex.get(actual);
    const c = labelIndex.get(predicted);
    if (r !== undefined && c !== undefined) {
      matrix[r][c] += 1;
    }
  }

  const totalSamples = yTrue.length;
  const perClass: Record<string, PerClassMetric> = {};

  let macroPrecisionSum = 0;
  let macroRecallSum = 0;
  let macroF1Sum = 0;

  let weightedPrecisionSum = 0;
  let weightedRecallSum = 0;
  let weightedF1Sum = 0;

  for (let i = 0; i < n; i++) {
    const label = labels[i];
    const tp = matrix[i][i];

    let fp = 0;
    for (let r = 0; r < n; r++) {
      if (r !== i) fp += matrix[r][i];
    }

    let fn = 0;
    for (let c = 0; c < n; c++) {
      if (c !== i) fn += matrix[i][c];
    }

    const support = tp + fn;
    const predictedCount = tp + fp;

    const precision = predictedCount === 0 ? 0 : tp / predictedCount;
    const recall = support === 0 ? 0 : tp / support;
    const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

    perClass[label] = {
      label,
      support,
      predictedCount,
      truePositives: tp,
      falsePositives: fp,
      falseNegatives: fn,
      precision,
      recall,
      f1
    };

    macroPrecisionSum += precision;
    macroRecallSum += recall;
    macroF1Sum += f1;

    weightedPrecisionSum += precision * support;
    weightedRecallSum += recall * support;
    weightedF1Sum += f1 * support;
  }

  const classCount = n > 0 ? n : 1;

  const confusionMatrix: ConfusionMatrixResult = {
    labels: [...labels],
    matrix
  };

  return {
    totalSamples,
    correctPredictions,
    accuracy: totalSamples === 0 ? 0 : correctPredictions / totalSamples,
    macroPrecision: n === 0 ? 0 : macroPrecisionSum / classCount,
    macroRecall: n === 0 ? 0 : macroRecallSum / classCount,
    macroF1: n === 0 ? 0 : macroF1Sum / classCount,
    weightedPrecision: totalSamples === 0 ? 0 : weightedPrecisionSum / totalSamples,
    weightedRecall: totalSamples === 0 ? 0 : weightedRecallSum / totalSamples,
    weightedF1: totalSamples === 0 ? 0 : weightedF1Sum / totalSamples,
    perClass,
    confusionMatrix
  };
}

export function evaluateToolCalling(
  examples: EvalDatasetExample[],
  predictions: ExamplePredictionResult[]
): ToolEvaluationMetrics {
  if (examples.length !== predictions.length) {
    throw new Error(`Example/prediction length mismatch: ${examples.length} vs ${predictions.length}`);
  }

  let toolIntentExamples = 0;
  let correctToolSelections = 0;
  let nonToolExamples = 0;
  let falsePositiveToolCalls = 0;
  let totalToolCallsObserved = 0;
  let invalidToolCalls = 0;
  let totalRequiredParams = 0;
  let matchedRequiredParams = 0;
  let intentCorrectAndToolCorrect = 0;
  let intentCorrectButToolFailed = 0;

  for (let i = 0; i < examples.length; i++) {
    const ex = examples[i];
    const pred = predictions[i];

    if (pred.predictedTool !== null) {
      totalToolCallsObserved++;
      if (!pred.toolCallValid) {
        invalidToolCalls++;
      }
    }

    if (ex.expectedTool !== null) {
      toolIntentExamples++;
      const selectedExpectedTool = pred.predictedTool === ex.expectedTool;
      if (selectedExpectedTool) {
        correctToolSelections++;
      }

      const paramResults = pred.paramMatches || [];
      totalRequiredParams += paramResults.length;
      matchedRequiredParams += paramResults.filter(p => p.matched).length;

      const allParamsMatched = paramResults.every(p => p.matched);
      if (pred.intentCorrect) {
        if (selectedExpectedTool && pred.toolCallValid && allParamsMatched) {
          intentCorrectAndToolCorrect++;
        } else {
          intentCorrectButToolFailed++;
        }
      }
    } else {
      nonToolExamples++;
      if (pred.predictedTool !== null) {
        falsePositiveToolCalls++;
      }
    }
  }

  return {
    toolIntentExamples,
    correctToolSelections,
    toolSelectionRate: toolIntentExamples === 0 ? 0 : correctToolSelections / toolIntentExamples,
    nonToolExamples,
    falsePositiveToolCalls,
    totalToolCallsObserved,
    invalidToolCalls,
    invalidToolCallRate: totalToolCallsObserved === 0 ? 0 : invalidToolCalls / totalToolCallsObserved,
    totalRequiredParams,
    matchedRequiredParams,
    parameterExtractionAccuracy: totalRequiredParams === 0 ? 0 : matchedRequiredParams / totalRequiredParams,
    intentCorrectAndToolCorrect,
    intentCorrectButToolFailed
  };
}
