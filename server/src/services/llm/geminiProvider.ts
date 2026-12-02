import { ILLMProvider, LLMMessage, LLMToolDefinition, LLMStreamChunk, TokenUsage } from './llmProvider.interface';

export class GeminiProvider implements ILLMProvider {
  public readonly providerName = 'google-gemini';
  public readonly modelName = 'gemini-2.5-flash';
  private apiKey: string;

  constructor(apiKey?: string) {
    this.apiKey = apiKey || process.env.GEMINI_API_KEY || '';
  }

  public isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0);
  }

  public async *streamChat(
    messages: LLMMessage[],
    tools?: LLMToolDefinition[],
    options?: { signal?: AbortSignal; temperature?: number }
  ): AsyncGenerator<LLMStreamChunk, void, unknown> {
    if (!this.isConfigured()) {
      yield { type: 'error', error: 'Gemini API key is not configured.' };
      return;
    }

    // Separate system instruction from conversation turns
    const systemMessages = messages.filter(m => m.role === 'system');
    const systemText = systemMessages.map(m => m.content).join('\n\n');
    const conversationMessages = messages.filter(m => m.role !== 'system');

    // Build Gemini contents payload
    const contents = conversationMessages.map(m => {
      if (m.role === 'user') {
        return { role: 'user', parts: [{ text: m.content }] };
      }
      if (m.role === 'assistant') {
        const parts: any[] = [];
        if (m.content) parts.push({ text: m.content });
        if (m.toolCalls && m.toolCalls.length > 0) {
          for (const tc of m.toolCalls) {
            parts.push({
              functionCall: {
                name: tc.name,
                args: tc.arguments
              }
            });
          }
        }
        return { role: 'model', parts };
      }
      if (m.role === 'tool') {
        return {
          role: 'function',
          parts: [{
            functionResponse: {
              name: m.name || 'tool_result',
              response: { content: m.content }
            }
          }]
        };
      }
      return { role: 'user', parts: [{ text: m.content }] };
    });

    // Build function declarations if tools are provided
    let functionDeclarations: any[] | undefined = undefined;
    if (tools && tools.length > 0) {
      functionDeclarations = tools.map(t => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }));
    }

    const payload: any = {
      contents,
      generationConfig: {
        temperature: options?.temperature ?? 0.7,
        maxOutputTokens: 2048
      }
    };

    if (systemText) {
      payload.systemInstruction = {
        parts: [{ text: systemText }]
      };
    }

    if (functionDeclarations) {
      payload.tools = [{ functionDeclarations }];
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${this.modelName}:streamGenerateContent?alt=sse&key=${this.apiKey}`;

    let promptTokensEst = Math.round(JSON.stringify(contents).length / 4);
    let completionTokensEst = 0;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: options?.signal
      });

      if (!response.ok) {
        const errBody = await response.text();
        yield { type: 'error', error: `Gemini API error (${response.status}): ${errBody}` };
        return;
      }

      if (!response.body) {
        yield { type: 'error', error: 'No response body stream received from Gemini API.' };
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data:')) continue;
          const jsonStr = trimmed.slice(5).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;

          try {
            const data = JSON.parse(jsonStr);
            const candidate = data.candidates?.[0];
            const parts = candidate?.content?.parts;

            if (parts && Array.isArray(parts)) {
              for (const part of parts) {
                if (part.text) {
                  completionTokensEst += Math.round(part.text.length / 4);
                  yield { type: 'token', content: part.text };
                }
                if (part.functionCall) {
                  const callId = `call_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
                  yield {
                    type: 'tool_call',
                    toolCall: {
                      id: callId,
                      name: part.functionCall.name,
                      arguments: part.functionCall.args || {}
                    }
                  };
                }
              }
            }
          } catch {
            // Ignore malformed chunk
          }
        }
      }

      const usage: TokenUsage = {
        promptTokens: promptTokensEst,
        completionTokens: completionTokensEst,
        totalTokens: promptTokensEst + completionTokensEst,
        estimatedCostUsd: (promptTokensEst * 0.000000075) + (completionTokensEst * 0.0000003)
      };

      yield { type: 'done', usage };

    } catch (err: any) {
      if (err.name === 'AbortError') {
        return;
      }
      yield { type: 'error', error: `Gemini communication failure: ${err.message}` };
    }
  }
}
