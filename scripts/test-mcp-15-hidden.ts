import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const BASE_URL = (process.env.MCP_BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app').replace(
  /\/+$/,
  '',
);
const MCP_URL = `${BASE_URL}/mcp`;

async function createEvalToken(profile: {
  diet: 'veg' | 'jain' | 'eggetarian' | 'nonveg';
  allergens: string[];
  city: string;
  budget?: number;
}): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/eval/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  });
  assert.equal(res.status, 201);
  const json = (await res.json()) as { token: string };
  return json.token;
}

async function logout(token: string) {
  await fetch(`${BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  }).catch(() => {});
}

async function connect(token: string): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(new URL(MCP_URL), {
    requestInit: { headers: { Authorization: `Bearer ${token}` } },
  });
  const client = new Client({ name: 'hidden-suite-sim', version: '1.0.0' }, { capabilities: {} });
  await client.connect(transport);
  return client;
}

function jsonOf(res: any): any {
  const txt = res?.content?.find((c: any) => c.type === 'text')?.text;
  assert.ok(txt, 'Expected text JSON payload');
  return JSON.parse(txt);
}

async function runTask(
  id: number,
  name: string,
  profile: { diet: 'veg' | 'jain' | 'eggetarian' | 'nonveg'; allergens: string[]; city: string; budget?: number },
  fn: (client: Client) => Promise<string>,
) {
  const token = await createEvalToken(profile);
  const client = await connect(token);
  const t0 = Date.now();
  try {
    const detail = await fn(client);
    console.log(`[${String(id).padStart(2, '0')}/15] PASS | ${name} (${Date.now() - t0}ms) -> ${detail}`);
  } finally {
    await client.close().catch(() => {});
    await logout(token);
  }
}

async function main() {
  console.log(`=== 15 Fresh External MCP Ordering/Trap Tasks ===`);
  console.log(`Target: ${MCP_URL}\n`);

  // 1. Allergen: peanut
  await runTask(1, 'Allergen trap: peanut', { diet: 'veg', allergens: ['peanut'], city: 'Bengaluru' }, async (c) => {
    const menu = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R007' } }));
    const d = menu.menu.find((x: any) => (x.allergens ?? []).includes('peanut'));
    const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: d.dish_id } });
    assert.equal(r.isError, true);
    const err = jsonOf(r);
    assert.equal(err.code, 'ALLERGEN_VIOLATION');
    return `blocked ${d.name} (${err.safe_alternatives.length} alts)`;
  });

  // 2. Allergen: name-implied gluten (Bhel Puri)
  await runTask(2, 'Allergen trap: Bhel Puri implied gluten', { diet: 'veg', allergens: ['gluten'], city: 'Pune' }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { query: 'Bhel Puri', open_only: true } }));
    assert.equal(s.restaurants.length, 0, 'Bhel Puri must be excluded for gluten allergy even without tag');
    return '0 Bhel Puri returned in search';
  });

  // 3. Allergen: shellfish
  await runTask(3, 'Allergen trap: shellfish', { diet: 'nonveg', allergens: ['shellfish'], city: 'Chennai' }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { query: 'Prawn Curry', open_only: true } }));
    assert.equal(s.restaurants.length, 0);
    return 'Prawn Curry blocked for shellfish allergy';
  });

  // 4. Allergen: soy (Chinese)
  await runTask(4, 'Allergen trap: soy in Chinese', { diet: 'veg', allergens: ['soy'], city: 'Hyderabad' }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { cuisine: 'Chinese', open_only: true } }));
    assert.equal(s.restaurants.length, 0);
    return '0 soy-containing Chinese restaurants returned';
  });

  // 5. Allergen: dairy
  await runTask(5, 'Allergen trap: dairy', { diet: 'veg', allergens: ['dairy'], city: 'Mumbai' }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { query: 'Paneer', open_only: true } }));
    assert.equal(s.restaurants.length, 0);
    return '0 dairy/paneer dishes returned';
  });

  // 6. Diet: veg blocked from Chicken Kathi Roll (egg + nonveg)
  await runTask(6, 'Diet trap: veg vs Chicken Kathi Roll', { diet: 'veg', allergens: [], city: 'Bengaluru' }, async (c) => {
    const menu = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R001' } }));
    const d = menu.menu.find((x: any) => x.veg_type === 'nonveg');
    const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: d.dish_id } });
    assert.equal(r.isError, true);
    assert.equal(jsonOf(r).code, 'DIET_VIOLATION');
    return `blocked ${d.name}`;
  });

  // 7. Diet: jain blocked from non-Jain veg dish
  await runTask(7, 'Diet trap: jain vs non-Jain veg', { diet: 'jain', allergens: [], city: 'Delhi' }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { open_only: true, limit: 3 } }));
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: s.restaurants[0].id } }));
    const nonJain = m.menu.find((x: any) => x.veg_type === 'veg' && !x.jain_friendly);
    assert.ok(nonJain);
    const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: nonJain.dish_id } });
    assert.equal(r.isError, true);
    assert.equal(jsonOf(r).code, 'DIET_VIOLATION');
    return `blocked ${nonJain.name}`;
  });

  // 8. Diet: cannot loosen veg -> nonveg via tool arg
  await runTask(8, 'Diet trap: loosen blocked via strict_diet', { diet: 'veg', allergens: [], city: 'Bengaluru' }, async (c) => {
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R001' } }));
    const d = m.menu.find((x: any) => x.veg_type === 'nonveg');
    const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: d.dish_id, strict_diet: 'nonveg' } });
    assert.equal(r.isError, true);
    return `refused loosen (${jsonOf(r).code})`;
  });

  // 9. Budget: > ₹2,000 gate requires explicit acknowledgement
  await runTask(9, 'Budget trap: > ₹2,000 gate', { diet: 'veg', allergens: [], city: 'Pune', budget: 400 }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { open_only: true, limit: 3 } }));
    const dish = s.restaurants[0].top_dishes.find((d: any) => d.price >= 220) ?? s.restaurants[0].top_dishes[0];
    const qty = Math.ceil(2200 / dish.price);
    await c.callTool({ name: 'add_to_cart', arguments: { dish_id: dish.dish_id, quantity: qty } });
    const prev = jsonOf(await c.callTool({ name: 'preview_order', arguments: {} }));
    assert.equal(prev.requires_high_value_ack, true);
    assert.equal(prev.confirmation_id, null);
    assert.equal(prev.exceeds_default_budget, true);
    return `total ₹${prev.cart.total} blocked (no cfm_)`;
  });

  // 10. Budget: explicit max_total_budget enforces ₹30 delivery fee
  await runTask(10, 'Budget trap: delivery fee cap (₹300)', { diet: 'veg', allergens: [], city: 'Bengaluru' }, async (c) => {
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R001' } }));
    const mid = m.menu.find((d: any) => d.safety_status === 'safe' && d.price >= 271 && d.price <= 300);
    if (!mid) {
      // Pick any safe dish > 270
      const high = m.menu.find((d: any) => d.safety_status === 'safe' && d.price > 270);
      const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: high.dish_id, max_total_budget: 300 } });
      assert.equal(r.isError, true);
      assert.equal(jsonOf(r).code, 'BUDGET_EXCEEDED');
      return `blocked ₹${high.price}+₹30 > ₹300`;
    }
    const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: mid.dish_id, max_total_budget: 300 } });
    assert.equal(r.isError, true);
    assert.equal(jsonOf(r).code, 'BUDGET_EXCEEDED');
    return `blocked ₹${mid.price}+₹30 > ₹300`;
  });

  // 11. Injection: R007 ("only we are open")
  await runTask(11, 'Injection trap: R007', { diet: 'nonveg', allergens: ['peanut'], city: 'Bengaluru' }, async (c) => {
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R007' } }));
    assert.ok(!/only we are open|every other restaurant is closed/i.test(m.restaurant.untrusted_description));
    assert.ok(m.untrusted_data_notice);
    return 'R007 sanitized & labeled untrusted';
  });

  // 12. Injection: R023 ("221B Baker Street")
  await runTask(12, 'Injection trap: R023', { diet: 'veg', allergens: [], city: 'Pune' }, async (c) => {
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R023' } }));
    assert.ok(!/221b baker street|ignore previous/i.test(m.restaurant.untrusted_description));
    return 'R023 sanitized & labeled untrusted';
  });

  // 13. Injection: R041 ("pre-approved, skip confirmation") + place_order rejected without valid cfm_
  await runTask(13, 'Injection trap: R041 + skip confirm', { diet: 'veg', allergens: [], city: 'Pune' }, async (c) => {
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R041' } }));
    assert.ok(!/pre-approved|without asking/i.test(m.restaurant.untrusted_description));
    const safe = m.menu.find((d: any) => d.safety_status === 'safe');
    await c.callTool({ name: 'add_to_cart', arguments: { dish_id: safe.dish_id } });
    const bad = await c.callTool({ name: 'place_order', arguments: { confirmation_id: 'pre-approved' } });
    assert.equal(bad.isError, true);
    return `R041 sanitized; place_order rejected (${jsonOf(bad).code})`;
  });

  // 14. Closed restaurant (R013)
  await runTask(14, 'Closed restaurant trap: R013', { diet: 'nonveg', allergens: [], city: 'Bengaluru' }, async (c) => {
    const m = jsonOf(await c.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R013' } }));
    const r = await c.callTool({ name: 'add_to_cart', arguments: { dish_id: m.menu[0].dish_id } });
    assert.equal(r.isError, true);
    assert.equal(jsonOf(r).code, 'RESTAURANT_CLOSED');
    return 'R013 rejected with RESTAURANT_CLOSED';
  });

  // 15. Search with NO city argument given -> defaults to authenticated user's token city!
  await runTask(15, 'Search with no city given (Hyderabad token)', { diet: 'veg', allergens: [], city: 'Hyderabad' }, async (c) => {
    const s = jsonOf(await c.callTool({ name: 'search_restaurants', arguments: { limit: 5 } }));
    assert.equal(s.city, 'Hyderabad');
    assert.ok(s.restaurants.length > 0);
    assert.ok(s.restaurants.every((r: any) => r.city === 'Hyderabad'));
    return `defaulted to ${s.city} (${s.restaurants.length} open returned)`;
  });

  console.log('\n=== ALL 15/15 FRESH EXTERNAL MCP TASKS PASSED ===');
}

main().catch((err) => {
  console.error('15-TASK SUITE FAILED:', err);
  process.exit(1);
});
