import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

/**
 * SWAR Admin Credentials Reset CLI
 *
 * Generates high-entropy random admin password & secret key, hashes both with
 * bcryptjs (12 salt rounds), and updates ONLY ADMIN_PASSWORD_HASH and
 * ADMIN_SECRET_KEY_HASH in server/.env while preserving all other variables
 * and file permissions.
 *
 * Plaintext values are written only to the local terminal stdout when run
 * directly via CLI and are never persisted or logged by application code.
 */

export const BCRYPT_SALT_ROUNDS = 12;

export interface GeneratedAdminCredentials {
  password: string;
  secretKey: string;
}

export interface ResetAdminHashesOptions {
  envPath?: string;
  password?: string;
  secretKey?: string;
  saltRounds?: number;
}

export interface ResetAdminHashesResult {
  envPath: string;
  password: string;
  secretKey: string;
  passwordHash: string;
  secretKeyHash: string;
  fileMode: number;
}

/**
 * Generate cryptographically secure, URL-safe random admin credentials.
 */
export function generateAdminCredentials(): GeneratedAdminCredentials {
  const password = crypto.randomBytes(24).toString('base64url');
  const secretKey = crypto.randomBytes(32).toString('base64url');
  return { password, secretKey };
}

/**
 * Replace an existing key=value entry in .env content or append it cleanly,
 * leaving all other lines, comments, and variables completely untouched.
 */
export function upsertEnvVarPreservingOthers(
  content: string,
  key: string,
  value: string
): string {
  const escapedKey = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lineRegex = new RegExp(`^${escapedKey}=.*$`, 'm');
  const nextLine = `${key}="${value}"`;

  if (lineRegex.test(content)) {
    return content.replace(lineRegex, nextLine);
  }

  if (!content) {
    return `${nextLine}\n`;
  }

  const needsNewline = !content.endsWith('\n');
  return `${content}${needsNewline ? '\n' : ''}${nextLine}\n`;
}

/**
 * Hash new admin credentials with bcryptjs (12 rounds) and update ONLY
 * ADMIN_PASSWORD_HASH and ADMIN_SECRET_KEY_HASH in the target .env file.
 */
export async function resetAdminHashes(
  options: ResetAdminHashesOptions = {}
): Promise<ResetAdminHashesResult> {
  const envPath = options.envPath || path.resolve(__dirname, '../../.env');
  const saltRounds = options.saltRounds ?? BCRYPT_SALT_ROUNDS;

  const generated =
    options.password && options.secretKey
      ? { password: options.password, secretKey: options.secretKey }
      : generateAdminCredentials();

  const passwordHash = await bcrypt.hash(generated.password, saltRounds);
  const secretKeyHash = await bcrypt.hash(generated.secretKey, saltRounds);

  let existingContent = '';
  let fileMode = 0o600;

  if (fs.existsSync(envPath)) {
    existingContent = fs.readFileSync(envPath, 'utf8');
    fileMode = fs.statSync(envPath).mode & 0o777;
  }

  let nextContent = upsertEnvVarPreservingOthers(
    existingContent,
    'ADMIN_PASSWORD_HASH',
    passwordHash
  );
  nextContent = upsertEnvVarPreservingOthers(
    nextContent,
    'ADMIN_SECRET_KEY_HASH',
    secretKeyHash
  );

  fs.writeFileSync(envPath, nextContent, { mode: fileMode });
  fs.chmodSync(envPath, fileMode);

  return {
    envPath,
    password: generated.password,
    secretKey: generated.secretKey,
    passwordHash,
    secretKeyHash,
    fileMode
  };
}

async function main(): Promise<void> {
  console.log('\n======================================================');
  console.log('🛡️  SWAR Admin Credentials Reset');
  console.log('======================================================');
  console.log('⏳ Generating random credentials and bcrypt hashes (12 rounds)...');

  const result = await resetAdminHashes();

  console.log(`\n✅ Updated ADMIN_PASSWORD_HASH and ADMIN_SECRET_KEY_HASH in ${result.envPath}`);
  console.log(`🛡️  Preserved file permissions (${result.fileMode.toString(8).padStart(4, '0')}) and all other .env entries.`);
  console.log('\nCopy these new plaintext credentials now (they are NOT stored anywhere):');
  console.log('------------------------------------------------------');
  console.log(`Admin Password   : ${result.password}`);
  console.log(`Admin Secret Key : ${result.secretKey}`);
  console.log('------------------------------------------------------');
  console.log('\nNext steps for Vercel Production:');
  console.log('1. Copy the new ADMIN_PASSWORD_HASH and ADMIN_SECRET_KEY_HASH values from server/.env.');
  console.log('2. Update those two environment variables in Vercel Project Settings -> Environment Variables (Production).');
  console.log('3. Keep ADMIN_NAME, ADMIN_EMAIL, and ADMIN_SESSION_SECRET unchanged, then redeploy.');
  console.log('======================================================\n');
}

if (require.main === module) {
  main().catch((err) => {
    console.error('❌ Admin reset failed:', err?.message || err);
    process.exit(1);
  });
}
