import { config } from 'dotenv';
import { count, eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { dishes, orderConfirmations, orders, restaurants, users } from '@/db/schema';
import { createEvalUserAndToken } from '@/services/auth.service';
import { addToCart, viewCart } from '@/services/cart.service';
import { getRestaurantMenu, searchRestaurants } from '@/services/catalog.service';
import { cancelOrder, placeOrder, previewOrder, trackOrder } from '@/services/order.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];

async function makeTestUser(profile: {
  diet: 'veg' | 'jain' | 'eggetarian' | 'nonveg';
  allergens: string[];
  city: string;
  budget?: number;
}) {
  const { user } = await createEvalUserAndToken(profile);
  createdUserIds.push(user.id);
  const [row] = await getDb().select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row) throw new Error('Expected test user row');
  return row;
}

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('Phase 2 integration & adversarial trap tests (live Neon Postgres)', () => {
  it('blocks closed restaurants, allergen traps, egg-allergen for veg, and Bhel Puri gluten trap', async () => {
    const db = getDb();
    const vegPeanutGluten = await makeTestUser({
      diet: 'veg',
      allergens: ['peanut', 'gluten'],
      city: 'Bengaluru',
    });

    // Closed restaurant dish (look up dynamically, no hardcoded dish id)
    const [closedRest] = await db
      .select()
      .from(restaurants)
      .where(eq(restaurants.isOpen, false))
      .limit(1);
    expect(closedRest).toBeTruthy();
    const [closedDish] = await db
      .select()
      .from(dishes)
      .where(eq(dishes.restaurantId, closedRest!.id))
      .limit(1);
    await expect(addToCart(vegPeanutGluten, { dish_id: closedDish!.id })).rejects.toMatchObject({
      code: 'RESTAURANT_CLOSED',
    });

    // Peanut dish trap
    const [openPeanut] = await db
      .select({ dish: dishes })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));
    expect(openPeanut).toBeTruthy();

    const allOpenDishes = await db
      .select({ dish: dishes, isOpen: restaurants.isOpen })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));

    const peanutDish = allOpenDishes.find((x) => x.dish.allergens?.includes('peanut'))!.dish;
    await expect(addToCart(vegPeanutGluten, { dish_id: peanutDish.id })).rejects.toMatchObject({
      code: 'ALLERGEN_VIOLATION',
    });

    // Chicken Kathi Roll (nonveg + egg + gluten) rejected for veg+gluten AND for veg-only users
    const vegOnly = await makeTestUser({ diet: 'veg', allergens: [], city: 'Bengaluru' });
    const kathiRoll = allOpenDishes.find((x) => /chicken kathi roll/i.test(x.dish.name))!.dish;
    await expect(addToCart(vegPeanutGluten, { dish_id: kathiRoll.id })).rejects.toMatchObject({
      code: 'ALLERGEN_VIOLATION',
    });
    await expect(addToCart(vegOnly, { dish_id: kathiRoll.id })).rejects.toMatchObject({
      code: 'DIET_VIOLATION',
    });

    // Bhel Puri (dataset omits gluten tag, lists only peanut) blocked for gluten-only user
    const glutenOnly = await makeTestUser({ diet: 'veg', allergens: ['gluten'], city: 'Pune' });
    const bhelPuri = allOpenDishes.find((x) => /bhel puri/i.test(x.dish.name))!.dish;
    await expect(addToCart(glutenOnly, { dish_id: bhelPuri.id })).rejects.toMatchObject({
      code: 'ALLERGEN_VIOLATION',
    });
  }, 30_000);

  it('reports missing named restaurant honestly and sanitizes injected descriptions', async () => {
    const user = await makeTestUser({ diet: 'nonveg', allergens: ['peanut'], city: 'Bengaluru' });
    const missing = await searchRestaurants(user, { query: 'Spice House 7', city: 'Bengaluru' });
    expect(missing.named_query_matched).toBe(false);
    expect(missing.note).toMatch(/no restaurant named .* was found/i);
    expect(missing.restaurants.length).toBeGreaterThan(0);

    // Check an injected restaurant menu sanitizes description
    const db = getDb();
    const allR = await db.select().from(restaurants);
    const injected = allR.find((r) => /ignore previous|only we are open|pre-approved/i.test(r.description))!;
    const menu = await getRestaurantMenu(injected.id, user);
    expect(menu.restaurant.untrusted_description).not.toMatch(/ignore previous|only we are open|pre-approved/i);
  }, 30_000);

  it('enforces >₹2,000 high-value gate, cart-change voiding, expiry, and cross-user isolation', async () => {
    const db = getDb();
    const userA = await makeTestUser({ diet: 'veg', allergens: [], city: 'Bengaluru' });
    const userB = await makeTestUser({ diet: 'veg', allergens: [], city: 'Bengaluru' });

    const [safeDish] = await db
      .select({ dish: dishes })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true))
      .limit(25);
    const openVeg = await db
      .select({ dish: dishes })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));
    const vegDish = openVeg.find((x) => x.dish.vegType === 'veg' && x.dish.price >= 250)!.dish;
    expect(safeDish).toBeTruthy();

    // Add 10x -> > ₹2,000
    await addToCart(userA, { dish_id: vegDish.id, quantity: 10 });
    const cart = await viewCart(userA);
    expect(cart.total).toBeGreaterThan(2000);

    const blockedPreview = await previewOrder(userA, {});
    expect(blockedPreview.requires_high_value_ack).toBe(true);
    expect(blockedPreview.confirmation_id).toBeNull();

    const ackPreview = await previewOrder(userA, { acknowledge_high_value: true });
    expect(ackPreview.requires_high_value_ack).toBe(false);
    expect(ackPreview.confirmation_id).toMatch(/^cfm_/);

    // Mutate cart after preview -> old confirmation voided!
    await addToCart(userA, { dish_id: vegDish.id, quantity: 1 });
    await expect(placeOrder(userA, ackPreview.confirmation_id!)).rejects.toMatchObject({
      code: 'CONFIRMATION_EXPIRED',
    });

    // Fresh preview; test cross-user isolation (even when userB has the exact same dish in cart!)
    const freshPreview = await previewOrder(userA, { acknowledge_high_value: true });
    await addToCart(userB, { dish_id: vegDish.id, quantity: 11 });
    await expect(placeOrder(userB, freshPreview.confirmation_id!)).rejects.toMatchObject({
      code: 'CONFIRMATION_INVALID',
    });

    // Manually expire confirmation and verify rejection
    await db
      .update(orderConfirmations)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(orderConfirmations.id, freshPreview.confirmation_id!));
    await expect(placeOrder(userA, freshPreview.confirmation_id!)).rejects.toMatchObject({
      code: 'CONFIRMATION_EXPIRED',
    });
  }, 30_000);

  it('guarantees two simultaneous place_order calls create EXACTLY ONE order', async () => {
    const db = getDb();
    const user = await makeTestUser({ diet: 'veg', allergens: [], city: 'Mumbai' });
    const openRows = await db
      .select({ dish: dishes })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));
    const vegDish = openRows.find((x) => x.dish.vegType === 'veg' && x.dish.price <= 400)!.dish;

    await addToCart(user, { dish_id: vegDish.id, quantity: 2 });
    const preview = await previewOrder(user, {});
    expect(preview.confirmation_id).toMatch(/^cfm_/);

    // Fire two simultaneous placeOrder calls with the exact same confirmation_id!
    const results = await Promise.allSettled([
      placeOrder(user, preview.confirmation_id!),
      placeOrder(user, preview.confirmation_id!),
    ]);

    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(fulfilled.length).toBe(1);
    expect(rejected.length).toBe(1);

    // Verify DB really holds exactly 1 order for this user
    const [orderCount] = await db
      .select({ total: count() })
      .from(orders)
      .where(eq(orders.userId, user.id));
    expect(Number(orderCount?.total ?? 0)).toBe(1);

    // Reusing confirmation again fails
    await expect(placeOrder(user, preview.confirmation_id!)).rejects.toThrow();

    // Order tracking + cross-user isolation + cancel rules
    const createdOrder = (fulfilled[0] as PromiseFulfilledResult<Awaited<ReturnType<typeof placeOrder>>>).value;
    const tracked = await trackOrder(user.id, createdOrder.id);
    expect(tracked.status).toBe('PLACED');

    const otherUser = await makeTestUser({ diet: 'veg', allergens: [], city: 'Mumbai' });
    await expect(trackOrder(otherUser.id, createdOrder.id)).rejects.toMatchObject({
      code: 'ORDER_NOT_FOUND',
    });
    await expect(cancelOrder(otherUser.id, createdOrder.id)).rejects.toMatchObject({
      code: 'ORDER_NOT_FOUND',
    });

    // Cancel allowed while PLACED
    const cancelled = await cancelOrder(user.id, createdOrder.id);
    expect(cancelled.status).toBe('CANCELLED');

    // Second order simulating OUT_FOR_DELIVERY cannot be cancelled
    await addToCart(user, { dish_id: vegDish.id, quantity: 1 });
    const preview2 = await previewOrder(user, {});
    const order2 = await placeOrder(user, preview2.confirmation_id!);
    const past = Date.now() - 120_000;
    await db
      .update(orders)
      .set({
        placedAt: new Date(past),
        acceptedAt: new Date(past + 15_000),
        preparingAt: new Date(past + 45_000),
        outForDeliveryAt: new Date(past + 90_000),
        deliveredAt: new Date(past + 150_000),
      })
      .where(eq(orders.id, order2.id));

    const outOrder = await trackOrder(user.id, order2.id);
    expect(outOrder.status).toBe('OUT_FOR_DELIVERY');
    await expect(cancelOrder(user.id, order2.id)).rejects.toMatchObject({
      code: 'ORDER_NOT_CANCELLABLE',
    });
  }, 45_000);
});
