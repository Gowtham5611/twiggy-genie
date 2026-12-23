import { createHash } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  cartItems,
  carts,
  dishes,
  orderConfirmations,
  restaurants,
  type UserRow,
} from '@/db/schema';
import { DEFAULT_CITY_COORDS, calculateEtaMinutes, resolveCity } from '@/lib/cities';
import { AppError } from '@/lib/errors';
import { findSafeAlternatives } from '@/services/catalog.service';
import { evaluateDishSafety, type SafetyProfile } from '@/services/safety';

export const HIGH_VALUE_THRESHOLD_INR = 2000;
export const FREE_DELIVERY_THRESHOLD_INR = 500;
export const STANDARD_DELIVERY_FEE_INR = 30;
export const MAX_ITEM_QUANTITY = 50;

export function calculateDeliveryFee(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal >= FREE_DELIVERY_THRESHOLD_INR ? 0 : STANDARD_DELIVERY_FEE_INR;
}

/**
 * Highest *contiguous* integer subtotal `s` such that EVERY subtotal `<= s`
 * satisfies `subtotal + calculateDeliveryFee(subtotal) <= maxTotal`.
 *
 * Because delivery drops from ₹30 to ₹0 at subtotal ₹500:
 * - maxTotal < 530 (e.g. 500..529): subtotals 471..499 still pay ₹30 (total 501..529),
 *   so the safe contiguous cap is `max(0, maxTotal - 30)`.
 * - maxTotal >= 530: even subtotal 499 + ₹30 = 529 fits, so the cap is `maxTotal`.
 *
 * Note: addToCart and previewOrder still check the exact total (`subtotal + fee <= maxTotal`),
 * so an exact ₹500 dish (₹0 fee) is still accepted directly.
 */
export function maxSubtotalForBudget(maxTotal: number): number {
  if (!Number.isFinite(maxTotal) || maxTotal <= 0) return 0;
  const budget = Math.floor(maxTotal);
  if (budget >= FREE_DELIVERY_THRESHOLD_INR + STANDARD_DELIVERY_FEE_INR) {
    return budget;
  }
  return Math.max(0, budget - STANDARD_DELIVERY_FEE_INR);
}

export function computeCartHash(
  restaurantId: string | null,
  items: Array<{ dish_id: string; quantity: number; unit_price: number }>,
): string {
  const canonical = JSON.stringify({
    restaurantId,
    items: [...items]
      .sort((a, b) => a.dish_id.localeCompare(b.dish_id))
      .map((i) => ({ id: i.dish_id, q: i.quantity, p: i.unit_price })),
  });
  return createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export interface CartViewItem {
  item_id: string;
  dish_id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  veg_type: 'veg' | 'egg' | 'nonveg';
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[] | null;
  prep_minutes: number;
  safety_status: 'safe' | 'blocked';
  safety_reasons: string[];
}

export interface CartView {
  cart_id: string | null;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    is_open: boolean;
    eta_minutes: number;
  } | null;
  items: CartViewItem[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  above_high_value_threshold: boolean;
  all_items_safe: boolean;
  cart_hash: string;
}

/**
 * Voids any unused confirmation tokens for this user whenever their cart changes.
 */
async function voidPendingConfirmations(userId: string): Promise<void> {
  const db = getDb();
  await db
    .update(orderConfirmations)
    .set({ expiresAt: new Date(Date.now() - 1000) })
    .where(and(eq(orderConfirmations.userId, userId), isNull(orderConfirmations.usedAt)));
}

async function getOrCreateCart(userId: string) {
  const db = getDb();
  const [existing] = await db.select().from(carts).where(eq(carts.userId, userId)).limit(1);
  if (existing) return existing;
  const [created] = await db.insert(carts).values({ userId }).returning();
  if (!created) throw new AppError('CART_CREATE_FAILED', 'Could not create cart.', 500);
  return created;
}

export async function viewCart(
  user: Pick<UserRow, 'id' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens'>,
  profileOverride?: SafetyProfile,
): Promise<CartView> {
  const db = getDb();
  const profile: SafetyProfile = profileOverride ?? {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  const [cart] = await db.select().from(carts).where(eq(carts.userId, user.id)).limit(1);
  if (!cart || !cart.restaurantId) {
    return {
      cart_id: cart?.id ?? null,
      restaurant: null,
      items: [],
      subtotal: 0,
      delivery_fee: 0,
      total: 0,
      above_high_value_threshold: false,
      all_items_safe: true,
      cart_hash: computeCartHash(null, []),
    };
  }

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, cart.restaurantId))
    .limit(1);

  if (!restaurant) {
    return {
      cart_id: cart.id,
      restaurant: null,
      items: [],
      subtotal: 0,
      delivery_fee: 0,
      total: 0,
      above_high_value_threshold: false,
      all_items_safe: true,
      cart_hash: computeCartHash(null, []),
    };
  }

  const rows = await db
    .select({ item: cartItems, dish: dishes })
    .from(cartItems)
    .innerJoin(dishes, eq(cartItems.dishId, dishes.id))
    .where(eq(cartItems.cartId, cart.id));

  if (rows.length === 0) {
    return {
      cart_id: cart.id,
      restaurant: null,
      items: [],
      subtotal: 0,
      delivery_fee: 0,
      total: 0,
      above_high_value_threshold: false,
      all_items_safe: true,
      cart_hash: computeCartHash(null, []),
    };
  }

  let subtotal = 0;
  let maxPrep = 0;
  let allSafe = true;

  const items: CartViewItem[] = rows.map(({ item, dish }) => {
    const lineTotal = dish.price * item.quantity;
    subtotal += lineTotal;
    if (dish.prepMinutes > maxPrep) maxPrep = dish.prepMinutes;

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
    if (!safety.safe) allSafe = false;

    return {
      item_id: item.id,
      dish_id: dish.id,
      name: dish.name,
      unit_price: dish.price,
      quantity: item.quantity,
      line_total: lineTotal,
      veg_type: dish.vegType,
      jain_friendly: dish.jainFriendly,
      spice_level: dish.spiceLevel,
      allergens: dish.allergens,
      prep_minutes: dish.prepMinutes,
      safety_status: safety.safe ? 'safe' : 'blocked',
      safety_reasons: safety.reasons,
    };
  });

  const deliveryFee = calculateDeliveryFee(subtotal);
  const total = subtotal + deliveryFee;
  const origin =
    restaurant.city === user.city
      ? { lat: user.lat, lng: user.lng }
      : DEFAULT_CITY_COORDS[resolveCity(restaurant.city) ?? 'Bengaluru'];
  const eta = calculateEtaMinutes(maxPrep, restaurant.lat, restaurant.lng, origin.lat, origin.lng);

  return {
    cart_id: cart.id,
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      is_open: restaurant.isOpen,
      eta_minutes: eta.eta_minutes,
    },
    items,
    subtotal,
    delivery_fee: deliveryFee,
    total,
    above_high_value_threshold: total > HIGH_VALUE_THRESHOLD_INR,
    all_items_safe: allSafe,
    cart_hash: computeCartHash(restaurant.id, items),
  };
}

export interface AddToCartInput {
  dish_id: string;
  quantity?: number;
  swap_dish_id?: string;
  replace_cart?: boolean;
  /** Optional explicit total-budget cap (incl. delivery fee) stated in chat. */
  max_total_budget?: number;
  /** Optional explicit delivery-time cap (ETA minutes) stated in chat. */
  max_eta_minutes?: number;
}

export async function addToCart(
  user: Pick<UserRow, 'id' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens'>,
  input: AddToCartInput,
  profileOverride?: SafetyProfile,
): Promise<CartView> {
  const quantity = input.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
    throw new AppError(
      'INVALID_QUANTITY',
      `Quantity must be an integer between 1 and ${MAX_ITEM_QUANTITY}.`,
      400,
    );
  }

  const db = getDb();
  const [dish] = await db
    .select()
    .from(dishes)
    .where(eq(dishes.id, input.dish_id.trim()))
    .limit(1);

  if (!dish) {
    throw new AppError('DISH_NOT_FOUND', `Dish "${input.dish_id}" was not found.`, 404);
  }

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, dish.restaurantId))
    .limit(1);

  if (!restaurant) {
    throw new AppError('RESTAURANT_NOT_FOUND', 'Restaurant for this dish was not found.', 404);
  }

  const profile: SafetyProfile = profileOverride ?? {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  // Enforce safety module (closed restaurant, unknown allergens, diet/egg, allergens, name-implied)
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

  if (!safety.safe) {
    const safeAlternatives = await findSafeAlternatives(dish, restaurant, profile, 3);
    throw new AppError(
      safety.code ?? 'UNSAFE_DISH',
      `${dish.name} cannot be added: ${safety.reasons.join(' ')}`,
      422,
      safeAlternatives,
    );
  }

  // Enforce explicit delivery-time (ETA) cap when stated in chat.
  if (input.max_eta_minutes !== undefined && input.max_eta_minutes > 0) {
    const origin =
      restaurant.city === user.city
        ? { lat: user.lat, lng: user.lng }
        : DEFAULT_CITY_COORDS[resolveCity(restaurant.city) ?? 'Bengaluru'];
    const projectedEta = calculateEtaMinutes(
      dish.prepMinutes,
      restaurant.lat,
      restaurant.lng,
      origin.lat,
      origin.lng,
    );
    if (projectedEta.eta_minutes > input.max_eta_minutes) {
      const alts = await findSafeAlternatives(dish, restaurant, profile, 3);
      throw new AppError(
        'ETA_EXCEEDED',
        `${dish.name} from ${restaurant.name} takes ~${projectedEta.eta_minutes} minutes, exceeding your ${input.max_eta_minutes}-minute limit.`,
        422,
        alts,
      );
    }
  }

  // Enforce explicit total-budget cap (including delivery fee) when stated in chat.
  if (input.max_total_budget !== undefined && input.max_total_budget > 0) {
    const existingCart = await db.select().from(carts).where(eq(carts.userId, user.id)).limit(1);
    const sameRestaurant =
      !input.replace_cart &&
      existingCart[0] &&
      existingCart[0].restaurantId === restaurant.id;

    let projectedSubtotal = dish.price * quantity;
    if (sameRestaurant && existingCart[0]) {
      const currentRows = await db
        .select({ item: cartItems, price: dishes.price })
        .from(cartItems)
        .innerJoin(dishes, eq(cartItems.dishId, dishes.id))
        .where(eq(cartItems.cartId, existingCart[0].id));
      for (const row of currentRows) {
        if (input.swap_dish_id && row.item.dishId === input.swap_dish_id.trim()) continue;
        projectedSubtotal += row.price * row.item.quantity;
      }
    }

    const projectedDelivery = calculateDeliveryFee(projectedSubtotal);
    const projectedTotal = projectedSubtotal + projectedDelivery;
    if (projectedTotal > input.max_total_budget) {
      const alts = await findSafeAlternatives(dish, restaurant, profile, 3);
      const maxAllowed = maxSubtotalForBudget(input.max_total_budget);
      const affordableAlts = alts.filter((a) => a.price <= maxAllowed);
      throw new AppError(
        'BUDGET_EXCEEDED',
        `Adding ${dish.name} (₹${dish.price}) brings total to ₹${projectedTotal} including ₹${projectedDelivery} delivery, exceeding your ₹${input.max_total_budget} limit. Keep subtotal ≤ ₹${maxAllowed} so the total fits.`,
        422,
        affordableAlts,
      );
    }
  }

  const cart = await getOrCreateCart(user.id);
  const existingItems = await db
    .select()
    .from(cartItems)
    .where(eq(cartItems.cartId, cart.id));

  // Single-restaurant cart enforcement
  if (
    existingItems.length > 0 &&
    cart.restaurantId &&
    cart.restaurantId !== restaurant.id
  ) {
    if (!input.replace_cart) {
      throw new AppError(
        'DIFFERENT_RESTAURANT',
        `Your cart already has items from another restaurant (${cart.restaurantId}). Pass replace_cart: true to start a new cart from ${restaurant.name}.`,
        409,
      );
    }
    await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
  }

  // Optional in-place dish swap ("swap the paneer for something less spicy")
  if (input.swap_dish_id) {
    await db
      .delete(cartItems)
      .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.dishId, input.swap_dish_id.trim())));
  }

  await db
    .update(carts)
    .set({ restaurantId: restaurant.id, updatedAt: new Date() })
    .where(eq(carts.id, cart.id));

  const [existingLine] = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.cartId, cart.id), eq(cartItems.dishId, dish.id)))
    .limit(1);

  if (existingLine) {
    const nextQty = existingLine.quantity + quantity;
    if (nextQty > MAX_ITEM_QUANTITY) {
      throw new AppError(
        'INVALID_QUANTITY',
        `Total quantity for a dish cannot exceed ${MAX_ITEM_QUANTITY}.`,
        400,
      );
    }
    await db
      .update(cartItems)
      .set({ quantity: nextQty })
      .where(eq(cartItems.id, existingLine.id));
  } else {
    await db.insert(cartItems).values({
      cartId: cart.id,
      dishId: dish.id,
      quantity,
    });
  }

  await voidPendingConfirmations(user.id);
  return viewCart(user, profile);
}

export async function updateCartItemQuantity(
  user: Pick<UserRow, 'id' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens'>,
  itemId: string,
  quantity: number,
  profileOverride?: SafetyProfile,
): Promise<CartView> {
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_ITEM_QUANTITY) {
    throw new AppError(
      'INVALID_QUANTITY',
      `Quantity must be an integer between 0 and ${MAX_ITEM_QUANTITY}.`,
      400,
    );
  }

  const db = getDb();
  const [cart] = await db.select().from(carts).where(eq(carts.userId, user.id)).limit(1);
  if (!cart) {
    throw new AppError('CART_ITEM_NOT_FOUND', 'Cart item not found.', 404);
  }

  const [item] = await db
    .select()
    .from(cartItems)
    .where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cart.id)))
    .limit(1);

  if (!item) {
    throw new AppError('CART_ITEM_NOT_FOUND', 'Cart item not found.', 404);
  }

  if (quantity === 0) {
    await db.delete(cartItems).where(eq(cartItems.id, item.id));
    const remaining = await db
      .select({ id: cartItems.id })
      .from(cartItems)
      .where(eq(cartItems.cartId, cart.id))
      .limit(1);
    if (remaining.length === 0) {
      await db
        .update(carts)
        .set({ restaurantId: null, updatedAt: new Date() })
        .where(eq(carts.id, cart.id));
    }
  } else {
    await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, item.id));
  }

  await db.update(carts).set({ updatedAt: new Date() }).where(eq(carts.id, cart.id));
  await voidPendingConfirmations(user.id);
  return viewCart(user, profileOverride);
}

export async function removeCartItem(
  user: Pick<UserRow, 'id' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens'>,
  itemId: string,
  profileOverride?: SafetyProfile,
): Promise<CartView> {
  return updateCartItemQuantity(user, itemId, 0, profileOverride);
}
