import { PrismaClient } from '@prisma/client';

export class DatabaseUnavailableError extends Error {
  public readonly code = 'DATABASE_UNAVAILABLE';
  public readonly statusCode = 503;

  constructor(message = 'PostgreSQL database connection is currently unavailable. SETU conversation persistence requires an active database.') {
    super(message);
    this.name = 'DatabaseUnavailableError';
  }
}

// Global singleton for PrismaClient to avoid multiple instances in dev/watch mode
declare global {
  // eslint-disable-next-line no-var
  var __swar_prisma__: PrismaClient | undefined;
}

export const prisma: PrismaClient = globalThis.__swar_prisma__ || new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
});

if (process.env.NODE_ENV !== 'production') {
  globalThis.__swar_prisma__ = prisma;
}

/**
 * Health check to verify real PostgreSQL connectivity without silent fallbacks.
 * Uses a fast raw SELECT 1 ping with a 3-second timeout.
 */
export async function verifyDatabaseConnection(): Promise<{ isConnected: boolean; error?: string }> {
  if (!process.env.DATABASE_URL) {
    return {
      isConnected: false,
      error: 'DATABASE_URL environment variable is not defined.'
    };
  }

  try {
    // Ping PostgreSQL directly
    await Promise.race([
      prisma.$queryRawUnsafe('SELECT 1'),
      new Promise((_, reject) => setTimeout(() => reject(new Error('PostgreSQL connection timeout (3000ms)')), 3000))
    ]);
    return { isConnected: true };
  } catch (err: any) {
    return {
      isConnected: false,
      error: err?.message || 'Failed to establish connection with PostgreSQL.'
    };
  }
}
