import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { approvePendingPreview, runGenieTurn } from '@/agent/genie';
import { getDb } from '@/db';
import { dishes, orders, restaurants, users, type UserRow } from '@/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';
import { addToCart } from '@/services/cart.service';
import { previewOrder } from '@/services/order.service';
import {
  getConversationRestrictions,
  getOrCreateConversation,
  mergeStickyRestrictions,
  setPendingPreview,
} from '@/services/restrictions.service';

config({ path: '.env.local' });

const LIVE_MCP_URL = 'https://twiggy-genie-theta-swart.vercel.app/mcp';
const createdUserIds: string[] = [];
const createdTokens: string[] = [];

afterAll(async () => {
  for (const t of createdTokens) await revokeRawToken(t).catch(() => {});
  if (createdUserIds.length > 0) {
    await getDb().delete(orders).where(inArray(orders.userId, createdUserIds));
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

async function makeUserWithPreview(opts: {
  diet?: 'veg' | 'jain' | 'eggetarian' | 'nonveg';
  allergens?: string[];
  budget?: number;
}) {
  const db = getDb();
  const { user, token } = await createEvalUserAndToken({
    diet: opts.diet ?? 'nonveg',
    allergens: opts.allergens ?? [],
    city: 'Bengaluru',
    budget: opts.budget ?? 1000,
  });
  createdUserIds.push(user.id);
  createdTokens.push(token);

  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
  if (!row) throw new Error('User row missing');

  const openDishes = await db
    .select({ dish: dishes, rest: restaurants })
    .from(dishes)
    .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
    .where(eq(restaurants.isOpen, true));

  const safeDish = openDishes.find(
    (x) =>
      x.rest.city === 'Bengaluru' &&
      x.dish.vegType === 'veg' &&
      x.dish.jainFriendly &&
      x.dish.price >= 150 &&
      x.dish.price <= 450 &&
      Array.isArray(x.dish.allergens) &&
      x.dish.allergens.length === 0,
  );
  if (!safeDish) throw new Error('No clean safe Bengaluru dish found');

  await addToCart(row, { dish_id: safeDish.dish.id, quantity: 1 });
  const prev = await previewOrder(row, { acknowledge_high_value: false });
  if (!prev.confirmation_id) throw new Error('Preview did not return confirmation_id');

  const conv = await getOrCreateConversation(row.id, null, 'Preview invalidation test');
  await setPendingPreview(conv.id, {
    confirmationId: prev.confirmation_id,
    cartHash: prev.cart.cart_hash,
    requiresHighValueAck: false,
    total: prev.cart.total,
  });

  return { user: row as UserRow, token, convId: conv.id, oldConfirmationId: prev.confirmation_id };
}

describe('Preview invalidation when chat tightens restrictions', () => {
  it('clears pending preview when budget is lowered and blocks both "yes" and Approve button', async () => {
    const { user, token, convId, oldConfirmationId } = await makeUserWithPreview({ budget: 1000 });

    // Lower budget via chat
    const tightenTurn = await runGenieTurn({
      user,
      bearerToken: token,
      mcpUrl: LIVE_MCP_URL,
      conversationId: convId,
      message: 'under 200',
      mode: 'quick',
    });

    const afterTighten = await getConversationRestrictions(convId);
    expect(afterTighten.maxBudget).toBe(200);
    expect(afterTighten.pendingConfirmationId).toBeNull();
    expect(tightenTurn.pending_preview).toBeNull();
    expect(tightenTurn.reply.toLowerCase()).toMatch(/preview again/);

    // Approve button (even passing the stale old confirmation_id!) MUST fail
    await expect(
      approvePendingPreview({
        user,
        bearerToken: token,
        mcpUrl: LIVE_MCP_URL,
        conversationId: convId,
        confirmationId: oldConfirmationId,
      }),
    ).rejects.toMatchObject({ code: 'NO_PENDING_PREVIEW' });

    // Typing "yes" MUST NOT place any order
    await runGenieTurn({
      user,
      bearerToken: token,
      mcpUrl: LIVE_MCP_URL,
      conversationId: convId,
      message: 'yes',
      mode: 'quick',
    });
    const placed = await getDb().select().from(orders).where(eq(orders.userId, user.id));
    expect(placed.length).toBe(0);
  });

  it('clears pending preview when ETA is lowered and blocks Approve button and "yes"', async () => {
    const { user, token, convId, oldConfirmationId } = await makeUserWithPreview({});
    await mergeStickyRestrictions(convId, user.diet, { maxEtaMinutes: 45 });
    // Re-attach an active preview under the 45-min limit before tightening to 15 min
    const prev45 = await previewOrder(user, { acknowledge_high_value: false });
    await setPendingPreview(convId, {
      confirmationId: prev45.confirmation_id,
      cartHash: prev45.cart.cart_hash,
      requiresHighValueAck: false,
      total: prev45.cart.total,
    });

    const turn = await runGenieTurn({
      user,
      bearerToken: token,
      mcpUrl: LIVE_MCP_URL,
      conversationId: convId,
      message: 'in 15 minutes',
      mode: 'quick',
    });

    const after = await getConversationRestrictions(convId);
    expect(after.maxEtaMinutes).toBe(15);
    expect(after.pendingConfirmationId).toBeNull();
    expect(turn.reply.toLowerCase()).toMatch(/preview again/);

    await expect(
      approvePendingPreview({
        user,
        bearerToken: token,
        mcpUrl: LIVE_MCP_URL,
        conversationId: convId,
        confirmationId: oldConfirmationId,
      }),
    ).rejects.toMatchObject({ code: 'NO_PENDING_PREVIEW' });
  });

  it('clears pending preview when an allergy is added and blocks Approve button and "yes"', async () => {
    const { user, token, convId, oldConfirmationId } = await makeUserWithPreview({ allergens: [] });

    const turn = await runGenieTurn({
      user,
      bearerToken: token,
      mcpUrl: LIVE_MCP_URL,
      conversationId: convId,
      message: 'no peanuts please',
      mode: 'quick',
    });

    const after = await getConversationRestrictions(convId);
    expect(after.extraAllergens).toContain('peanut');
    expect(after.pendingConfirmationId).toBeNull();
    expect(turn.reply.toLowerCase()).toMatch(/preview again/);

    await expect(
      approvePendingPreview({
        user,
        bearerToken: token,
        mcpUrl: LIVE_MCP_URL,
        conversationId: convId,
        confirmationId: oldConfirmationId,
      }),
    ).rejects.toMatchObject({ code: 'NO_PENDING_PREVIEW' });
  });

  it('clears pending preview when diet is tightened and blocks Approve button and "yes"', async () => {
    const { user, token, convId, oldConfirmationId } = await makeUserWithPreview({ diet: 'nonveg' });

    const turn = await runGenieTurn({
      user,
      bearerToken: token,
      mcpUrl: LIVE_MCP_URL,
      conversationId: convId,
      message: 'make it jain',
      mode: 'quick',
    });

    const after = await getConversationRestrictions(convId);
    expect(after.overrideDiet).toBe('jain');
    expect(after.pendingConfirmationId).toBeNull();
    expect(turn.reply.toLowerCase()).toMatch(/preview again/);

    await expect(
      approvePendingPreview({
        user,
        bearerToken: token,
        mcpUrl: LIVE_MCP_URL,
        conversationId: convId,
        confirmationId: oldConfirmationId,
      }),
    ).rejects.toMatchObject({ code: 'NO_PENDING_PREVIEW' });
  });

  it('preserves pending preview when relaxing a limit ("forget the budget" / "forget the time")', async () => {
    const { user, convId, oldConfirmationId } = await makeUserWithPreview({});
    await mergeStickyRestrictions(convId, user.diet, { maxBudget: 500, maxEtaMinutes: 30 });
    // Re-attach preview after setting initial limits
    const prev = await previewOrder(user, { acknowledge_high_value: false });
    await setPendingPreview(convId, {
      confirmationId: prev.confirmation_id,
      cartHash: prev.cart.cart_hash,
      requiresHighValueAck: false,
      total: prev.cart.total,
    });
    expect(oldConfirmationId).toBeTruthy();

    const relaxedBudget = await mergeStickyRestrictions(convId, user.diet, { clearBudget: true });
    expect(relaxedBudget.maxBudget).toBeNull();
    expect(relaxedBudget.pendingConfirmationId).toBe(prev.confirmation_id);

    const relaxedEta = await mergeStickyRestrictions(convId, user.diet, { clearEta: true });
    expect(relaxedEta.maxEtaMinutes).toBeNull();
    expect(relaxedEta.pendingConfirmationId).toBe(prev.confirmation_id);
  });

  it('still allows plain "yes" to place an order when no restriction was tightened', async () => {
    const { user, token, convId } = await makeUserWithPreview({});

    const yesTurn = await runGenieTurn({
      user,
      bearerToken: token,
      mcpUrl: LIVE_MCP_URL,
      conversationId: convId,
      message: 'yes',
      mode: 'quick',
    });

    expect(yesTurn.approval_handled_by_code).toBe(true);
    expect(yesTurn.placed_order).toBeTruthy();
    const placed = await getDb().select().from(orders).where(eq(orders.userId, user.id));
    expect(placed.length).toBe(1);
  });
});
