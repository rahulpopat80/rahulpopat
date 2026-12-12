import crypto from 'node:crypto';
import type { AdminCredentialRecord } from './store.ts';

interface SessionEntry {
  username: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours
const activeSessions = new Map<string, SessionEntry>();

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

export function safeEqualString(a: string, b: string): boolean {
  const bufA = sha256Buffer(a);
  const bufB = sha256Buffer(b);
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashPassword(password: string): { salt: string; passwordHash: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, passwordHash: derived };
}

export function verifyPasswordHash(password: string, salt: string, expectedHashHex: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function getEnvAdminConfig(): { username: string; password: string } | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const password = (process.env.ADMIN_PASSWORD || '').trim();
  if (username && password) {
    return { username, password };
  }
  return null;
}

export function verifyAdminCredentials(
  username: string,
  password: string,
  storedCredential: AdminCredentialRecord | null,
): boolean {
  const cleanUser = username.trim();
  const cleanPass = password.trim();
  if (!cleanUser || !cleanPass) return false;

  // Configured environment secrets always take precedence
  const envCreds = getEnvAdminConfig();
  if (envCreds) {
    return (
      safeEqualString(cleanUser, envCreds.username) &&
      safeEqualString(cleanPass, envCreds.password)
    );
  }

  if (!storedCredential) return false;
  return (
    safeEqualString(cleanUser, storedCredential.username) &&
    verifyPasswordHash(cleanPass, storedCredential.salt, storedCredential.passwordHash)
  );
}

export function createSession(username: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, {
    username,
    expiresAt: Date.now() + SESSION_TTL_MS,
  });
  return token;
}

export function validateSessionToken(token: string | undefined): SessionEntry | null {
  if (!token) return null;
  const entry = activeSessions.get(token);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    activeSessions.delete(token);
    return null;
  }
  return entry;
}

export function revokeSession(token: string | undefined): void {
  if (token) {
    activeSessions.delete(token);
  }
}

export function extractBearerToken(authHeader: string | undefined): string | undefined {
  if (!authHeader) return undefined;
  const match = authHeader.match(/^Bearer\s+([A-Za-z0-9._-]+)$/i);
  return match ? match[1] : undefined;
}
