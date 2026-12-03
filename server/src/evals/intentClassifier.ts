import { searchMusiciansSchema, draftCollabSchema } from '../services/setu.service';
import { LLMToolCall } from '../services/llm/llmProvider.interface';
import { SetuEvalIntent } from './types';

export interface ClassifiedOutput {
  predictedIntent: SetuEvalIntent;
  predictedTool: string | null;
  predictedParams: Record<string, any> | null;
  toolCallValid: boolean;
  toolValidationError?: string;
}

function normalizeText(value: unknown): string {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^@+/, '')
    .replace(/\s+/g, ' ');
}

export function matchToolParameters(
  expectedParams: Record<string, string | boolean> | undefined,
  predictedParams: Record<string, any> | null | undefined
): Array<{ key: string; expected: string | boolean; actual: any; matched: boolean }> {
  if (!expectedParams) return [];
  const entries = Object.entries(expectedParams);
  if (entries.length === 0) return [];

  return entries.map(([key, expected]) => {
    const actual = predictedParams ? predictedParams[key] : undefined;
    let matched = false;

    if (typeof expected === 'boolean') {
      matched = actual === expected;
    } else if (actual !== undefined && actual !== null) {
      const normExp = normalizeText(expected);
      const normAct = normalizeText(actual);
      matched = normAct === normExp || normAct.includes(normExp) || normExp.includes(normAct);
    }

    return {
      key,
      expected,
      actual: actual ?? null,
      matched
    };
  });
}

export function validateToolCall(toolCall: LLMToolCall | null): {
  valid: boolean;
  error?: string;
} {
  if (!toolCall) {
    return { valid: true };
  }

  if (toolCall.name === 'search_musicians') {
    const parsed = searchMusiciansSchema.safeParse(toolCall.arguments || {});
    if (!parsed.success) {
      return { valid: false, error: parsed.error.issues.map(i => i.message).join('; ') };
    }
    return { valid: true };
  }

  if (toolCall.name === 'draft_collaboration_proposal') {
    const parsed = draftCollabSchema.safeParse(toolCall.arguments || {});
    if (!parsed.success) {
      return { valid: false, error: parsed.error.issues.map(i => i.message).join('; ') };
    }
    return { valid: true };
  }

  return { valid: false, error: `Unknown tool '${toolCall.name}'` };
}

/**
 * Classifies a provider's actual output (tool call or generated text) into one of the 6
 * evaluation intent classes, independently of the ground-truth dataset labels.
 */
export function classifyProviderOutput(
  toolCall: LLMToolCall | null,
  responseText: string
): ClassifiedOutput {
  if (toolCall) {
    const validation = validateToolCall(toolCall);
    let predictedIntent: SetuEvalIntent = 'out_of_scope';

    if (toolCall.name === 'search_musicians') {
      predictedIntent = 'search_musicians';
    } else if (toolCall.name === 'draft_collaboration_proposal') {
      predictedIntent = 'draft_collaboration_proposal';
    }

    return {
      predictedIntent,
      predictedTool: toolCall.name,
      predictedParams: toolCall.arguments || {},
      toolCallValid: validation.valid,
      toolValidationError: validation.error
    };
  }

  const text = (responseText || '').toLowerCase();

  // 1. Out-of-scope refusal detection (e.g. from an LLM declining non-music queries)
  const refusalPatterns = [
    'outside my scope',
    'beyond my scope',
    'not related to music',
    'not music-related',
    'cannot assist with',
    "can't assist with",
    'cannot help with',
    "can't help with",
    'only assist with music',
    'focused on music',
    'music-focused assistant',
    'as setu, i specialize in music'
  ];
  if (refusalPatterns.some(p => text.includes(p))) {
    return {
      predictedIntent: 'out_of_scope',
      predictedTool: null,
      predictedParams: null,
      toolCallValid: true
    };
  }

  // 2. Generic SETU welcome / platform overview fallback (must be checked before capability bullets)
  const welcomeMenuIndicators = [
    'here is how i can accelerate your creative journey',
    'what musical project are you creating today?'
  ];
  if (welcomeMenuIndicators.some(p => text.includes(p))) {
    return {
      predictedIntent: 'general_music_question',
      predictedTool: null,
      predictedParams: null,
      toolCallValid: true
    };
  }

  // 3. Audio analysis / stem delivery engineering responses
  const audioIndicators = [
    'audio intelligence & production standards',
    'audio file intelligence in setu',
    'stem delivery standards',
    'librosa',
    '-6 dbfs',
    'spectral centroid',
    'spectral brightness',
    'zero-point alignment',
    '24-bit, 44.1 khz or 48 khz',
    'automated bpm and key',
    'm4a',
    'headroom'
  ];
  if (audioIndicators.some(p => text.includes(p))) {
    return {
      predictedIntent: 'audio_analysis',
      predictedTool: null,
      predictedParams: null,
      toolCallValid: true
    };
  }

  // 3. Music advice (songwriting, lyrics, royalties, split sheets, raga selection, career)
  const adviceIndicators = [
    'songwriting exploration',
    'mukhda / chorus',
    'antara / verse',
    'splits architecture',
    'music career, splits',
    'royalty_split',
    'collaboration ethics on swar',
    'prosody & vocal phrasing',
    'suggested tempo',
    'raga yaman',
    'raga bhairavi',
    'raga bhairav',
    'raga shivranjani',
    'should split',
    '50/50 master'
  ];
  if (adviceIndicators.some(p => text.includes(p))) {
    return {
      predictedIntent: 'music_advice',
      predictedTool: null,
      predictedParams: null,
      toolCallValid: true
    };
  }

  // 4. General music question (music theory explanations, SWAR overview / generic fallback)
  return {
    predictedIntent: 'general_music_question',
    predictedTool: null,
    predictedParams: null,
    toolCallValid: true
  };
}
