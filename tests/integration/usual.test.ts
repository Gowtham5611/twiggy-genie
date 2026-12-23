import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { dishes, restaurants, users } from '@/db/schema';
import { createEvalUserAndToken, updateUserProfile } from '@/services/auth.service';
import { addToCart } from '@/services/cart.service';
import { getYourUsualSuggestions } from '@/services/memory.service';
import { placeOrder, previewOrder } from '@/services/order.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('Bonus 1: Your usual (real past orders + live safety re-check)', () => {
  it('suggests ordered dishes and re-checks them when user profile allergens change', async () => {
    const db = getDb();
    const { user } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    createdUserIds.push(user.id);

    const [userRow] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!userRow) throw new Error('User missing');

    // Empty history -> empty suggestions
    expect(await getYourUsualSuggestions(userRow)).toEqual([]);

    // Pick an open veg dish WITH dairy allergen so we can test profile change blocking it later
    const openRows = await db
      .select({ dish: dishes })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));
    const dairyVegDish = openRows.find(
      (r) => r.dish.vegType === 'veg' && r.dish.allergens?.includes('dairy'),
    )!.dish;

    await addToCart(userRow, { dish_id: dairyVegDish.id, quantity: 1 });
    const preview = await previewOrder(userRow, {});
    await placeOrder(userRow, preview.confirmation_id!);

    // Initially safe -> appears in usuals
    const initial = await getYourUsualSuggestions(userRow);
    expect(initial.length).toBe(1);
    expect(initial[0]!.dish_id).toBe(dairyVegDish.id);
    expect(initial[0]!.safe).toBe(true);

    // User develops a dairy allergy -> MUST now be excluded from safe usuals!
    await updateUserProfile(userRow.id, { allergens: ['dairy'] });
    const [updatedUser] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    expect(await getYourUsualSuggestions(updatedUser!)).toEqual([]);

    // With includeBlocked=true, shows honest blocked reason
    const withBlocked = await getYourUsualSuggestions(updatedUser!, { includeBlocked: true });
    expect(withBlocked.length).toBe(1);
    expect(withBlocked[0]!.safe).toBe(false);
    expect(withBlocked[0]!.blocked_code).toBe('ALLERGEN_VIOLATION');
  }, 30_000);
});
