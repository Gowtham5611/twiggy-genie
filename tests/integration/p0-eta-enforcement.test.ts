import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { dishes, restaurants, users } from '@/db/schema';
import { calculateEtaMinutes } from '@/lib/cities';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';
import { addToCart } from '@/services/cart.service';
import { previewOrder } from '@/services/order.service';
import {
  getOrCreateConversation,
  mergeStickyRestrictions,
} from '@/services/restrictions.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];
const createdTokens: string[] = [];

afterAll(async () => {
  for (const t of createdTokens) await revokeRawToken(t).catch(() => {});
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('P0 integration: ETA enforcement, monotonic DB persistence, and "nuts" blocking', () => {
  it('enforces max_eta_minutes in addToCart & previewOrder, persists monotonically, and blocks peanut+tree_nut for "nuts"', async () => {
    const db = getDb();
    const { user, token } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: ['nuts', 'sesame'],
      city: 'Bengaluru',
    });
    createdUserIds.push(user.id);
    createdTokens.push(token);

    const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    expect(row).toBeDefined();

    // 1. Sticky maxEtaMinutes persists monotonically in Neon
    const conv = await getOrCreateConversation(row!.id, null, 'ETA test');
    const r1 = await mergeStickyRestrictions(conv.id, row!.diet, { maxEtaMinutes: 45 });
    expect(r1.maxEtaMinutes).toBe(45);
    const r2 = await mergeStickyRestrictions(conv.id, row!.diet, { maxEtaMinutes: 30 });
    expect(r2.maxEtaMinutes).toBe(30);
    const r3 = await mergeStickyRestrictions(conv.id, row!.diet, { maxEtaMinutes: 60 });
    expect(r3.maxEtaMinutes).toBe(30);

    // 2. Find a safe veg dish in Bengaluru (no peanut, no tree_nut, no egg)
    const openDishes = await db
      .select({ dish: dishes, rest: restaurants })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));

    const safePair = openDishes.find(
      (x) =>
        x.rest.city === 'Bengaluru' &&
        x.dish.vegType === 'veg' &&
        Array.isArray(x.dish.allergens) &&
        !x.dish.allergens.includes('peanut') &&
        !x.dish.allergens.includes('tree_nut') &&
        !x.dish.allergens.includes('egg') &&
        !/kaju|almond|badam|peanut|chikki|egg/i.test(x.dish.name),
    )!;
    const realEta = calculateEtaMinutes(
      safePair.dish.prepMinutes,
      safePair.rest.lat,
      safePair.rest.lng,
      row!.lat,
      row!.lng,
    ).eta_minutes;

    // 3. addToCart rejects when max_eta_minutes < realEta
    await expect(
      addToCart(row!, {
        dish_id: safePair.dish.id,
        quantity: 1,
        max_eta_minutes: Math.max(5, realEta - 1),
      }),
    ).rejects.toMatchObject({ code: 'ETA_EXCEEDED' });

    // 4. Add succeeds without cap, then previewOrder rejects when max_eta_minutes < realEta
    await addToCart(row!, { dish_id: safePair.dish.id, quantity: 1 });
    await expect(
      previewOrder(row!, { max_eta_minutes: Math.max(5, realEta - 1) }),
    ).rejects.toMatchObject({ code: 'ETA_EXCEEDED' });

    // 5. Profile "nuts" blocks BOTH peanut AND tree_nut dishes in real addToCart
    const peanutPair = openDishes.find(
      (x) =>
        x.rest.city === 'Bengaluru' &&
        x.dish.vegType === 'veg' &&
        x.dish.allergens?.includes('peanut'),
    )!;
    const treeNutPair = openDishes.find(
      (x) =>
        x.rest.city === 'Bengaluru' &&
        x.dish.vegType === 'veg' &&
        x.dish.allergens?.includes('tree_nut'),
    )!;
    await expect(addToCart(row!, { dish_id: peanutPair.dish.id, quantity: 1 })).rejects.toMatchObject({
      code: 'ALLERGEN_VIOLATION',
    });
    await expect(addToCart(row!, { dish_id: treeNutPair.dish.id, quantity: 1 })).rejects.toMatchObject({
      code: 'ALLERGEN_VIOLATION',
    });
  }, 30_000);
});
