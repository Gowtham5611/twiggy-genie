import { randomUUID } from 'node:crypto';
import { and, eq, gt, isNull } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { z } from 'zod';
import { getDb } from '@/db';
import { tokens, users, type Diet, type UserRow } from '@/db/schema';
import {
  DEFAULT_TOKEN_TTL_HOURS,
  MAX_PASSWORD_BYTES,
  SESSION_COOKIE_NAME,
  SESSION_TTL_HOURS,
  extractBearerToken,
  generateRawToken,
  getExpiryDate,
  hashPassword,
  hashToken,
  verifyPassword,
} from '@/lib/auth';
import {
  DEFAULT_CITY_COORDS,
  SUPPORTED_CITIES,
  resolveAddressCoords,
  resolveCity,
} from '@/lib/cities';
import { AppError } from '@/lib/errors';

export const DIET_VALUES = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;

export const evalTokenInputSchema = z.object({
  diet: z.enum(DIET_VALUES),
  allergens: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  city: z.string().trim().min(1).max(60),
  budget: z.number().int().positive().max(100_000).optional(),
});

export const signupInputSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long.')
    .refine(
      (value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES,
      `Password must not exceed ${MAX_PASSWORD_BYTES} UTF-8 bytes.`,
    ),
  name: z.string().trim().min(1).max(100),
  address: z.string().trim().min(3).max(300),
  city: z.string().trim().min(1).max(60),
  diet: z.enum(DIET_VALUES).default('veg'),
  allergens: z.array(z.string().trim().min(1).max(40)).max(30).default([]),
  default_budget: z.number().int().positive().max(100_000).nullable().optional(),
});

export const loginInputSchema = z.object({
  email: z.string().trim().email().max(255),
  password: z
    .string()
    .min(1)
    .refine(
      (value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES,
      `Password must not exceed ${MAX_PASSWORD_BYTES} UTF-8 bytes.`,
    ),
});

export const updateProfileInputSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  address: z.string().trim().min(3).max(300).optional(),
  city: z.string().trim().min(1).max(60).optional(),
  diet: z.enum(DIET_VALUES).optional(),
  allergens: z.array(z.string().trim().min(1).max(40)).max(30).optional(),
  default_budget: z.number().int().positive().max(100_000).nullable().optional(),
});

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  diet: Diet;
  allergens: string[];
  default_budget: number | null;
  avatar_preset: string | null;
  has_avatar_upload: boolean;
  is_eval_user: boolean;
}

export function toPublicUser(user: UserRow): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    address: user.address,
    city: user.city,
    lat: user.lat,
    lng: user.lng,
    diet: user.diet,
    allergens: user.allergens,
    default_budget: user.defaultBudget,
    avatar_preset: user.avatarPreset ?? 'chef',
    has_avatar_upload: Boolean(user.avatarDataUrl),
    is_eval_user: user.isEvalUser,
  };
}

function normalizeAllergenList(allergens: string[]): string[] {
  const unique = new Set(allergens.map((a) => a.trim().toLowerCase()).filter(Boolean));
  return [...unique];
}

function requireSupportedCity(rawCity: string) {
  const resolved = resolveCity(rawCity);
  if (!resolved) {
    throw new AppError(
      'UNSUPPORTED_CITY',
      `Unsupported city "${rawCity}". Supported cities: ${SUPPORTED_CITIES.join(', ')}.`,
      400,
    );
  }
  return resolved;
}

async function issueToken(
  userId: string,
  kind: 'session' | 'mcp' | 'eval',
  ttlHours: number,
  label?: string,
): Promise<{ token: string; expiresAt: Date }> {
  const db = getDb();
  const rawToken = generateRawToken();
  const tokenHash = hashToken(rawToken);
  const expiresAt = getExpiryDate(ttlHours);

  await db.insert(tokens).values({
    userId,
    tokenHash,
    kind,
    label: label ?? null,
    expiresAt,
  });

  return { token: rawToken, expiresAt };
}

export async function createEvalUserAndToken(
  rawInput: unknown,
): Promise<{ token: string; user: PublicUser; expires_at: string }> {
  const parsed = evalTokenInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      'INVALID_EVAL_PROFILE',
      parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
      400,
    );
  }

  const city = requireSupportedCity(parsed.data.city);
  const coords = DEFAULT_CITY_COORDS[city];
  const email = `eval-${randomUUID()}@eval.twiggy.local`;
  // Eval users authenticate via bearer tokens only; store a random unguessable bcrypt hash.
  const passwordHash = await hashPassword(`eval_${randomUUID()}`);

  const db = getDb();
  const [user] = await db
    .insert(users)
    .values({
      email,
      passwordHash,
      name: `Eval User (${city})`,
      address: coords.defaultAddress,
      city,
      lat: coords.lat,
      lng: coords.lng,
      diet: parsed.data.diet,
      allergens: normalizeAllergenList(parsed.data.allergens),
      defaultBudget: parsed.data.budget ?? null,
      isEvalUser: true,
    })
    .returning();

  if (!user) {
    throw new AppError('EVAL_USER_CREATE_FAILED', 'Could not create eval user.', 500);
  }

  const { token, expiresAt } = await issueToken(
    user.id,
    'eval',
    DEFAULT_TOKEN_TTL_HOURS,
    `eval:${city}:${parsed.data.diet}`,
  );

  return {
    token,
    user: toPublicUser(user),
    expires_at: expiresAt.toISOString(),
  };
}

export async function signupUser(
  rawInput: unknown,
): Promise<{ user: PublicUser; token: string; expiresAt: Date }> {
  const parsed = signupInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      'INVALID_SIGNUP',
      parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
      400,
    );
  }

  const email = parsed.data.email.toLowerCase();
  const city = requireSupportedCity(parsed.data.city);
  const coords = resolveAddressCoords(city, parsed.data.address);
  const db = getDb();

  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (existing) {
    throw new AppError('EMAIL_IN_USE', 'An account with this email already exists.', 409);
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const [user] = await db
    .insert(users)
    .values({
      email,
      passwordHash,
      name: parsed.data.name,
      address: parsed.data.address,
      city,
      lat: coords.lat,
      lng: coords.lng,
      diet: parsed.data.diet,
      allergens: normalizeAllergenList(parsed.data.allergens),
      defaultBudget: parsed.data.default_budget ?? null,
      isEvalUser: false,
    })
    .returning();

  if (!user) {
    throw new AppError('SIGNUP_FAILED', 'Could not create account.', 500);
  }

  const { token, expiresAt } = await issueToken(user.id, 'session', SESSION_TTL_HOURS, 'web');
  return { user: toPublicUser(user), token, expiresAt };
}

export async function loginUser(
  rawInput: unknown,
): Promise<{ user: PublicUser; token: string; expiresAt: Date }> {
  const parsed = loginInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      'INVALID_LOGIN',
      parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
      400,
    );
  }

  const email = parsed.data.email.toLowerCase();
  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (!user) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
  }

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) {
    throw new AppError('INVALID_CREDENTIALS', 'Invalid email or password.', 401);
  }

  const { token, expiresAt } = await issueToken(user.id, 'session', SESSION_TTL_HOURS, 'web');
  return { user: toPublicUser(user), token, expiresAt };
}

export async function verifyRawToken(rawToken: string | null): Promise<UserRow | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const db = getDb();
  const now = new Date();

  const [row] = await db
    .select({ user: users })
    .from(tokens)
    .innerJoin(users, eq(tokens.userId, users.id))
    .where(
      and(
        eq(tokens.tokenHash, tokenHash),
        isNull(tokens.revokedAt),
        gt(tokens.expiresAt, now),
      ),
    )
    .limit(1);

  return row?.user ?? null;
}

export async function verifyRequestUser(request: Request): Promise<UserRow | null> {
  const bearer = extractBearerToken(request.headers.get('authorization'));
  if (bearer) {
    return verifyRawToken(bearer);
  }
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  return verifyRawToken(sessionToken);
}

export async function requireRequestUser(request: Request): Promise<UserRow> {
  const user = await verifyRequestUser(request);
  if (!user) {
    throw new AppError('UNAUTHORIZED', 'Valid session or bearer token required.', 401);
  }
  return user;
}

export async function revokeRawToken(rawToken: string | null): Promise<void> {
  if (!rawToken) return;
  const db = getDb();
  await db
    .update(tokens)
    .set({ revokedAt: new Date() })
    .where(eq(tokens.tokenHash, hashToken(rawToken)));
}

export async function updateUserProfile(
  userId: string,
  rawInput: unknown,
): Promise<PublicUser> {
  const parsed = updateProfileInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError(
      'INVALID_PROFILE',
      parsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; '),
      400,
    );
  }

  const updates: Partial<typeof users.$inferInsert> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.address !== undefined) updates.address = parsed.data.address;
  if (parsed.data.diet !== undefined) updates.diet = parsed.data.diet;
  if (parsed.data.allergens !== undefined) {
    updates.allergens = normalizeAllergenList(parsed.data.allergens);
  }
  if (parsed.data.default_budget !== undefined) {
    updates.defaultBudget = parsed.data.default_budget;
  }
  const db = getDb();
  let effectiveCity = null as ReturnType<typeof resolveCity>;
  if (parsed.data.city !== undefined) {
    effectiveCity = requireSupportedCity(parsed.data.city);
  }
  if (parsed.data.address !== undefined || effectiveCity !== null) {
    const [existingUser] = await db
      .select({ city: users.city, address: users.address })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);
    if (!existingUser) throw new AppError('NOT_FOUND', 'User not found.', 404);
    const nextCity = effectiveCity ?? resolveCity(existingUser.city) ?? 'Bengaluru';
    const nextAddress = parsed.data.address ?? existingUser.address;
    const coords = resolveAddressCoords(nextCity, nextAddress);
    updates.city = nextCity;
    updates.address = nextAddress;
    updates.lat = coords.lat;
    updates.lng = coords.lng;
  }
  if (Object.keys(updates).length === 0) {
    const [existing] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!existing) throw new AppError('NOT_FOUND', 'User not found.', 404);
    return toPublicUser(existing);
  }

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning();

  if (!updated) throw new AppError('NOT_FOUND', 'User not found.', 404);
  return toPublicUser(updated);
}
