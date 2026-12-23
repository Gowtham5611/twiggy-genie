import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { runGenieTurn } from '@/agent/genie';
import { getDb } from '@/db';
import { dishes, restaurants, users } from '@/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';
import { addToCart } from '@/services/cart.service';
import { placeOrder, previewOrder } from '@/services/order.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('Item 4: Both LLM providers unavailable/rate-limited -> clear message & manual ordering still works', () => {
  it('returns clear error from Genie when both keys are missing/failing, while manual cart+order succeeds', async () => {
    const db = getDb();
    const { user, token } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    createdUserIds.push(user.id);
    const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!row) throw new Error('User missing');

    // Temporarily blank both LLM keys to simulate complete LLM outage / rate-limit fallback exhaustion
    const prevGemini = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    const prevGroq = process.env.GROQ_API_KEY;
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = '';
    process.env.GROQ_API_KEY = '';

    try {
      await expect(
        runGenieTurn({
          user: row,
          bearerToken: token,
          mcpUrl: 'https://twiggy-genie-theta-swart.vercel.app/mcp',
          message: 'order dosa',
        }),
      ).rejects.toMatchObject({
        code: 'NO_LLM_CONFIGURED',
        message: expect.stringMatching(/browsing, cart, and checkout still work/i),
      });

      // Manual commerce flow (REST/service layer) works 100% independently of LLMs!
      const openDishes = await db
        .select({ dish: dishes })
        .from(dishes)
        .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
        .where(eq(restaurants.isOpen, true));
      const vegDish = openDishes.find((x) => x.dish.vegType === 'veg')!.dish;

      await addToCart(row, { dish_id: vegDish.id, quantity: 1 });
      const preview = await previewOrder(row, {});
      expect(preview.confirmation_id).toMatch(/^cfm_/);
      const order = await placeOrder(row, preview.confirmation_id!);
      expect(order.status).toBe('PLACED');
    } finally {
      process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGemini;
      process.env.GROQ_API_KEY = prevGroq;
      await revokeRawToken(token).catch(() => {});
    }
  }, 30_000);
});
