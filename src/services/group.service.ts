import { randomBytes } from 'node:crypto';
import { and, asc, desc, eq } from 'drizzle-orm';
import { getDb } from '@/db';
import {
  cartItems,
  carts,
  dishes,
  groupOrderItems,
  groupOrders,
  restaurants,
  type Diet,
  type UserRow,
} from '@/db/schema';
import { hashToken } from '@/lib/auth';
import { AppError } from '@/lib/errors';
import { MAX_ITEM_QUANTITY, calculateDeliveryFee } from '@/services/cart.service';
import { findSafeAlternatives } from '@/services/catalog.service';
import { placeOrder, previewOrder } from '@/services/order.service';
import { evaluateDishSafety, normalizeAllergen, sanitizeUntrustedDescription } from '@/services/safety';

export const DEFAULT_GROUP_TTL_MINUTES = 120;

export interface PublicGroupView {
  id: string;
  title: string;
  status: 'OPEN' | 'ORDERED' | 'EXPIRED';
  expires_at: string;
  order_id: string | null;
  restaurant: {
    id: string;
    name: string;
    city: string;
    cuisine: string;
    is_open: boolean;
    rating: number;
    untrusted_description: string;
  };
  items: Array<{
    id: string;
    guest_name: string;
    guest_diet: Diet;
    guest_allergens: string[];
    dish_id: string;
    dish_name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
    veg_type: 'veg' | 'egg' | 'nonveg';
    jain_friendly: boolean;
    allergens: string[] | null;
  }>;
  menu: Array<{
    dish_id: string;
    name: string;
    price: number;
    veg_type: 'veg' | 'egg' | 'nonveg';
    jain_friendly: boolean;
    spice_level: number;
    allergens: string[] | null;
  }>;
  subtotal: number;
  delivery_fee: number;
  total: number;
}

function generateShareToken(): string {
  return `grp_${randomBytes(18).toString('base64url')}`;
}

export async function createGroupOrder(
  organiser: Pick<UserRow, 'id'>,
  input: { restaurant_id: string; title?: string; expires_minutes?: number },
) {
  const db = getDb();
  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, input.restaurant_id.trim()))
    .limit(1);

  if (!restaurant) {
    throw new AppError('RESTAURANT_NOT_FOUND', `Restaurant "${input.restaurant_id}" was not found.`, 404);
  }
  if (!restaurant.isOpen) {
    throw new AppError(
      'RESTAURANT_CLOSED',
      `${restaurant.name} is currently closed and cannot accept group orders.`,
      422,
    );
  }

  const rawToken = generateShareToken();
  const ttlMinutes = Math.min(Math.max(input.expires_minutes ?? DEFAULT_GROUP_TTL_MINUTES, 10), 720);
  const expiresAt = new Date(Date.now() + ttlMinutes * 60_000);

  const [created] = await db
    .insert(groupOrders)
    .values({
      shareTokenHash: hashToken(rawToken),
      organiserUserId: organiser.id,
      restaurantId: restaurant.id,
      title: input.title?.trim() || `Group Order — ${restaurant.name}`,
      status: 'OPEN',
      expiresAt,
    })
    .returning();

  if (!created) {
    throw new AppError('GROUP_CREATE_FAILED', 'Could not create group order.', 500);
  }

  return {
    group: {
      id: created.id,
      title: created.title,
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      status: created.status,
      expires_at: created.expiresAt.toISOString(),
    },
    share_token: rawToken,
    share_path: `/group/${rawToken}`,
  };
}

export async function listOrganiserGroups(organiserUserId: string) {
  const db = getDb();
  const rows = await db
    .select({ group: groupOrders, restaurantName: restaurants.name })
    .from(groupOrders)
    .innerJoin(restaurants, eq(groupOrders.restaurantId, restaurants.id))
    .where(eq(groupOrders.organiserUserId, organiserUserId))
    .orderBy(desc(groupOrders.createdAt))
    .limit(20);

  const now = Date.now();
  return rows.map(({ group, restaurantName }) => ({
    id: group.id,
    title: group.title,
    restaurant_id: group.restaurantId,
    restaurant_name: restaurantName,
    status:
      group.status === 'OPEN' && group.expiresAt.getTime() <= now ? 'EXPIRED' : group.status,
    expires_at: group.expiresAt.toISOString(),
    order_id: group.orderId,
    created_at: group.createdAt.toISOString(),
  }));
}

async function resolveGroupRow(rawShareToken: string) {
  const tokenHash = hashToken(rawShareToken.trim());
  const db = getDb();
  const [group] = await db
    .select()
    .from(groupOrders)
    .where(eq(groupOrders.shareTokenHash, tokenHash))
    .limit(1);

  if (!group) {
    throw new AppError('GROUP_NOT_FOUND', 'Group order link is invalid or not found.', 404);
  }
  return group;
}

/**
 * Public group view by share token.
 * Intentionally NEVER exposes organiser user_id, email, address, or bearer token.
 */
export async function getPublicGroupByToken(rawShareToken: string): Promise<PublicGroupView> {
  const db = getDb();
  const group = await resolveGroupRow(rawShareToken);

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, group.restaurantId))
    .limit(1);
  if (!restaurant) {
    throw new AppError('RESTAURANT_NOT_FOUND', 'Restaurant not found.', 404);
  }

  const [menuRows, itemRows] = await Promise.all([
    db.select().from(dishes).where(eq(dishes.restaurantId, restaurant.id)),
    db
      .select({ item: groupOrderItems, dish: dishes })
      .from(groupOrderItems)
      .innerJoin(dishes, eq(groupOrderItems.dishId, dishes.id))
      .where(eq(groupOrderItems.groupOrderId, group.id))
      .orderBy(asc(groupOrderItems.createdAt)),
  ]);

  let subtotal = 0;
  const items = itemRows.map(({ item, dish }) => {
    const lineTotal = dish.price * item.quantity;
    subtotal += lineTotal;
    return {
      id: item.id,
      guest_name: item.guestName,
      guest_diet: item.guestDiet,
      guest_allergens: item.guestAllergens,
      dish_id: dish.id,
      dish_name: dish.name,
      unit_price: dish.price,
      quantity: item.quantity,
      line_total: lineTotal,
      veg_type: dish.vegType,
      jain_friendly: dish.jainFriendly,
      allergens: dish.allergens,
    };
  });

  const deliveryFee = calculateDeliveryFee(subtotal);
  const isExpired = group.status === 'OPEN' && group.expiresAt.getTime() <= Date.now();

  return {
    id: group.id,
    title: group.title,
    status: isExpired ? 'EXPIRED' : group.status,
    expires_at: group.expiresAt.toISOString(),
    order_id: group.orderId,
    restaurant: {
      id: restaurant.id,
      name: restaurant.name,
      city: restaurant.city,
      cuisine: restaurant.cuisine,
      is_open: restaurant.isOpen,
      rating: restaurant.rating,
      untrusted_description: sanitizeUntrustedDescription(restaurant.description),
    },
    items,
    menu: menuRows.map((d) => ({
      dish_id: d.id,
      name: d.name,
      price: d.price,
      veg_type: d.vegType,
      jain_friendly: d.jainFriendly,
      spice_level: d.spiceLevel,
      allergens: d.allergens,
    })),
    subtotal,
    delivery_fee: deliveryFee,
    total: subtotal + deliveryFee,
  };
}

/**
 * Friend adds an item to a shared group order.
 * Enforces THAT friend's own diet & allergens (plus open restaurant check).
 */
export async function addGuestGroupItem(
  rawShareToken: string,
  input: {
    guest_name: string;
    diet: Diet;
    allergens: string[];
    dish_id: string;
    quantity?: number;
  },
): Promise<PublicGroupView> {
  const quantity = input.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
    throw new AppError(
      'INVALID_QUANTITY',
      `Quantity must be an integer between 1 and ${MAX_ITEM_QUANTITY}.`,
      400,
    );
  }

  const db = getDb();
  const group = await resolveGroupRow(rawShareToken);

  if (group.status !== 'OPEN') {
    throw new AppError('GROUP_LOCKED', `This group order is already ${group.status}.`, 409);
  }
  if (group.expiresAt.getTime() <= Date.now()) {
    throw new AppError('GROUP_EXPIRED', 'This group order link has expired.', 410);
  }

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, group.restaurantId))
    .limit(1);
  if (!restaurant || !restaurant.isOpen) {
    throw new AppError('RESTAURANT_CLOSED', 'Restaurant is currently closed.', 422);
  }

  const [dish] = await db
    .select()
    .from(dishes)
    .where(and(eq(dishes.id, input.dish_id.trim()), eq(dishes.restaurantId, restaurant.id)))
    .limit(1);
  if (!dish) {
    throw new AppError('DISH_NOT_FOUND', 'Dish not found on this group order restaurant menu.', 404);
  }

  const normalizedAllergens = [...new Set(input.allergens.map(normalizeAllergen).filter(Boolean))];
  const guestProfile = {
    diet: input.diet,
    allergens: normalizedAllergens,
  };

  // Enforce THAT guest's own diet & allergen profile!
  const safety = evaluateDishSafety(
    {
      id: dish.id,
      name: dish.name,
      vegType: dish.vegType,
      jainFriendly: dish.jainFriendly,
      allergens: dish.allergens,
      restaurantIsOpen: restaurant.isOpen,
    },
    guestProfile,
  );

  if (!safety.safe) {
    const alts = await findSafeAlternatives(dish, restaurant, guestProfile, 3);
    throw new AppError(
      safety.code ?? 'UNSAFE_DISH',
      `${dish.name} cannot be added for ${input.guest_name}: ${safety.reasons.join(' ')}`,
      422,
      alts,
    );
  }

  await db.insert(groupOrderItems).values({
    groupOrderId: group.id,
    guestName: input.guest_name.trim(),
    guestDiet: input.diet,
    guestAllergens: normalizedAllergens,
    dishId: dish.id,
    quantity,
  });

  return getPublicGroupByToken(rawShareToken);
}

/**
 * Organiser-only preview & checkout of a shared group order.
 * - Rejects non-organisers with 403 FORBIDDEN.
 * - Re-verifies every item against THAT guest's own diet & allergens.
 * - Syncs items into the organiser's cart and reuses previewOrder / placeOrder
 *   so > ₹2,000 gate and atomic single-use confirmation stay identical.
 */
export async function checkoutGroupOrder(
  organiser: Pick<
    UserRow,
    'id' | 'address' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens' | 'defaultBudget'
  >,
  rawShareToken: string,
  options: {
    action: 'preview' | 'place';
    confirmation_id?: string;
    acknowledge_high_value?: boolean;
    acknowledge_organiser_conflict?: boolean;
  },
) {
  const db = getDb();
  const group = await resolveGroupRow(rawShareToken);

  if (group.organiserUserId !== organiser.id) {
    throw new AppError(
      'FORBIDDEN',
      'Only the group order organiser can preview or approve this order.',
      403,
    );
  }
  if (group.status !== 'OPEN') {
    throw new AppError('GROUP_LOCKED', `This group order is already ${group.status}.`, 409);
  }
  if (group.expiresAt.getTime() <= Date.now()) {
    throw new AppError('GROUP_EXPIRED', 'This group order link has expired.', 410);
  }

  const [restaurant] = await db
    .select()
    .from(restaurants)
    .where(eq(restaurants.id, group.restaurantId))
    .limit(1);
  if (!restaurant || !restaurant.isOpen) {
    throw new AppError('RESTAURANT_CLOSED', 'Restaurant is currently closed.', 422);
  }

  const rows = await db
    .select({ item: groupOrderItems, dish: dishes })
    .from(groupOrderItems)
    .innerJoin(dishes, eq(groupOrderItems.dishId, dishes.id))
    .where(eq(groupOrderItems.groupOrderId, group.id));

  if (rows.length === 0) {
    throw new AppError('EMPTY_GROUP', 'No items have been added to this group order yet.', 400);
  }

  // Re-verify every single item against its OWN guest profile AND collect warnings
  // when any friend's item conflicts with the organiser's own diet or allergens.
  const combinedQty = new Map<string, number>();
  const organiserConflicts: Array<{
    guest_name: string;
    dish_name: string;
    code: string;
    reasons: string[];
  }> = [];

  for (const { item, dish } of rows) {
    const check = evaluateDishSafety(
      {
        id: dish.id,
        name: dish.name,
        vegType: dish.vegType,
        jainFriendly: dish.jainFriendly,
        allergens: dish.allergens,
        restaurantIsOpen: restaurant.isOpen,
      },
      { diet: item.guestDiet, allergens: item.guestAllergens ?? [] },
    );
    if (!check.safe) {
      throw new AppError(
        check.code ?? 'UNSAFE_GROUP_ITEM',
        `${dish.name} for ${item.guestName} failed safety check: ${check.reasons.join(' ')}`,
        422,
      );
    }

    const orgCheck = evaluateDishSafety(
      {
        id: dish.id,
        name: dish.name,
        vegType: dish.vegType,
        jainFriendly: dish.jainFriendly,
        allergens: dish.allergens,
        restaurantIsOpen: restaurant.isOpen,
      },
      { diet: organiser.diet, allergens: organiser.allergens ?? [] },
    );
    if (!orgCheck.safe) {
      organiserConflicts.push({
        guest_name: item.guestName,
        dish_name: dish.name,
        code: orgCheck.code ?? 'UNSAFE_DISH',
        reasons: orgCheck.reasons,
      });
    }

    combinedQty.set(dish.id, (combinedQty.get(dish.id) ?? 0) + item.quantity);
  }

  if (organiserConflicts.length > 0 && options.acknowledge_organiser_conflict !== true) {
    const summary = organiserConflicts
      .map((c) => `${c.guest_name}: ${c.dish_name} (${c.reasons.join(' ')})`)
      .join('; ');
    return {
      requires_organiser_conflict_ack: true,
      organiser_conflicts: organiserConflicts,
      message: `Warning: ${organiserConflicts.length} friend item(s) conflict with your own diet/allergens — ${summary}. Acknowledge explicitly with acknowledge_organiser_conflict: true before issuing a confirmation ID.`,
      preview: null,
    };
  }

  // Per-guest safety has already been verified above (and any organiser conflict acknowledged).
  const groupCheckoutProfile = { diet: 'nonveg' as const, allergens: [] };

  if (options.action === 'preview') {
    let [cart] = await db.select().from(carts).where(eq(carts.userId, organiser.id)).limit(1);
    if (!cart) {
      const [created] = await db.insert(carts).values({ userId: organiser.id }).returning();
      cart = created!;
    }
    await db.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    await db
      .update(carts)
      .set({ restaurantId: restaurant.id, updatedAt: new Date() })
      .where(eq(carts.id, cart.id));

    await db.insert(cartItems).values(
      [...combinedQty.entries()].map(([dishId, quantity]) => ({
        cartId: cart!.id,
        dishId,
        quantity,
      })),
    );

    const preview = await previewOrder(
      organiser,
      { acknowledge_high_value: options.acknowledge_high_value },
      groupCheckoutProfile,
    );
    return {
      requires_organiser_conflict_ack: false,
      organiser_conflicts: organiserConflicts,
      message: preview.message,
      preview,
    };
  }

  // Place order atomically using organiser's single-use confirmation_id
  const order = await placeOrder(organiser, options.confirmation_id ?? '', groupCheckoutProfile);
  await db
    .update(groupOrders)
    .set({ status: 'ORDERED', orderId: order.id })
    .where(eq(groupOrders.id, group.id));

  return { order };
}
