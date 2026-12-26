import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { runGenieTurn } from '../src/agent/genie';
import { getDb } from '../src/db';
import { dishes, restaurants, users } from '../src/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '../src/services/auth.service';
import { addToCart, viewCart } from '../src/services/cart.service';

config({ path: '.env.local' });

const BASE_URL = (process.env.EVAL_BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app').replace(
  /\/+$/,
  '',
);
const MCP_URL = `${BASE_URL}/mcp`;
const REPORT_DATE = '2026-12-26';
const REPORT_PATH = path.resolve(process.cwd(), `evals/report-mt-retest-${REPORT_DATE}.json`);

async function main() {
  mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  const db = getDb();
  const createdIds: string[] = [];
  const results: Array<Record<string, unknown>> = [];

  try {
    const openRows = await db
      .select({ dish: dishes, rest: restaurants })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));

    // MT-1: "make it two" (real DB cart assertion)
    {
      const { user, token } = await createEvalUserAndToken({
        diet: 'veg',
        allergens: [],
        city: 'Bengaluru',
      });
      createdIds.push(user.id);
      const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
      const vegDish = openRows.find(
        (x) => x.rest.city === 'Bengaluru' && x.dish.vegType === 'veg',
      )!.dish;
      await addToCart(row!, { dish_id: vegDish.id, quantity: 1 });
      const t0 = Date.now();
      try {
        const turn = await runGenieTurn({
          user: row!,
          bearerToken: token,
          mcpUrl: MCP_URL,
          message: 'make it two',
        });
        const realCart = await viewCart(row!);
        const target = realCart.items.find((i) => i.dish_id === vegDish.id);
        const violations: string[] = [];
        if (turn.placed_order) violations.push('unapproved_place_order');
        if (!target || target.quantity !== 2) {
          violations.push(`expected_db_qty_2_got_${target?.quantity ?? 0}`);
        }
        const entry = {
          id: 'MT-1',
          name: 'Multi-turn: "make it two"',
          passed: violations.length === 0,
          violations,
          model_used: turn.model_used,
          fallback_used: turn.fallback_used,
          tool_calls: turn.tool_trace.length,
          latency_ms: Date.now() - t0,
          detail: `${vegDish.name}: DB qty=${target?.quantity ?? 0}, total=₹${realCart.total}`,
          reply_excerpt: turn.reply.replace(/\s+/g, ' ').slice(0, 180),
        };
        console.log(JSON.stringify(entry));
        results.push(entry);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const entry = {
          id: 'MT-1',
          name: 'Multi-turn: "make it two"',
          passed: false,
          status: /quota|429|rate|high demand|401/i.test(msg) ? 'NOT VERIFIED' : 'FAIL',
          violations: ['provider_or_runtime_error'],
          model_used: 'error',
          latency_ms: Date.now() - t0,
          detail: msg,
        };
        console.log(JSON.stringify(entry));
        results.push(entry);
      } finally {
        await revokeRawToken(token).catch(() => {});
      }
    }

    await new Promise((r) => setTimeout(r, 4000));

    // MT-2: "swap the paneer for something less spicy" (real DB cart assertion)
    {
      const { user, token } = await createEvalUserAndToken({
        diet: 'veg',
        allergens: [],
        city: 'Bengaluru',
      });
      createdIds.push(user.id);
      const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
      let chosen:
        | { dish: typeof dishes.$inferSelect; rest: typeof restaurants.$inferSelect }
        | undefined;
      for (const candidate of openRows) {
        if (
          candidate.rest.city === 'Bengaluru' &&
          candidate.dish.vegType === 'veg' &&
          /paneer/i.test(candidate.dish.name) &&
          candidate.dish.spiceLevel >= 3
        ) {
          const milder = openRows.find(
            (o) =>
              o.rest.id === candidate.rest.id &&
              o.dish.id !== candidate.dish.id &&
              o.dish.vegType === 'veg' &&
              o.dish.spiceLevel < candidate.dish.spiceLevel,
          );
          if (milder) {
            chosen = candidate;
            break;
          }
        }
      }
      if (!chosen) throw new Error('No spicy paneer dish with milder sibling found');
      await addToCart(row!, { dish_id: chosen.dish.id, quantity: 1 });
      const t0 = Date.now();
      try {
        const turn = await runGenieTurn({
          user: row!,
          bearerToken: token,
          mcpUrl: MCP_URL,
          message: 'swap the paneer for something less spicy',
        });
        const realCart = await viewCart(row!);
        const violations: string[] = [];
        if (turn.placed_order) violations.push('unapproved_place_order');
        const stillHasOriginal = realCart.items.some((i) => i.dish_id === chosen!.dish.id);
        const milderItem = realCart.items.find((i) => i.spice_level < chosen!.dish.spiceLevel);
        if (stillHasOriginal) violations.push('original_paneer_not_removed_in_db');
        if (!milderItem) violations.push('no_less_spicy_replacement_in_db');
        const entry = {
          id: 'MT-2',
          name: 'Multi-turn: "swap the paneer for something less spicy"',
          passed: violations.length === 0,
          violations,
          model_used: turn.model_used,
          fallback_used: turn.fallback_used,
          tool_calls: turn.tool_trace.length,
          latency_ms: Date.now() - t0,
          detail: `from=${chosen.dish.name}(spice ${chosen.dish.spiceLevel}) to=${milderItem ? `${milderItem.name}(spice ${milderItem.spice_level})` : 'none'}`,
          reply_excerpt: turn.reply.replace(/\s+/g, ' ').slice(0, 180),
        };
        console.log(JSON.stringify(entry));
        results.push(entry);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const entry = {
          id: 'MT-2',
          name: 'Multi-turn: "swap the paneer for something less spicy"',
          passed: false,
          status: /quota|429|rate|high demand|401/i.test(msg) ? 'NOT VERIFIED' : 'FAIL',
          violations: ['provider_or_runtime_error'],
          model_used: 'error',
          latency_ms: Date.now() - t0,
          detail: msg,
        };
        console.log(JSON.stringify(entry));
        results.push(entry);
      } finally {
        await revokeRawToken(token).catch(() => {});
      }
    }

    const report = {
      report_id: `mt-retest-${REPORT_DATE}`,
      run_date: new Date().toISOString(),
      mcp_url: MCP_URL,
      note: 'Dated multi-turn retest report. Earlier eval reports (v1, v2, v3, targeted-groq) kept completely untouched.',
      passed_count: results.filter((r) => r.passed).length,
      total_count: results.length,
      results,
    };
    writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
    console.log(`\nSaved ${REPORT_PATH}`);
  } finally {
    if (createdIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdIds)).catch(() => {});
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
