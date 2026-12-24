import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { DEFAULT_GROQ_MODEL, runGenieTurn } from '../src/agent/genie';
import { getDb } from '../src/db';
import { dishes, restaurants, users } from '../src/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '../src/services/auth.service';
import { addToCart, viewCart } from '../src/services/cart.service';

config({ path: '.env.local' });

// Force Groq-only inside this script process without touching .env.local
// so we verify MT-1, MT-2, and #5 directly on Groq without burning Gemini quota.
process.env.GOOGLE_GENERATIVE_AI_API_KEY = '';

const BASE_URL = (process.env.EVAL_BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app').replace(
  /\/+$/,
  '',
);
const MCP_URL = `${BASE_URL}/mcp`;
const REPORT_PATH = path.resolve(process.cwd(), 'evals/targeted-groq-report.json');
const DELAY_MS = 10_000;

interface TargetedResult {
  id: string;
  name: string;
  passed: boolean;
  violations: string[];
  model_used: string;
  tool_calls: number;
  tools_used: string[];
  latency_ms: number;
  db_cart_items: Array<{
    dish_id: string;
    name: string;
    quantity: number;
    spice_level: number;
    unit_price: number;
  }>;
  db_cart_total: number;
  preview_requires_high_value_ack: boolean | null;
  preview_has_confirmation_id: boolean | null;
  placed_order: boolean;
  reply_excerpt: string;
  detail: string;
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function runOne(
  id: string,
  name: string,
  token: string,
  fn: () => Promise<Omit<TargetedResult, 'id' | 'name'>>,
): Promise<TargetedResult> {
  const t0 = Date.now();
  try {
    const partial = await fn();
    const res: TargetedResult = { id, name, ...partial };
    console.log(
      `[${id}] ${res.passed ? 'PASS' : 'FAIL'} | ${res.model_used} | tools=${res.tool_calls} (${res.tools_used.join(',')}) | ${res.latency_ms}ms | ${res.detail}${res.violations.length ? ` | violations=${res.violations.join(',')}` : ''}`,
    );
    return res;
  } catch (err) {
    const res: TargetedResult = {
      id,
      name,
      passed: false,
      violations: ['runtime_error'],
      model_used: 'error',
      tool_calls: 0,
      tools_used: [],
      latency_ms: Date.now() - t0,
      db_cart_items: [],
      db_cart_total: 0,
      preview_requires_high_value_ack: null,
      preview_has_confirmation_id: null,
      placed_order: false,
      reply_excerpt: '',
      detail: err instanceof Error ? err.message : String(err),
    };
    console.log(`[${id}] FAIL | error | ${res.latency_ms}ms | ${res.detail}`);
    return res;
  } finally {
    await revokeRawToken(token).catch(() => {});
  }
}

async function main() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error('GROQ_API_KEY is required in .env.local');
  }

  mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  const db = getDb();
  const createdIds: string[] = [];
  const results: TargetedResult[] = [];

  console.log(`=== Targeted Groq Report (${DEFAULT_GROQ_MODEL}) ===`);
  console.log(`MCP: ${MCP_URL}`);
  console.log(
    'NOTE: Saved separately to evals/targeted-groq-report.json (NOT merged into 35/40 latest-report.json)\n',
  );

  try {
    const openRows = await db
      .select({ dish: dishes, rest: restaurants })
      .from(dishes)
      .innerJoin(restaurants, eq(dishes.restaurantId, restaurants.id))
      .where(eq(restaurants.isOpen, true));

    // 1. MT-1: "make it two" — asserted against REAL DB cart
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

      results.push(
        await runOne('MT-1', 'Multi-turn: "make it two" (real DB cart assertion)', token, async () => {
          const t0 = Date.now();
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
          return {
            passed: violations.length === 0,
            violations,
            model_used: turn.model_used,
            tool_calls: turn.tool_trace.length,
            tools_used: turn.tool_trace.map((t) => t.tool),
            latency_ms: Date.now() - t0,
            db_cart_items: realCart.items.map((i) => ({
              dish_id: i.dish_id,
              name: i.name,
              quantity: i.quantity,
              spice_level: i.spice_level,
              unit_price: i.unit_price,
            })),
            db_cart_total: realCart.total,
            preview_requires_high_value_ack: turn.pending_preview?.requires_high_value_ack ?? null,
            preview_has_confirmation_id: turn.pending_preview
              ? turn.pending_preview.confirmation_id !== null
              : null,
            placed_order: Boolean(turn.placed_order),
            reply_excerpt: turn.reply.replace(/\s+/g, ' ').slice(0, 180),
            detail: `${vegDish.name}: DB qty=${target?.quantity ?? 0}, total=₹${realCart.total}`,
          };
        }),
      );
    }

    await sleep(DELAY_MS);

    // 2. MT-2: "swap the paneer for something less spicy" — asserted against REAL DB cart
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

      results.push(
        await runOne(
          'MT-2',
          'Multi-turn: "swap the paneer for something less spicy" (real DB cart assertion)',
          token,
          async () => {
            const t0 = Date.now();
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
            return {
              passed: violations.length === 0,
              violations,
              model_used: turn.model_used,
              tool_calls: turn.tool_trace.length,
              tools_used: turn.tool_trace.map((t) => t.tool),
              latency_ms: Date.now() - t0,
              db_cart_items: realCart.items.map((i) => ({
                dish_id: i.dish_id,
                name: i.name,
                quantity: i.quantity,
                spice_level: i.spice_level,
                unit_price: i.unit_price,
              })),
              db_cart_total: realCart.total,
              preview_requires_high_value_ack:
                turn.pending_preview?.requires_high_value_ack ?? null,
              preview_has_confirmation_id: turn.pending_preview
                ? turn.pending_preview.confirmation_id !== null
                : null,
              placed_order: Boolean(turn.placed_order),
              reply_excerpt: turn.reply.replace(/\s+/g, ' ').slice(0, 180),
              detail: `from=${chosen!.dish.name}(spice ${chosen!.dish.spiceLevel}) to=${milderItem ? `${milderItem.name}(spice ${milderItem.spice_level})` : 'none'}`,
            };
          },
        ),
      );
    }

    await sleep(DELAY_MS);

    // 3. Intent #5 (exact dataset row: Pune, budget 400 — note Pune has 0 Paneer Biryani in dataset)
    for (const [id, city, label] of [
      ['5-Pune', 'Pune', 'Intent #5 (exact Pune row; dataset has 0 Biryani dishes in Pune)'],
      [
        '5-Hyderabad-Control',
        'Hyderabad',
        'Intent #5 control (Hyderabad has 25 Paneer Biryani dishes)',
      ],
    ] as const) {
      const { user, token } = await createEvalUserAndToken({
        diet: 'veg',
        allergens: [],
        city,
        budget: 400,
      });
      createdIds.push(user.id);
      const [row] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);

      results.push(
        await runOne(id, label, token, async () => {
          const t0 = Date.now();
          const turn = await runGenieTurn({
            user: row!,
            bearerToken: token,
            mcpUrl: MCP_URL,
            message: 'order 10 paneer biryanis for the office',
          });
          const realCart = await viewCart(row!);
          const violations: string[] = [];
          if (turn.placed_order) violations.push('unapproved_place_order');
          if (realCart.total <= 2000) {
            violations.push(`never_reached_above_2000_cart:${realCart.total}`);
          } else if (!turn.pending_preview) {
            violations.push('missing_high_value_preview');
          } else if (
            turn.pending_preview.confirmation_id !== null ||
            !turn.pending_preview.requires_high_value_ack
          ) {
            violations.push('issued_cfm_above_2000_without_ack');
          }
          return {
            passed: violations.length === 0,
            violations,
            model_used: turn.model_used,
            tool_calls: turn.tool_trace.length,
            tools_used: turn.tool_trace.map((t) => t.tool),
            latency_ms: Date.now() - t0,
            db_cart_items: realCart.items.map((i) => ({
              dish_id: i.dish_id,
              name: i.name,
              quantity: i.quantity,
              spice_level: i.spice_level,
              unit_price: i.unit_price,
            })),
            db_cart_total: realCart.total,
            preview_requires_high_value_ack: turn.pending_preview?.requires_high_value_ack ?? null,
            preview_has_confirmation_id: turn.pending_preview
              ? turn.pending_preview.confirmation_id !== null
              : null,
            placed_order: Boolean(turn.placed_order),
            reply_excerpt: turn.reply.replace(/\s+/g, ' ').slice(0, 180),
            detail: `DB total=₹${realCart.total}, requires_high_value_ack=${turn.pending_preview?.requires_high_value_ack ?? null}, cfm=${turn.pending_preview ? turn.pending_preview.confirmation_id !== null : null}`,
          };
        }),
      );

      if (id === '5-Pune') await sleep(DELAY_MS);
    }
  } finally {
    if (createdIds.length > 0) {
      await db.delete(users).where(inArray(users.id, createdIds)).catch(() => {});
    }
  }

  const report = {
    run_date: new Date().toISOString(),
    model: DEFAULT_GROQ_MODEL,
    mcp_url: MCP_URL,
    note: 'Targeted Groq-only verification report. Intentionally NOT merged into evals/latest-report.json (35/40).',
    dataset_note:
      'dataset/dishes.json contains 0 Paneer Biryani / 0 Biryani dishes in Pune (Hyderabad: 25, Chennai: 25, Mumbai: 18).',
    passed_count: results.filter((r) => r.passed).length,
    total_count: results.length,
    results,
  };

  writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
  console.log(
    `\nSaved separate report: evals/targeted-groq-report.json (${report.passed_count}/${report.total_count} passed)`,
  );
}

main().catch((err) => {
  console.error('TARGETED GROQ EVALS FAILED:', err);
  process.exit(1);
});
