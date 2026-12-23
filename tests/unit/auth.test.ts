import { describe, expect, it } from 'vitest';
import {
  MAX_PASSWORD_BYTES,
  assertPasswordValid,
  extractBearerToken,
  generateRawToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from '@/lib/auth';
import { calculateEtaMinutes, resolveCity } from '@/lib/cities';
import { evalTokenInputSchema, signupInputSchema } from '@/services/auth.service';

describe('auth helpers', () => {
  it('hashes and verifies a valid password with bcryptjs', async () => {
    const hash = await hashPassword('spicy-dosa-42');
    expect(hash).not.toBe('spicy-dosa-42');
    expect(hash.startsWith('$2')).toBe(true);
    expect(await verifyPassword('spicy-dosa-42', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
  });

  it('rejects passwords shorter than 8 characters', () => {
    expect(() => assertPasswordValid('short')).toThrow(/at least 8/i);
  });

  it('accepts an exact 72-byte ASCII password', async () => {
    const pw = 'a'.repeat(MAX_PASSWORD_BYTES);
    expect(Buffer.byteLength(pw, 'utf8')).toBe(72);
    const hash = await hashPassword(pw);
    expect(await verifyPassword(pw, hash)).toBe(true);
  });

  it('rejects a 73-byte ASCII password instead of truncating', async () => {
    const pw = 'a'.repeat(MAX_PASSWORD_BYTES + 1);
    expect(() => assertPasswordValid(pw)).toThrow(/72 UTF-8 bytes/i);
    await expect(hashPassword(pw)).rejects.toThrow(/72 UTF-8 bytes/i);
  });

  it('rejects multi-byte UTF-8 passwords over 72 bytes even under 72 characters', async () => {
    // Each emoji is 4 UTF-8 bytes: 19 emojis = 19 chars, 76 UTF-8 bytes.
    const emojiPassword = '🌶'.repeat(19);
    expect(emojiPassword.length).toBeLessThan(72);
    expect(Buffer.byteLength(emojiPassword, 'utf8')).toBe(76);
    expect(() => assertPasswordValid(emojiPassword)).toThrow(/72 UTF-8 bytes/i);
    await expect(hashPassword(emojiPassword)).rejects.toThrow(/72 UTF-8 bytes/i);
    expect(signupInputSchema.safeParse({
      email: 'test@example.com',
      password: emojiPassword,
      name: 'Test',
      address: '123 Main Rd',
      city: 'Bengaluru',
    }).success).toBe(false);
  });

  it('returns false when verifying a >72-byte password against a valid 72-byte hash', async () => {
    const base = 'b'.repeat(72);
    const hash = await hashPassword(base);
    expect(await verifyPassword(base + 'X', hash)).toBe(false);
  });

  it('generates prefixed random tokens and hashes deterministically with SHA-256', () => {
    const t1 = generateRawToken();
    const t2 = generateRawToken();
    expect(t1).toMatch(/^twg_/);
    expect(t1).not.toBe(t2);
    expect(hashToken(t1)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(t1)).toBe(hashToken(t1));
    expect(hashToken(t1)).not.toBe(hashToken(t2));
  });

  it('extracts bearer tokens case-insensitively', () => {
    expect(extractBearerToken('Bearer twg_abc123')).toBe('twg_abc123');
    expect(extractBearerToken('bearer twg_xyz')).toBe('twg_xyz');
    expect(extractBearerToken('Basic abc')).toBeNull();
    expect(extractBearerToken(null)).toBeNull();
  });
});

describe('city resolution and ETA math', () => {
  it('resolves supported cities case-insensitively and aliases', () => {
    expect(resolveCity('bengaluru')).toBe('Bengaluru');
    expect(resolveCity('Bangalore')).toBe('Bengaluru');
    expect(resolveCity('New Delhi')).toBe('Delhi');
    expect(resolveCity('Mumbai')).toBe('Mumbai');
    expect(resolveCity('Atlantis')).toBeNull();
  });

  it('computes ETA as prep_minutes plus distance-based travel time', () => {
    const eta = calculateEtaMinutes(15, 12.96801, 77.5871, 13.04221, 77.61355);
    expect(eta.distance_km).toBeGreaterThan(8);
    expect(eta.travel_minutes).toBeGreaterThanOrEqual(25);
    expect(eta.eta_minutes).toBe(15 + eta.travel_minutes);
  });
});

describe('evalTokenInputSchema', () => {
  it('accepts valid eval profiles with optional budget', () => {
    const ok = evalTokenInputSchema.safeParse({
      diet: 'jain',
      allergens: ['peanut', 'gluten'],
      city: 'Bengaluru',
      budget: 500,
    });
    expect(ok.success).toBe(true);
    const noBudget = evalTokenInputSchema.safeParse({
      diet: 'veg',
      allergens: [],
      city: 'Mumbai',
    });
    expect(noBudget.success).toBe(true);
  });

  it('rejects invalid diets and non-integer budgets', () => {
    expect(
      evalTokenInputSchema.safeParse({ diet: 'vegan', allergens: [], city: 'Pune' }).success,
    ).toBe(false);
    expect(
      evalTokenInputSchema.safeParse({
        diet: 'veg',
        allergens: [],
        city: 'Pune',
        budget: 250.5,
      }).success,
    ).toBe(false);
  });
});
