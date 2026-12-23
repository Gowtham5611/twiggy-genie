import { createHash, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { AppError } from '@/lib/errors';

export const MAX_PASSWORD_BYTES = 72;
export const MIN_PASSWORD_LENGTH = 8;
export const SESSION_COOKIE_NAME = 'twg_session';
export const TOKEN_PREFIX = 'twg_';
export const DEFAULT_TOKEN_TTL_HOURS = 24;
export const SESSION_TTL_HOURS = 24 * 7;

const BCRYPT_ROUNDS = 10;

export function assertPasswordValid(password: string): void {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new AppError(
      'INVALID_PASSWORD',
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
      400,
    );
  }
  // bcrypt ignores bytes past 72 UTF-8 bytes; reject explicitly instead of truncating.
  const byteLength = Buffer.byteLength(password, 'utf8');
  if (byteLength > MAX_PASSWORD_BYTES) {
    throw new AppError(
      'PASSWORD_TOO_LONG',
      `Password must not exceed ${MAX_PASSWORD_BYTES} UTF-8 bytes (got ${byteLength}).`,
      400,
    );
  }
}

export async function hashPassword(password: string): Promise<string> {
  assertPasswordValid(password);
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  if (typeof password !== 'string') return false;
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) return false;
  return bcrypt.compare(password, passwordHash);
}

export function generateRawToken(): string {
  return `${TOKEN_PREFIX}${randomBytes(32).toString('base64url')}`;
}

export function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function extractBearerToken(authorizationHeader: string | null): string | null {
  if (!authorizationHeader) return null;
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  return match?.[1]?.trim() || null;
}

export function getExpiryDate(hours: number): Date {
  return new Date(Date.now() + hours * 60 * 60 * 1000);
}
