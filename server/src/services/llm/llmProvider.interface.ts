export type LLMMessageRole = 'system' | 'user' | 'assistant' | 'tool';

export interface LLMToolCall {
  id: string;
  name: string;
  arguments: Record<string, any>;
}

export interface LLMMessage {
  role: LLMMessageRole;
  content: string;
  name?: string;
  toolCallId?: string;
  toolCalls?: LLMToolCall[];
}

export interface LLMToolDefinition {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
}

export type LLMStreamChunk =
  | { type: 'token'; content: string }
  | { type: 'tool_call'; toolCall: LLMToolCall }
  | { type: 'done'; usage?: TokenUsage }
  | { type: 'error'; error: string };

export interface ILLMProvider {
  readonly providerName: string;
  readonly modelName: string;
  
  streamChat(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
    options?: { signal?: AbortSignal; temperature?: number }
  ): AsyncGenerator<LLMStreamChunk, void, unknown>;
}
