import { dailyDb } from '../db/daily.database';
import { aiContentService } from './aiContent.service';

export class DailyScheduler {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  public init(): void {
    console.log('[DailyScheduler] Initializing UTC daily AI content engine...');
    
    // Check and generate on startup if today's content is missing
    this.runDailyGeneration(false).catch(err => {
      console.warn('[DailyScheduler] Startup generation run encountered notice:', err.message);
    });

    // Schedule next run for 00:05 UTC
    this.scheduleNextUtcRun();
  }

  private scheduleNextUtcRun(): void {
    if (this.timer) clearTimeout(this.timer);

    const now = new Date();
    const nextUtc = new Date(now);
    nextUtc.setUTCHours(0, 5, 0, 0);

    // If 00:05 UTC has already passed today, schedule for tomorrow
    if (nextUtc.getTime() <= now.getTime()) {
      nextUtc.setUTCDate(nextUtc.getUTCDate() + 1);
    }

    const msUntilRun = nextUtc.getTime() - now.getTime();
    console.log(`[DailyScheduler] Next scheduled generation run in ${(msUntilRun / (1000 * 60)).toFixed(1)} minutes (at ${nextUtc.toISOString()})`);

    this.timer = setTimeout(async () => {
      await this.runDailyGeneration(false);
      this.scheduleNextUtcRun();
    }, msUntilRun);
  }

  /**
   * Generates daily content for all currently active genres in settings
   */
  public async runDailyGeneration(force = false): Promise<{ successfulGenres: string[]; failedGenres: string[] }> {
    if (this.isRunning) {
      console.log('[DailyScheduler] Generation job already in progress, skipping concurrent run.');
      return { successfulGenres: [], failedGenres: [] };
    }

    this.isRunning = true;
    const settings = dailyDb.getSettings();
    const todayUtc = new Date().toISOString().slice(0, 10);
    const activeGenres = settings.activeGenres || [];

    const successfulGenres: string[] = [];
    const failedGenres: string[] = [];

    console.log(`[DailyScheduler] Running daily AI content generation for ${activeGenres.length} genres on ${todayUtc}...`);

    for (const genre of activeGenres) {
      try {
        await aiContentService.generateDailyContentForGenre(genre, todayUtc, force);
        successfulGenres.push(genre);
      } catch (err: any) {
        console.error(`[DailyScheduler] Error generating daily content for ${genre}:`, err.message);
        failedGenres.push(genre);
      }
    }

    console.log(`[DailyScheduler] Daily generation complete. Success: ${successfulGenres.length}, Failed: ${failedGenres.length}`);
    this.isRunning = false;

    return { successfulGenres, failedGenres };
  }
}

export const dailyScheduler = new DailyScheduler();
