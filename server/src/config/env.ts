/**
 * SWAR Environment Configuration & Safety Policy
 * Enforces strict fail-closed separation between production and development/demo modes.
 */

export class EnvironmentConfig {
  /**
   * Returns true if running in production mode.
   * Fails closed: if SWAR_ENV is 'production' or NODE_ENV is 'production', production is enforced.
   */
  public static isProduction(): boolean {
    const nodeEnv = (process.env.NODE_ENV || '').trim().toLowerCase();
    const swarEnv = (process.env.SWAR_ENV || '').trim().toLowerCase();
    return nodeEnv === 'production' || swarEnv === 'production';
  }

  /**
   * Returns true only when demo features (fixtures, demo switching, demo seeding) are explicitly allowed.
   * Strictly disabled by default. Requires explicit SWAR_ALLOW_DEMO=true.
   */
  public static isDemoAllowed(): boolean {
    if (this.isProduction()) {
      return false;
    }

    const allowDemo = (process.env.SWAR_ALLOW_DEMO || '').trim().toLowerCase();
    return allowDemo === 'true' || allowDemo === '1';
  }

  /**
   * Assertion helper to throw if a restricted demo operation is attempted in production.
   */
  public static assertDemoAllowed(operationName = 'Demo operation'): void {
    if (this.isProduction()) {
      throw new Error(`[SECURITY] ${operationName} is strictly forbidden in production environments.`);
    }
    if (!this.isDemoAllowed()) {
      throw new Error(`[SECURITY] ${operationName} is currently disabled. Set SWAR_ALLOW_DEMO=true in development to enable.`);
    }
  }
}
