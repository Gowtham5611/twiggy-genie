import { config } from 'dotenv';
import { inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { GET as getCartRoute } from '@/app/api/cart/route';
import { GET as getPublicMenuRoute } from '@/app/api/catalog/restaurants/[id]/route';
import { GET as getPublicListRoute } from '@/app/api/catalog/restaurants/route';
import { GET as getPersonalisedMenuRoute } from '@/app/api/restaurants/[id]/route';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';
import { addToCart } from '@/services/cart.service';
import { eq } from 'drizzle-orm';

config({ path: '.env.local' });

const createdUserIds: string[] = [];
const createdTokens: string[] = [];

afterAll(async () => {
  for (const t of createdTokens) {
    await revokeRawToken(t).catch(() => {});
  }
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('Cache safety: cross-user allergy isolation & public/private headers', () => {
  it('never leaks safety results between two users with different allergies on the same restaurant', async () => {
    const userA = await createEvalUserAndToken({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
    });
    const userB = await createEvalUserAndToken({
      diet: 'nonveg',
      allergens: ['dairy'],
      city: 'Bengaluru',
    });
    createdUserIds.push(userA.user.id, userB.user.id);
    createdTokens.push(userA.token, userB.token);

    // 1. Public catalog endpoint is edge-cacheable and strips ALL user/safety fields
    const pubListRes = await getPublicListRoute(
      new Request('http://localhost:3000/api/catalog/restaurants?city=Bengaluru&veg_only=true&limit=5'),
    );
    expect(pubListRes.status).toBe(200);
    expect(pubListRes.headers.get('cache-control')).toBe(
      'public, s-maxage=60, stale-while-revalidate=300',
    );
    const pubListJson = await pubListRes.json();
    expect(JSON.stringify(pubListJson)).not.toContain('safety_status');
    expect(JSON.stringify(pubListJson)).not.toContain('safety_reasons');

    // Even if a client sends Authorization + Cookie to /api/catalog/restaurants/R007,
    // response ignores them and contains zero user-specific safety data.
    const pubMenuRes = await getPublicMenuRoute(
      new Request('http://localhost:3000/api/catalog/restaurants/R007', {
        headers: {
          Authorization: `Bearer ${userA.token}`,
          Cookie: `twg_session=${userB.token}`,
        },
      }),
      { params: Promise.resolve({ id: 'R007' }) },
    );
    expect(pubMenuRes.status).toBe(200);
    expect(pubMenuRes.headers.get('cache-control')).toBe(
      'public, s-maxage=60, stale-while-revalidate=300',
    );
    const pubMenuJson = await pubMenuRes.json();
    expect(pubMenuJson.menu.length).toBeGreaterThan(0);
    expect(pubMenuJson.menu[0].safety_status).toBeUndefined();
    expect(pubMenuJson.menu[0].safety_reasons).toBeUndefined();

    // 2. Personalised /api/restaurants/R007 MUST be private, no-store and isolated per user
    const resA = await getPersonalisedMenuRoute(
      new Request('http://localhost:3000/api/restaurants/R007', {
        headers: { Authorization: `Bearer ${userA.token}` },
      }),
      { params: Promise.resolve({ id: 'R007' }) },
    );
    const resB = await getPersonalisedMenuRoute(
      new Request('http://localhost:3000/api/restaurants/R007', {
        headers: { Authorization: `Bearer ${userB.token}` },
      }),
      { params: Promise.resolve({ id: 'R007' }) },
    );

    expect(resA.status).toBe(200);
    expect(resB.status).toBe(200);
    expect(resA.headers.get('cache-control')).toBe('private, no-store');
    expect(resB.headers.get('cache-control')).toBe('private, no-store');

    const jsonA = await resA.json();
    const jsonB = await resB.json();

    const byIdA = new Map<string, any>(jsonA.menu.map((d: any) => [d.dish_id, d]));
    const byIdB = new Map<string, any>(jsonB.menu.map((d: any) => [d.dish_id, d]));

    // Find a peanut dish that is NOT dairy (so User A blocks it, User B allows it)
    const peanutOnly = jsonA.menu.find(
      (d: any) =>
        Array.isArray(d.allergens) &&
        d.allergens.includes('peanut') &&
        !d.allergens.includes('dairy'),
    );
    expect(peanutOnly).toBeDefined();
    expect(byIdA.get(peanutOnly.dish_id).safety_status).toBe('blocked');
    expect(byIdB.get(peanutOnly.dish_id).safety_status).toBe('safe');

    // Find a veg dairy dish that is NOT peanut/egg (so User A allows it, User B blocks it)
    const dairyVegOnly = jsonA.menu.find(
      (d: any) =>
        d.veg_type === 'veg' &&
        Array.isArray(d.allergens) &&
        d.allergens.includes('dairy') &&
        !d.allergens.includes('peanut') &&
        !d.allergens.includes('egg'),
    );
    expect(dairyVegOnly).toBeDefined();
    expect(byIdA.get(dairyVegOnly.dish_id).safety_status).toBe('safe');
    expect(byIdB.get(dairyVegOnly.dish_id).safety_status).toBe('blocked');

    // 3. Cart route is strictly private, no-store
    const cartRes = await getCartRoute(
      new Request('http://localhost:3000/api/cart', {
        headers: { Authorization: `Bearer ${userA.token}` },
      }),
    );
    expect(cartRes.status).toBe(200);
    expect(cartRes.headers.get('cache-control')).toBe('private, no-store');

    // 4. Cart mutation still checks live DB safety (rejects peanut dish for User A)
    const [rowA] = await getDb().select().from(users).where(eq(users.id, userA.user.id)).limit(1);
    await expect(addToCart(rowA!, { dish_id: peanutOnly.dish_id, quantity: 1 })).rejects.toMatchObject({
      code: 'ALLERGEN_VIOLATION',
    });
  }, 30_000);
});
