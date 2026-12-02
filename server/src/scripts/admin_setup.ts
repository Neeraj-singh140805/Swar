import readline from 'readline';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

/**
 * SWAR Admin Setup CLI
 * Prompts owner for Admin Name, Password, and Secret Key.
 * Securely hashes credentials with bcrypt and stores hashes in server/.env.
 * Never prints or logs plain text passwords/keys.
 */

function askQuestion(query: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    if (hidden && process.stdin.isTTY) {
      process.stdout.write(query);
      const stdin = process.stdin;
      let input = '';
      
      const onData = (char: Buffer) => {
        const str = char.toString('utf-8');
        switch (str) {
          case '\n':
          case '\r':
          case '\u0004': // EOF
            stdin.pause();
            break;
          case '\u0003': // Ctrl+C
            process.exit(1);
            break;
          case '\u007f': // Backspace
          case '\b':
            if (input.length > 0) {
              input = input.slice(0, -1);
              process.stdout.write('\b \b');
            }
            break;
          default:
            input += str;
            process.stdout.write('*');
            break;
        }
      };

      stdin.on('data', onData);

      rl.question('', () => {
        stdin.removeListener('data', onData);
        process.stdout.write('\n');
        rl.close();
        resolve(input.trim());
      });
    } else {
      rl.question(query, (answer) => {
        rl.close();
        resolve(answer.trim());
      });
    }
  });
}

async function main() {
  console.log('\n======================================================');
  console.log('🛡️  SWAR Platform Owner & Admin Setup Wizard');
  console.log('======================================================');
  console.log('This script configures the dedicated platform owner credentials.');
  console.log('Credentials are encrypted with bcrypt (12 rounds) and written');
  console.log('to server/.env. Plain-text values are never stored or logged.\n');

  const adminName = await askQuestion('👤 Enter Admin Name (e.g. admin or neeraj): ');
  if (!adminName) {
    console.error('❌ Error: Admin Name cannot be empty.');
    process.exit(1);
  }

  const password = await askQuestion('🔑 Enter Admin Password: ', true);
  if (!password || password.length < 8) {
    console.error('❌ Error: Password must be at least 8 characters.');
    process.exit(1);
  }

  const confirmPassword = await askQuestion('🔑 Confirm Admin Password: ', true);
  if (password !== confirmPassword) {
    console.error('❌ Error: Passwords do not match.');
    process.exit(1);
  }

  const secretKey = await askQuestion('🔐 Enter Special Secret Key (high-entropy passphrase): ', true);
  if (!secretKey || secretKey.length < 10) {
    console.error('❌ Error: Secret Key must be at least 10 characters.');
    process.exit(1);
  }

  const confirmSecretKey = await askQuestion('🔐 Confirm Special Secret Key: ', true);
  if (secretKey !== confirmSecretKey) {
    console.error('❌ Error: Secret keys do not match.');
    process.exit(1);
  }

  console.log('\n⏳ Generating high-security bcrypt hashes (salt rounds: 12)...');
  const passwordHash = await bcrypt.hash(password, 12);
  const secretKeyHash = await bcrypt.hash(secretKey, 12);
  const adminSessionSecret = crypto.randomBytes(48).toString('hex');

  // Path to server .env
  const envPath = path.resolve(__dirname, '../../.env');
  let envContent = '';
  if (fs.existsSync(envPath)) {
    envContent = fs.readFileSync(envPath, 'utf8');
  }

  // Helper to replace or append env variable
  function setEnvVar(content: string, key: string, value: string): string {
    const regex = new RegExp(`^${key}=.*$`, 'm');
    const line = `${key}="${value}"`;
    if (regex.test(content)) {
      return content.replace(regex, line);
    }
    return content ? `${content.trim()}\n${line}\n` : `${line}\n`;
  }

  envContent = setEnvVar(envContent, 'ADMIN_NAME', adminName);
  envContent = setEnvVar(envContent, 'ADMIN_PASSWORD_HASH', passwordHash);
  envContent = setEnvVar(envContent, 'ADMIN_SECRET_KEY_HASH', secretKeyHash);
  
  if (!/ADMIN_SESSION_SECRET=/.test(envContent)) {
    envContent = setEnvVar(envContent, 'ADMIN_SESSION_SECRET', adminSessionSecret);
  }
  if (!/JWT_SECRET=/.test(envContent)) {
    envContent = setEnvVar(envContent, 'JWT_SECRET', crypto.randomBytes(32).toString('hex'));
  }

  fs.writeFileSync(envPath, envContent, { mode: 0o600 });

  console.log('✅ Admin credentials successfully hashed and written to server/.env!');
  console.log(`👤 Admin Name: ${adminName}`);
  console.log('🔑 Password: [PROTECTED & HASHED]');
  console.log('🔐 Secret Key: [PROTECTED & HASHED]');
  console.log('🛡️  File permissions set to 0600 (owner read/write only).');
  console.log('\nYou can now log in at /login by selecting the "Admin" tab.');
  console.log('======================================================\n');
}

main().catch((err) => {
  console.error('❌ Admin setup failed:', err.message);
  process.exit(1);
});
