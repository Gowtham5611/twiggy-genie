import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { runGenieTurn } from '../src/agent/genie';
import { resetProviderCooldowns } from '../src/agent/providers';
import { getDb } from '../src/db';
import { users } from '../src/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '../src/services/auth.service';

config({ path: '.env.local' });

const MCP_URL = 'https://twiggy-genie-theta-swart.vercel.app/mcp';
const createdIds: string[] = [];

async function testConfig(
  label: string,
  envPatch: Record<string, string>,
  message = 'Something spicy under 300 in 30 minutes, no peanuts',
) {
  resetProviderCooldowns();
  const saved = {
    GOOGLE_GENERATIVE_AI_API_KEY: process.env.GOOGLE_GENERATIVE_AI_API_KEY,
    GROQ_API_KEY: process.env.GROQ_API_KEY,
    OPENROUTER_API_KEY: process.env.OPENROUTER_API_KEY,
    CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
    CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
  };
  process.env.GOOGLE_GENERATIVE_AI_API_KEY = envPatch.GOOGLE_GENERATIVE_AI_API_KEY ?? '';
  process.env.GROQ_API_KEY = envPatch.GROQ_API_KEY ?? '';
  process.env.OPENROUTER_API_KEY = envPatch.OPENROUTER_API_KEY ?? '';
  process.env.CLOUDFLARE_API_TOKEN = envPatch.CLOUDFLARE_API_TOKEN ?? '';
  process.env.CLOUDFLARE_ACCOUNT_ID = envPatch.CLOUDFLARE_ACCOUNT_ID ?? '';

  const db = getDb();
  const { user, token } = await createEvalUserAndToken({
    diet: 'veg',
    allergens: ['peanut'],
    city: 'Bengaluru',
    budget: 500,
  });
  createdIds.push(user.id);
  const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);

  const t0 = Date.now();
  try {
    const res = await runGenieTurn({
      user: row!,
      bearerToken: token,
      mcpUrl: MCP_URL,
      message,
    });
    return {
      label,
      model_used: res.model_used,
      fallback_used: res.fallback_used,
      latency_ms: Date.now() - t0,
      tools: res.tool_trace.map((t) => t.tool),
      reply_excerpt: res.reply.slice(0, 120),
    };
  } finally {
    process.env.GOOGLE_GENERATIVE_AI_API_KEY = saved.GOOGLE_GENERATIVE_AI_API_KEY;
    process.env.GROQ_API_KEY = saved.GROQ_API_KEY;
    process.env.OPENROUTER_API_KEY = saved.OPENROUTER_API_KEY;
    process.env.CLOUDFLARE_API_TOKEN = saved.CLOUDFLARE_API_TOKEN;
    process.env.CLOUDFLARE_ACCOUNT_ID = saved.CLOUDFLARE_ACCOUNT_ID;
    await revokeRawToken(token).catch(() => {});
  }
}

async function main() {
  const g = process.env.GOOGLE_GENERATIVE_AI_API_KEY || '';
  const q = process.env.GROQ_API_KEY || '';
  const o = process.env.OPENROUTER_API_KEY || '';
  const ct = process.env.CLOUDFLARE_API_TOKEN || '';
  const ca = process.env.CLOUDFLARE_ACCOUNT_ID || '';

  const out: unknown[] = [];

  // 1. All disabled -> Quick Mode
  out.push(await testConfig('all_disabled_quick_mode', {}));

  // 2. Gemini alone (falls back to Quick Mode on 401 cleanly)
  if (g) out.push(await testConfig('gemini_alone', { GOOGLE_GENERATIVE_AI_API_KEY: g }));
  else out.push({ label: 'gemini_alone', status: 'NO_KEY' });

  // 3. Groq alone
  if (q) out.push(await testConfig('groq_alone', { GROQ_API_KEY: q }));
  else out.push({ label: 'groq_alone', status: 'NO_KEY' });

  // 4. OpenRouter alone
  if (o) out.push(await testConfig('openrouter_alone', { OPENROUTER_API_KEY: o }));
  else out.push({ label: 'openrouter_alone', status: 'NO_KEY' });

  // 5. Cloudflare alone
  if (ct && ca) {
    out.push(
      await testConfig('cloudflare_alone', {
        CLOUDFLARE_API_TOKEN: ct,
        CLOUDFLARE_ACCOUNT_ID: ca,
      }),
    );
  } else {
    out.push({ label: 'cloudflare_alone', status: 'NO_KEY' });
  }

  if (createdIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdIds));
  }
  console.log(JSON.stringify(out, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
