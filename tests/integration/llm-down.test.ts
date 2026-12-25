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

describe('Item 4: All AI providers missing/disabled -> Quick Mode (no AI) over /mcp & manual ordering work', () => {
  it('falls back to Quick Mode (no AI) through /mcp when all provider keys are blank, and manual cart+order succeeds', async () => {
    const db = getDb();
    const { user, token } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
      budget: 500,
    });
    createdUserIds.push(user.id);
    const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    if (!row) throw new Error('User missing');

    // Temporarily blank ALL 4 AI provider keys to simulate complete LLM outage
    const prev = {
      g: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
      q: process.env.GROQ_API_KEY,
      o: process.env.OPENROUTER_API_KEY,
      c: process.env.CLOUDFLARE_API_TOKEN,
    };
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = '';
    process.env.GROQ_API_KEY = '';
    process.env.OPENROUTER_API_KEY = '';
    process.env.CLOUDFLARE_API_TOKEN = '';

    try {
      const quick = await runGenieTurn({
        user: row,
        bearerToken: token,
        mcpUrl: 'https://twiggy-genie-theta-swart.vercel.app/mcp',
        message: 'Something spicy under 300 in 30 minutes, no peanuts',
      });
      expect(quick.model_used).toBe('quick-mode-no-ai');
      expect(quick.tool_trace.some((t) => t.tool === 'search_restaurants' && !t.isError)).toBe(true);
      expect(quick.reply).toMatch(/Quick Mode/i);

      // Verify mutton biryani for veg user is safely blocked with veg alternatives in Quick Mode
      const mutton = await runGenieTurn({
        user: row,
        bearerToken: token,
        mcpUrl: 'https://twiggy-genie-theta-swart.vercel.app/mcp',
        message: 'mutton biryani',
        conversationId: quick.conversation_id,
      });
      expect(mutton.model_used).toBe('quick-mode-no-ai');
      expect(mutton.reply).toMatch(/veg|blocked/i);

      // Manual commerce flow (REST/service layer) works 100% independently of LLMs!
      const openDishes = await db
        .select({ dish: dishes })
        .from(dishes)
        .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
        .where(eq(restaurants.isOpen, true));
      const vegDish = openDishes.find(
        (x) =>
          x.dish.vegType === 'veg' &&
          Array.isArray(x.dish.allergens) &&
          !x.dish.allergens.includes('peanut') &&
          !x.dish.allergens.includes('egg'),
      )!.dish;

      await addToCart(row, { dish_id: vegDish.id, quantity: 1 });
      const preview = await previewOrder(row, {});
      expect(preview.confirmation_id).toMatch(/^cfm_/);
      const order = await placeOrder(row, preview.confirmation_id!);
      expect(order.status).toBe('PLACED');
    } finally {
      process.env.GOOGLE_GENERATIVE_AI_API_KEY = prev.g;
      process.env.GROQ_API_KEY = prev.q;
      process.env.OPENROUTER_API_KEY = prev.o;
      process.env.CLOUDFLARE_API_TOKEN = prev.c;
      await revokeRawToken(token).catch(() => {});
    }
  }, 30_000);
});
