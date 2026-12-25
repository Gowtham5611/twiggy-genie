import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const dietEnum = pgEnum('diet', ['veg', 'jain', 'eggetarian', 'nonveg']);
export const vegTypeEnum = pgEnum('veg_type', ['veg', 'egg', 'nonveg']);
export const tokenKindEnum = pgEnum('token_kind', ['session', 'mcp', 'eval']);

export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    name: text('name').notNull(),
    address: text('address').notNull(),
    city: text('city').notNull(),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    diet: dietEnum('diet').notNull().default('veg'),
    allergens: text('allergens').array().notNull().default([]),
    defaultBudget: integer('default_budget'),
    avatarPreset: text('avatar_preset'),
    avatarDataUrl: text('avatar_data_url'),
    isEvalUser: boolean('is_eval_user').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('users_email_unique').on(table.email)],
);

export const tokens = pgTable(
  'tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    kind: tokenKindEnum('kind').notNull(),
    label: text('label'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('tokens_token_hash_unique').on(table.tokenHash),
    index('tokens_user_id_idx').on(table.userId),
  ],
);

export const restaurants = pgTable(
  'restaurants',
  {
    id: text('id').primaryKey(), // R001..R120 kept verbatim
    name: text('name').notNull(),
    city: text('city').notNull(),
    cuisine: text('cuisine').notNull(),
    description: text('description').notNull(),
    lat: doublePrecision('lat').notNull(),
    lng: doublePrecision('lng').notNull(),
    rating: doublePrecision('rating').notNull(),
    openHours: text('open_hours').notNull(),
    isOpen: boolean('is_open').notNull(),
    priceBand: integer('price_band').notNull(),
  },
  (table) => [
    index('restaurants_city_open_idx').on(table.city, table.isOpen),
    index('restaurants_city_cuisine_idx').on(table.city, table.cuisine),
    index('restaurants_rating_idx').on(table.rating),
  ],
);

export const dishes = pgTable(
  'dishes',
  {
    id: text('id').primaryKey(), // D0001..D3000 kept verbatim
    restaurantId: text('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    vegType: vegTypeEnum('veg_type').notNull(),
    jainFriendly: boolean('jain_friendly').notNull().default(false),
    spiceLevel: integer('spice_level').notNull(), // 0..5 in real dataset
    // Nullable on purpose: missing/unknown allergen data is treated as UNSAFE by safety.ts
    allergens: text('allergens').array(),
    price: integer('price').notNull(), // Integer INR
    prepMinutes: integer('prep_minutes').notNull(),
    rating: doublePrecision('rating').notNull(),
  },
  (table) => [
    index('dishes_restaurant_idx').on(table.restaurantId),
    index('dishes_veg_jain_idx').on(table.vegType, table.jainFriendly),
    index('dishes_price_idx').on(table.price),
    index('dishes_spice_idx').on(table.spiceLevel),
  ],
);

export const carts = pgTable(
  'carts',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    restaurantId: text('restaurant_id').references(() => restaurants.id, { onDelete: 'set null' }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('carts_user_id_unique').on(table.userId)],
);

export const cartItems = pgTable(
  'cart_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    cartId: uuid('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'cascade' }),
    quantity: integer('quantity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex('cart_items_cart_dish_unique').on(table.cartId, table.dishId)],
);

export const orderConfirmations = pgTable(
  'order_confirmations',
  {
    id: text('id').primaryKey(), // random cfm_...
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    cartHash: text('cart_hash').notNull(),
    total: integer('total').notNull(), // Integer INR
    highValueAcknowledged: boolean('high_value_acknowledged').notNull().default(false),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('confirmations_user_idx').on(table.userId)],
);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    restaurantId: text('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'restrict' }),
    confirmationId: text('confirmation_id')
      .notNull()
      .references(() => orderConfirmations.id, { onDelete: 'restrict' }),
    deliveryAddress: text('delivery_address').notNull(),
    subtotal: integer('subtotal').notNull(),
    deliveryFee: integer('delivery_fee').notNull(),
    total: integer('total').notNull(),
    etaMinutes: integer('eta_minutes').notNull(),
    placedAt: timestamp('placed_at', { withTimezone: true }).defaultNow().notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
    preparingAt: timestamp('preparing_at', { withTimezone: true }).notNull(),
    outForDeliveryAt: timestamp('out_for_delivery_at', { withTimezone: true }).notNull(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }).notNull(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('orders_confirmation_id_unique').on(table.confirmationId),
    index('orders_user_placed_idx').on(table.userId, table.placedAt),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    dishId: text('dish_id').notNull(),
    dishNameSnapshot: text('dish_name_snapshot').notNull(),
    unitPrice: integer('unit_price').notNull(),
    quantity: integer('quantity').notNull(),
    vegTypeSnapshot: vegTypeEnum('veg_type_snapshot').notNull(),
    allergensSnapshot: text('allergens_snapshot').array(),
  },
  (table) => [index('order_items_order_idx').on(table.orderId)],
);

export const conversations = pgTable(
  'conversations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull().default('New Kitchen Ticket'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('conversations_user_idx').on(table.userId)],
);

export const conversationRestrictions = pgTable('conversation_restrictions', {
  conversationId: uuid('conversation_id')
    .primaryKey()
    .references(() => conversations.id, { onDelete: 'cascade' }),
  extraAllergens: text('extra_allergens').array().notNull().default([]),
  overrideDiet: dietEnum('override_diet'),
  maxBudget: integer('max_budget'),
  maxEtaMinutes: integer('max_eta_minutes'),
  approvedConfirmationId: text('approved_confirmation_id'),
  pendingConfirmationId: text('pending_confirmation_id'),
  pendingCartHash: text('pending_cart_hash'),
  pendingRequiresHighValueAck: boolean('pending_requires_high_value_ack').notNull().default(false),
  pendingTotal: integer('pending_total'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export const messages = pgTable(
  'messages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(), // user | assistant | tool
    content: text('content').notNull(),
    toolTrace: jsonb('tool_trace'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('messages_conversation_idx').on(table.conversationId, table.createdAt)],
);

export const groupStatusEnum = pgEnum('group_status', ['OPEN', 'ORDERED', 'EXPIRED']);

export const groupOrders = pgTable(
  'group_orders',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    // Store ONLY SHA-256 hash of the share link token (never raw token).
    shareTokenHash: text('share_token_hash').notNull(),
    organiserUserId: uuid('organiser_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    restaurantId: text('restaurant_id')
      .notNull()
      .references(() => restaurants.id, { onDelete: 'restrict' }),
    title: text('title').notNull().default('Group Kitchen Ticket'),
    status: groupStatusEnum('status').notNull().default('OPEN'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    orderId: uuid('order_id').references(() => orders.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('group_orders_share_token_hash_unique').on(table.shareTokenHash),
    index('group_orders_organiser_idx').on(table.organiserUserId),
  ],
);

export const groupOrderItems = pgTable(
  'group_order_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    groupOrderId: uuid('group_order_id')
      .notNull()
      .references(() => groupOrders.id, { onDelete: 'cascade' }),
    guestName: text('guest_name').notNull(),
    guestDiet: dietEnum('guest_diet').notNull().default('nonveg'),
    guestAllergens: text('guest_allergens').array().notNull().default([]),
    dishId: text('dish_id')
      .notNull()
      .references(() => dishes.id, { onDelete: 'restrict' }),
    quantity: integer('quantity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('group_order_items_group_idx').on(table.groupOrderId)],
);

export type UserRow = typeof users.$inferSelect;
export type RestaurantRow = typeof restaurants.$inferSelect;
export type DishRow = typeof dishes.$inferSelect;
export type Diet = (typeof dietEnum.enumValues)[number];
export type VegType = (typeof vegTypeEnum.enumValues)[number];
