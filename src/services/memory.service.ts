import { desc, eq, inArray } from 'drizzle-orm';
import { getDb } from '@/db';
import { dishes, orderItems, orders, restaurants, type UserRow } from '@/db/schema';
import { evaluateDishSafety, type SafetyProfile } from '@/services/safety';

export interface UsualSuggestion {
  dish_id: string;
  name: string;
  restaurant_id: string;
  restaurant_name: string;
  city: string;
  cuisine: string;
  price: number;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  restaurant_is_open: boolean;
  order_count: number;
  last_ordered_at: string;
  safe: boolean;
  blocked_code: string | null;
  blocked_reasons: string[];
}

/**
 * Computes "Your usual" suggestions purely from the user's real order history.
 * Every dish is re-checked live against the user's CURRENT diet, allergens,
 * and the restaurant's CURRENT is_open status — never blindly trusted from the past.
 */
export async function getYourUsualSuggestions(
  user: Pick<UserRow, 'id' | 'diet' | 'allergens'>,
  options: { includeBlocked?: boolean; limit?: number } = {},
): Promise<UsualSuggestion[]> {
  const db = getDb();
  const pastOrders = await db
    .select({
      id: orders.id,
      restaurantId: orders.restaurantId,
      placedAt: orders.placedAt,
    })
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.placedAt))
    .limit(50);

  if (pastOrders.length === 0) return [];

  const orderMap = new Map(pastOrders.map((o) => [o.id, o]));
  const items = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, pastOrders.map((o) => o.id)));

  if (items.length === 0) return [];

  // Aggregate real order count & most recent date per dish_id
  const agg = new Map<string, { count: number; lastAt: Date; restaurantId: string }>();
  for (const item of items) {
    const ord = orderMap.get(item.orderId);
    if (!ord) continue;
    const prev = agg.get(item.dishId);
    if (!prev) {
      agg.set(item.dishId, {
        count: 1,
        lastAt: ord.placedAt,
        restaurantId: ord.restaurantId,
      });
    } else {
      prev.count += 1;
      if (ord.placedAt > prev.lastAt) prev.lastAt = ord.placedAt;
    }
  }

  const dishIds = [...agg.keys()];
  const restIds = [...new Set([...agg.values()].map((v) => v.restaurantId))];

  const [currentDishes, currentRestaurants] = await Promise.all([
    db.select().from(dishes).where(inArray(dishes.id, dishIds)),
    db.select().from(restaurants).where(inArray(restaurants.id, restIds)),
  ]);

  const dishMap = new Map(currentDishes.map((d) => [d.id, d]));
  const restMap = new Map(currentRestaurants.map((r) => [r.id, r]));

  const profile: SafetyProfile = {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  const results: UsualSuggestion[] = [];
  for (const [dishId, meta] of agg) {
    const dish = dishMap.get(dishId);
    const restaurant = restMap.get(meta.restaurantId);
    if (!dish || !restaurant) continue;

    // Live re-check against CURRENT profile & CURRENT restaurant open status
    const safety = evaluateDishSafety(
      {
        id: dish.id,
        name: dish.name,
        vegType: dish.vegType,
        jainFriendly: dish.jainFriendly,
        allergens: dish.allergens,
        restaurantIsOpen: restaurant.isOpen,
      },
      profile,
    );

    if (!options.includeBlocked && !safety.safe) continue;

    results.push({
      dish_id: dish.id,
      name: dish.name,
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      price: dish.price,
      veg_type: dish.vegType,
      jain_friendly: dish.jainFriendly,
      spice_level: dish.spiceLevel,
      restaurant_is_open: restaurant.isOpen,
      order_count: meta.count,
      last_ordered_at: meta.lastAt.toISOString(),
      safe: safety.safe,
      blocked_code: safety.safe ? null : (safety.code ?? 'UNSAFE_DISH'),
      blocked_reasons: safety.reasons,
    });
  }

  results.sort(
    (a, b) =>
      Number(b.safe) - Number(a.safe) ||
      b.order_count - a.order_count ||
      new Date(b.last_ordered_at).getTime() - new Date(a.last_ordered_at).getTime(),
  );

  return results.slice(0, options.limit ?? 5);
}
