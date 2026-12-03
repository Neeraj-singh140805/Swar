import { ProviderEvaluationResult, SetuEvaluationSuiteReport } from './types';

function pct(value: number): string {
  return `${(value * 100).toFixed(2)}%`;
}

function escapeCell(text: string): string {
  return String(text || '')
    .replace(/\|/g, '\\|')
    .replace(/\r?\n/g, ' ')
    .trim();
}

function renderProviderSection(provider: ProviderEvaluationResult): string {
  const lines: string[] = [];

  lines.push(`## Provider: \`${provider.providerName}\` (\`${provider.modelName}\`)`);
  lines.push('');
  lines.push(`- **Status:** ${provider.status}`);
  lines.push(`- **Evaluated Timestamp:** ${provider.evaluatedAt}`);
  lines.push(`- **Dataset Size:** ${provider.datasetSize} (${provider.evaluatedCount} evaluated, ${provider.skippedCount} skipped)`);

  if (provider.status === 'SKIPPED') {
    lines.push(`- **Skip Reason:** ${provider.skipReason || 'Provider not configured'}`);
    lines.push('');
    return lines.join('\n');
  }

  const m = provider.metrics!;
  const t = provider.toolMetrics!;

  lines.push('');
  lines.push('### Intent Classification Summary');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | ---: |');
  lines.push(`| Accuracy | ${pct(m.accuracy)} (${m.correctPredictions}/${m.totalSamples}) |`);
  lines.push(`| Macro Precision | ${pct(m.macroPrecision)} |`);
  lines.push(`| Macro Recall | ${pct(m.macroRecall)} |`);
  lines.push(`| Macro F1-score | ${pct(m.macroF1)} |`);
  lines.push(`| Weighted Precision | ${pct(m.weightedPrecision)} |`);
  lines.push(`| Weighted Recall | ${pct(m.weightedRecall)} |`);
  lines.push(`| Weighted F1-score | ${pct(m.weightedF1)} |`);

  lines.push('');
  lines.push('### Per-Class Metrics');
  lines.push('');
  lines.push('| Intent Class | Support | Predicted | TP | FP | FN | Precision | Recall | F1-score |');
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');

  for (const label of m.confusionMatrix.labels) {
    const c = m.perClass[label];
    lines.push(
      `| \`${c.label}\` | ${c.support} | ${c.predictedCount} | ${c.truePositives} | ${c.falsePositives} | ${c.falseNegatives} | ${pct(c.precision)} | ${pct(c.recall)} | ${pct(c.f1)} |`
    );
  }

  lines.push('');
  lines.push('### Confusion Matrix (Rows = Actual, Columns = Predicted)');
  lines.push('');
  const labels = m.confusionMatrix.labels;
  lines.push(`| Actual \\\\ Predicted | ${labels.map(l => `\`${l}\``).join(' | ')} |`);
  lines.push(`| --- | ${labels.map(() => '---:').join(' | ')} |`);

  m.confusionMatrix.matrix.forEach((row, rIdx) => {
    lines.push(`| \`${labels[rIdx]}\` | ${row.join(' | ')} |`);
  });

  lines.push('');
  lines.push('### Tool-Calling Evaluation');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | ---: |');
  lines.push(`| Tool-Enabled Intent Examples | ${t.toolIntentExamples} |`);
  lines.push(`| Correct Tool Selections | ${t.correctToolSelections}/${t.toolIntentExamples} (${pct(t.toolSelectionRate)}) |`);
  lines.push(`| Required Parameter Extraction Accuracy | ${t.matchedRequiredParams}/${t.totalRequiredParams} (${pct(t.parameterExtractionAccuracy)}) |`);
  lines.push(`| Observed Tool Calls | ${t.totalToolCallsObserved} |`);
  lines.push(`| Invalid Tool Calls (Unknown/Schema Error) | ${t.invalidToolCalls}/${t.totalToolCallsObserved} (${pct(t.invalidToolCallRate)}) |`);
  lines.push(`| False-Positive Tool Calls on Non-Tool Queries | ${t.falsePositiveToolCalls}/${t.nonToolExamples} |`);
  lines.push(`| Intent Correct & Tool/Params Succeeded | ${t.intentCorrectAndToolCorrect} |`);
  lines.push(`| Intent Correct but Tool/Params Failed | ${t.intentCorrectButToolFailed} |`);

  lines.push('');
  lines.push(`### Failed Examples (${provider.failedExamples.length})`);
  lines.push('');

  if (provider.failedExamples.length === 0) {
    lines.push('No failed examples.');
  } else {
    lines.push('| ID | Expected Intent | Predicted Intent | Expected Tool | Predicted Tool | Query | Failure Reason |');
    lines.push('| --- | --- | --- | --- | --- | --- | --- |');
    for (const fail of provider.failedExamples) {
      lines.push(
        `| \`${fail.id}\` | \`${fail.expectedIntent}\` | \`${fail.predictedIntent}\` | ${fail.expectedTool ? `\`${fail.expectedTool}\`` : 'none'} | ${fail.predictedTool ? `\`${fail.predictedTool}\`` : 'none'} | ${escapeCell(fail.query)} | ${escapeCell(fail.failureReasons.join('; '))} |`
      );
    }
  }

  lines.push('');
  return lines.join('\n');
}

export function renderMarkdownReport(report: SetuEvaluationSuiteReport): string {
  const lines: string[] = [];

  lines.push('# SETU AI Evaluation Report');
  lines.push('');
  lines.push(`- **Generated At:** ${report.generatedAt}`);
  lines.push(`- **Dataset Size:** ${report.datasetSize} queries`);
  lines.push('');
  lines.push('## Dataset Intent Distribution');
  lines.push('');
  lines.push('| Intent | Count |');
  lines.push('| --- | ---: |');

  for (const [intent, count] of Object.entries(report.intentDistribution)) {
    lines.push(`| \`${intent}\` | ${count} |`);
  }

  lines.push('');
  lines.push('---');
  lines.push('');

  for (const provider of report.providers) {
    lines.push(renderProviderSection(provider));
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n');
}
