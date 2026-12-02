import { ILLMProvider } from './llmProvider.interface';
import { GeminiProvider } from './geminiProvider';
import { MusicalIntelligenceProvider } from './musicalIntelligenceProvider';

export class LLMFactory {
  private static geminiInstance: GeminiProvider | null = null;
  private static musicalIntelligenceInstance: MusicalIntelligenceProvider | null = null;

  public static getProvider(): ILLMProvider {
    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    if (geminiKey) {
      if (!this.geminiInstance) {
        this.geminiInstance = new GeminiProvider(geminiKey);
      }
      return this.geminiInstance;
    }

    if (!this.musicalIntelligenceInstance) {
      this.musicalIntelligenceInstance = new MusicalIntelligenceProvider();
    }
    return this.musicalIntelligenceInstance;
  }
}
