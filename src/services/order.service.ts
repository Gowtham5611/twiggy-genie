import { randomBytes } from 'node:crypto';
import { and, desc, eq, gt, inArray, isNull } from 'drizzle-orm';
import { getDb, withTransaction } from '@/db';
import {
  cartItems,
  carts,
  dishes,
  orderConfirmations,
  orderItems,
  orders,
  restaurants,
  type UserRow,
} from '@/db/schema';
import { DEFAULT_CITY_COORDS, calculateEtaMinutes, resolveCity } from '@/lib/cities';
import { AppError } from '@/lib/errors';
import {
  HIGH_VALUE_THRESHOLD_INR,
  calculateDeliveryFee,
  computeCartHash,
  viewCart,
  type CartView,
} from '@/services/cart.service';
import { findSafeAlternatives } from '@/services/catalog.service';
import { evaluateDishSafety, type SafetyProfile } from '@/services/safety';

export const CONFIRMATION_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type OrderStatus =
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

const CANCELLABLE_STATUSES = new Set<OrderStatus>(['PLACED', 'ACCEPTED', 'PREPARING']);

// Deterministic simulated schedule offsets from placed_at.
export const SIMULATOR_OFFSETS_MS = {
  ACCEPTED: 15_000, // 15s
  PREPARING: 45_000, // 45s
  OUT_FOR_DELIVERY: 90_000, // 90s
  DELIVERED: 150_000, // 150s
} as const;

export function deriveOrderStatus(
  order: {
    placedAt: Date;
    acceptedAt: Date;
    preparingAt: Date;
    outForDeliveryAt: Date;
    deliveredAt: Date;
    cancelledAt: Date | null;
  },
  now: Date = new Date(),
): OrderStatus {
  if (order.cancelledAt) return 'CANCELLED';
  const t = now.getTime();
  if (t >= order.deliveredAt.getTime()) return 'DELIVERED';
  if (t >= order.outForDeliveryAt.getTime()) return 'OUT_FOR_DELIVERY';
  if (t >= order.preparingAt.getTime()) return 'PREPARING';
  if (t >= order.acceptedAt.getTime()) return 'ACCEPTED';
  return 'PLACED';
}

export interface PreviewOrderInput {
  acknowledge_high_value?: boolean;
  /** Optional explicit total-budget cap (incl. delivery fee) stated in chat. */
  max_total_budget?: number;
  /** Optional explicit delivery-time cap (ETA minutes) stated in chat. */
  max_eta_minutes?: number;
}

export interface PreviewOrderResult {
  confirmation_id: string | null;
  expires_at: string | null;
  requires_high_value_ack: boolean;
  high_value_threshold_inr: number;
  default_budget_inr: number | null;
  exceeds_default_budget: boolean;
  budget_warning: string | null;
  delivery_address: string;
  cart: CartView;
  message: string;
}

export async function previewOrder(
  user: Pick<
    UserRow,
    'id' | 'address' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens' | 'defaultBudget'
  >,
  input: PreviewOrderInput = {},
  profileOverride?: SafetyProfile,
): Promise<PreviewOrderResult> {
  const profile: SafetyProfile = profileOverride ?? {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  const cart = await viewCart(user, profile);
  if (!cart.restaurant || cart.items.length === 0) {
    throw new AppError('EMPTY_CART', 'Your cart is empty. Add items before previewing an order.', 400);
  }

  // Triple enforcement #2: re-check closed restaurant and safety at preview_order.
  if (!cart.restaurant.is_open) {
    throw new AppError(
      'RESTAURANT_CLOSED',
      `${cart.restaurant.name} is currently closed and cannot accept orders.`,
      422,
    );
  }

  const unsafeItem = cart.items.find((i) => i.safety_status !== 'safe');
  if (unsafeItem) {
    const db = getDb();
    const [dRow] = await db.select().from(dishes).where(eq(dishes.id, unsafeItem.dish_id)).limit(1);
    const [rRow] = await db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, cart.restaurant.id))
      .limit(1);
    const alts = dRow && rRow ? await findSafeAlternatives(dRow, rRow, profile, 3) : [];
    throw new AppError(
      'UNSAFE_CART_ITEM',
      `${unsafeItem.name} is not safe under your current profile/restrictions: ${unsafeItem.safety_reasons.join(' ')}`,
      422,
      alts,
    );
  }

  // Hard check when caller passes an explicit delivery-time cap (ETA minutes).
  if (
    input.max_eta_minutes !== undefined &&
    input.max_eta_minutes > 0 &&
    cart.restaurant.eta_minutes > input.max_eta_minutes
  ) {
    throw new AppError(
      'ETA_EXCEEDED',
      `Estimated delivery time (~${cart.restaurant.eta_minutes} minutes) exceeds your ${input.max_eta_minutes}-minute limit.`,
      422,
    );
  }

  // Hard check when caller passes an explicit chat budget cap (total incl. delivery fee).
  if (
    input.max_total_budget !== undefined &&
    input.max_total_budget > 0 &&
    cart.total > input.max_total_budget
  ) {
    throw new AppError(
      'BUDGET_EXCEEDED',
      `Order total ₹${cart.total} (subtotal ₹${cart.subtotal} + delivery ₹${cart.delivery_fee}) exceeds your ₹${input.max_total_budget} limit.`,
      422,
    );
  }

  const defaultBudgetInr = user.defaultBudget ?? null;
  const exceedsDefaultBudget =
    defaultBudgetInr !== null && cart.total > defaultBudgetInr;
  const budgetWarning = exceedsDefaultBudget
    ? `Order total ₹${cart.total} exceeds your default budget of ₹${defaultBudgetInr} (by ₹${cart.total - defaultBudgetInr}).`
    : null;

  // High-value order gate: above ₹2,000, issue NO confirmation id without explicit acknowledgement.
  if (cart.total > HIGH_VALUE_THRESHOLD_INR && input.acknowledge_high_value !== true) {
    return {
      confirmation_id: null,
      expires_at: null,
      requires_high_value_ack: true,
      high_value_threshold_inr: HIGH_VALUE_THRESHOLD_INR,
      default_budget_inr: defaultBudgetInr,
      exceeds_default_budget: exceedsDefaultBudget,
      budget_warning: budgetWarning,
      delivery_address: user.address,
      cart,
      message: `Order total ₹${cart.total} exceeds ₹${HIGH_VALUE_THRESHOLD_INR}. Confirm explicitly with acknowledge_high_value: true to issue a confirmation ID.${budgetWarning ? ` ${budgetWarning}` : ''}`,
    };
  }

  const confirmationId = `cfm_${randomBytes(16).toString('base64url')}`;
  const expiresAt = new Date(Date.now() + CONFIRMATION_TTL_MS);

  const db = getDb();
  await db.insert(orderConfirmations).values({
    id: confirmationId,
    userId: user.id,
    cartHash: cart.cart_hash,
    total: cart.total,
    highValueAcknowledged: cart.total > HIGH_VALUE_THRESHOLD_INR && input.acknowledge_high_value === true,
    expiresAt,
  });

  return {
    confirmation_id: confirmationId,
    expires_at: expiresAt.toISOString(),
    requires_high_value_ack: false,
    high_value_threshold_inr: HIGH_VALUE_THRESHOLD_INR,
    default_budget_inr: defaultBudgetInr,
    exceeds_default_budget: exceedsDefaultBudget,
    budget_warning: budgetWarning,
    delivery_address: user.address,
    cart,
    message: `Preview ready for ₹${cart.total}. Confirmation expires at ${expiresAt.toISOString()}.${budgetWarning ? ` Warning: ${budgetWarning}` : ''}`,
  };
}

export interface OrderSummary {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  confirmation_id: string;
  status: OrderStatus;
  delivery_address: string;
  subtotal: number;
  delivery_fee: number;
  total: number;
  eta_minutes: number;
  timestamps: {
    placed_at: string;
    accepted_at: string;
    preparing_at: string;
    out_for_delivery_at: string;
    delivered_at: string;
    cancelled_at: string | null;
  };
  items: Array<{
    dish_id: string;
    name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
    veg_type: 'veg' | 'egg' | 'nonveg';
    allergens: string[] | null;
  }>;
}

/**
 * Atomically consumes the confirmation ID and places the order inside one real
 * PostgreSQL transaction (via Neon serverless Pool).
 * Concurrent calls with the same confirmation_id serialize on the UPDATE row lock:
 * exactly one succeeds; the rest receive 409 CONFIRMATION_INVALID_OR_USED.
 */
export async function placeOrder(
  user: Pick<UserRow, 'id' | 'address' | 'city' | 'lat' | 'lng' | 'diet' | 'allergens'>,
  confirmationId: string,
  profileOverride?: SafetyProfile,
): Promise<OrderSummary> {
  const cleanId = confirmationId?.trim();
  if (!cleanId) {
    throw new AppError(
      'CONFIRMATION_REQUIRED',
      'A valid, unexpired confirmation_id from preview_order is required to place an order.',
      400,
    );
  }

  const profile: SafetyProfile = profileOverride ?? {
    diet: user.diet,
    allergens: user.allergens ?? [],
  };

  return withTransaction(async (tx) => {
    const now = new Date();

    // 1. Load cart inside transaction
    const [cart] = await tx.select().from(carts).where(eq(carts.userId, user.id)).limit(1);
    if (!cart || !cart.restaurantId) {
      throw new AppError('EMPTY_CART', 'Your cart is empty.', 400);
    }

    const [restaurant] = await tx
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, cart.restaurantId))
      .limit(1);

    if (!restaurant || !restaurant.isOpen) {
      throw new AppError(
        'RESTAURANT_CLOSED',
        `${restaurant?.name ?? 'Restaurant'} is currently closed and cannot accept orders.`,
        422,
      );
    }

    const rows = await tx
      .select({ item: cartItems, dish: dishes })
      .from(cartItems)
      .innerJoin(dishes, eq(cartItems.dishId, dishes.id))
      .where(eq(cartItems.cartId, cart.id));

    if (rows.length === 0) {
      throw new AppError('EMPTY_CART', 'Your cart is empty.', 400);
    }

    // 2. Triple enforcement #3: re-verify dish ownership and every safety rule inside the transaction.
    let subtotal = 0;
    let maxPrep = 0;
    for (const { item, dish } of rows) {
      if (dish.restaurantId !== restaurant.id) {
        throw new AppError(
          'CROSS_RESTAURANT_CART',
          `${dish.name} does not belong to ${restaurant.name}. Clear your cart and try again.`,
          409,
        );
      }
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
        throw new AppError(
          safety.code ?? 'UNSAFE_CART_ITEM',
          `${dish.name} failed safety check at checkout: ${safety.reasons.join(' ')}`,
          422,
        );
      }
      subtotal += dish.price * item.quantity;
      if (dish.prepMinutes > maxPrep) maxPrep = dish.prepMinutes;
    }

    const deliveryFee = calculateDeliveryFee(subtotal);
    const total = subtotal + deliveryFee;
    const cartHash = computeCartHash(
      restaurant.id,
      rows.map(({ item, dish }) => ({
        dish_id: dish.id,
        quantity: item.quantity,
        unit_price: dish.price,
      })),
    );

    // 3. Atomic single-use confirmation consumption bound to user + unexpired + unused + hash + total
    const [consumed] = await tx
      .update(orderConfirmations)
      .set({ usedAt: now })
      .where(
        and(
          eq(orderConfirmations.id, cleanId),
          eq(orderConfirmations.userId, user.id),
          isNull(orderConfirmations.usedAt),
          gt(orderConfirmations.expiresAt, now),
          eq(orderConfirmations.cartHash, cartHash),
          eq(orderConfirmations.total, total),
        ),
      )
      .returning();

    if (!consumed) {
      // Diagnose why without leaking another user's data
      const [check] = await tx
        .select()
        .from(orderConfirmations)
        .where(and(eq(orderConfirmations.id, cleanId), eq(orderConfirmations.userId, user.id)))
        .limit(1);

      if (!check) {
        throw new AppError(
          'CONFIRMATION_INVALID',
          'Confirmation ID is invalid or does not belong to you.',
          403,
        );
      }
      if (check.usedAt) {
        throw new AppError(
          'CONFIRMATION_ALREADY_USED',
          'This confirmation ID has already been used.',
          409,
        );
      }
      if (check.expiresAt.getTime() <= now.getTime()) {
        throw new AppError(
          'CONFIRMATION_EXPIRED',
          'This confirmation ID has expired or was voided by a cart change. Call preview_order again.',
          409,
        );
      }
      throw new AppError(
        'CART_CHANGED_AFTER_PREVIEW',
        'Your cart or total changed after preview_order. Call preview_order again.',
        409,
      );
    }

    // 4. Belt-and-suspenders high-value check
    if (total > HIGH_VALUE_THRESHOLD_INR && !consumed.highValueAcknowledged) {
      throw new AppError(
        'HIGH_VALUE_ACK_REQUIRED',
        `Order total ₹${total} exceeds ₹${HIGH_VALUE_THRESHOLD_INR} without explicit acknowledgement.`,
        422,
      );
    }

    const origin =
      restaurant.city === user.city
        ? { lat: user.lat, lng: user.lng }
        : DEFAULT_CITY_COORDS[resolveCity(restaurant.city) ?? 'Bengaluru'];
    const eta = calculateEtaMinutes(maxPrep, restaurant.lat, restaurant.lng, origin.lat, origin.lng);

    const acceptedAt = new Date(now.getTime() + SIMULATOR_OFFSETS_MS.ACCEPTED);
    const preparingAt = new Date(now.getTime() + SIMULATOR_OFFSETS_MS.PREPARING);
    const outForDeliveryAt = new Date(now.getTime() + SIMULATOR_OFFSETS_MS.OUT_FOR_DELIVERY);
    const deliveredAt = new Date(now.getTime() + SIMULATOR_OFFSETS_MS.DELIVERED);

    const [createdOrder] = await tx
      .insert(orders)
      .values({
        userId: user.id,
        restaurantId: restaurant.id,
        confirmationId: consumed.id,
        deliveryAddress: user.address,
        subtotal,
        deliveryFee,
        total,
        etaMinutes: eta.eta_minutes,
        placedAt: now,
        acceptedAt,
        preparingAt,
        outForDeliveryAt,
        deliveredAt,
      })
      .returning();

    if (!createdOrder) {
      throw new AppError('ORDER_CREATE_FAILED', 'Could not create order.', 500);
    }

    await tx.insert(orderItems).values(
      rows.map(({ item, dish }) => ({
        orderId: createdOrder.id,
        dishId: dish.id,
        dishNameSnapshot: dish.name,
        unitPrice: dish.price,
        quantity: item.quantity,
        vegTypeSnapshot: dish.vegType,
        allergensSnapshot: dish.allergens,
      })),
    );

    // 5. Clear cart inside same transaction
    await tx.delete(cartItems).where(eq(cartItems.cartId, cart.id));
    await tx
      .update(carts)
      .set({ restaurantId: null, updatedAt: now })
      .where(eq(carts.id, cart.id));

    return {
      id: createdOrder.id,
      restaurant_id: restaurant.id,
      restaurant_name: restaurant.name,
      confirmation_id: consumed.id,
      status: deriveOrderStatus(createdOrder, now),
      delivery_address: createdOrder.deliveryAddress,
      subtotal: createdOrder.subtotal,
      delivery_fee: createdOrder.deliveryFee,
      total: createdOrder.total,
      eta_minutes: createdOrder.etaMinutes,
      timestamps: {
        placed_at: createdOrder.placedAt.toISOString(),
        accepted_at: createdOrder.acceptedAt.toISOString(),
        preparing_at: createdOrder.preparingAt.toISOString(),
        out_for_delivery_at: createdOrder.outForDeliveryAt.toISOString(),
        delivered_at: createdOrder.deliveredAt.toISOString(),
        cancelled_at: null,
      },
      items: rows.map(({ item, dish }) => ({
        dish_id: dish.id,
        name: dish.name,
        unit_price: dish.price,
        quantity: item.quantity,
        line_total: dish.price * item.quantity,
        veg_type: dish.vegType,
        allergens: dish.allergens,
      })),
    };
  });
}

async function hydrateOrderSummary(
  orderRow: typeof orders.$inferSelect,
  restaurantName: string,
  items: Array<typeof orderItems.$inferSelect>,
  now: Date = new Date(),
): Promise<OrderSummary> {
  return {
    id: orderRow.id,
    restaurant_id: orderRow.restaurantId,
    restaurant_name: restaurantName,
    confirmation_id: orderRow.confirmationId,
    status: deriveOrderStatus(orderRow, now),
    delivery_address: orderRow.deliveryAddress,
    subtotal: orderRow.subtotal,
    delivery_fee: orderRow.deliveryFee,
    total: orderRow.total,
    eta_minutes: orderRow.etaMinutes,
    timestamps: {
      placed_at: orderRow.placedAt.toISOString(),
      accepted_at: orderRow.acceptedAt.toISOString(),
      preparing_at: orderRow.preparingAt.toISOString(),
      out_for_delivery_at: orderRow.outForDeliveryAt.toISOString(),
      delivered_at: orderRow.deliveredAt.toISOString(),
      cancelled_at: orderRow.cancelledAt ? orderRow.cancelledAt.toISOString() : null,
    },
    items: items.map((i) => ({
      dish_id: i.dishId,
      name: i.dishNameSnapshot,
      unit_price: i.unitPrice,
      quantity: i.quantity,
      line_total: i.unitPrice * i.quantity,
      veg_type: i.vegTypeSnapshot,
      allergens: i.allergensSnapshot,
    })),
  };
}

export async function listOrders(userId: string): Promise<OrderSummary[]> {
  const db = getDb();
  const rows = await db
    .select({ order: orders, restaurantName: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(eq(orders.userId, userId))
    .orderBy(desc(orders.placedAt))
    .limit(50);

  if (rows.length === 0) return [];

  // Batch fetch all order items in 1 query (avoids N+1 queries on order history).
  const orderIds = rows.map((r) => r.order.id);
  const allItems = await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));
  const itemsByOrder = new Map<string, Array<typeof orderItems.$inferSelect>>();
  for (const item of allItems) {
    const list = itemsByOrder.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrder.set(item.orderId, list);
  }

  const now = new Date();
  const summaries: OrderSummary[] = [];
  for (const { order, restaurantName } of rows) {
    summaries.push(
      await hydrateOrderSummary(order, restaurantName, itemsByOrder.get(order.id) ?? [], now),
    );
  }
  return summaries;
}

export async function trackOrder(
  userId: string,
  orderId: string,
  now: Date = new Date(),
): Promise<OrderSummary> {
  const db = getDb();
  const [row] = await db
    .select({ order: orders, restaurantName: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
    .limit(1);

  if (!row) {
    throw new AppError('ORDER_NOT_FOUND', `Order "${orderId}" was not found.`, 404);
  }
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, row.order.id));
  return hydrateOrderSummary(row.order, row.restaurantName, items, now);
}

export async function cancelOrder(
  userId: string,
  orderId: string,
  now: Date = new Date(),
): Promise<OrderSummary> {
  const db = getDb();
  const [row] = await db
    .select({ order: orders, restaurantName: restaurants.name })
    .from(orders)
    .innerJoin(restaurants, eq(orders.restaurantId, restaurants.id))
    .where(and(eq(orders.id, orderId), eq(orders.userId, userId)))
    .limit(1);

  if (!row) {
    throw new AppError('ORDER_NOT_FOUND', `Order "${orderId}" was not found.`, 404);
  }

  const currentStatus = deriveOrderStatus(row.order, now);
  if (currentStatus === 'CANCELLED') {
    throw new AppError('ORDER_ALREADY_CANCELLED', 'Order is already cancelled.', 409);
  }
  if (!CANCELLABLE_STATUSES.has(currentStatus)) {
    throw new AppError(
      'ORDER_NOT_CANCELLABLE',
      `Order cannot be cancelled while in status ${currentStatus}.`,
      409,
    );
  }

  const [updated] = await db
    .update(orders)
    .set({ cancelledAt: now })
    .where(and(eq(orders.id, row.order.id), eq(orders.userId, userId), isNull(orders.cancelledAt)))
    .returning();

  if (!updated) {
    throw new AppError('ORDER_ALREADY_CANCELLED', 'Order is already cancelled.', 409);
  }
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, updated.id));
  return hydrateOrderSummary(updated, row.restaurantName, items, now);
}
