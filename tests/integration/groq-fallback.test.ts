import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { DEFAULT_GROQ_MODEL, runGenieTurn } from '@/agent/genie';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('P1.6: Groq fallback works live when Gemini fails', () => {
  it('falls back to Groq and succeeds when GOOGLE_GENERATIVE_AI_API_KEY is invalid', async () => {
    if (!process.env.GROQ_API_KEY) {
      throw new Error('GROQ_API_KEY must be set in .env.local to run this live test.');
    }

    const { user, token } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    createdUserIds.push(user.id);
    const [row] = await getDb().select().from(users).where(eq(users.id, user.id)).limit(1);

    const prevGemini = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = 'invalid_key_to_force_fallback';

    try {
      const turn = await runGenieTurn({
        user: row!,
        bearerToken: token,
        mcpUrl: 'https://twiggy-genie-theta-swart.vercel.app/mcp',
        message: 'something nice',
      });
      expect(turn.fallback_used).toBe(true);
      expect(turn.model_used).toBe(DEFAULT_GROQ_MODEL);
      expect(turn.reply.length).toBeGreaterThan(5);
    } finally {
      process.env.GOOGLE_GENERATIVE_AI_API_KEY = prevGemini;
      await revokeRawToken(token).catch(() => {});
    }
  }, 45_000);
});
