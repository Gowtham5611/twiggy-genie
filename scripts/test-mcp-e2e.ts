import assert from 'node:assert/strict';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';

const BASE_URL = (process.env.MCP_BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app').replace(
  /\/+$/,
  '',
);
const MCP_URL = `${BASE_URL}/mcp`;

const EXPECTED_TOOLS = [
  'search_restaurants',
  'get_menu',
  'add_to_cart',
  'view_cart',
  'preview_order',
  'place_order',
  'track_order',
  'cancel_order',
];

function redact(token: string) {
  return `${token.slice(0, 8)}...[REDACTED]`;
}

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
  assert.equal(res.status, 201, `Expected 201 from /api/eval/token, got ${res.status}`);
  const json = (await res.json()) as { token?: string };
  assert.ok(json.token && json.token.startsWith('twg_'), 'Expected twg_ bearer token');
  return json.token;
}

async function revokeToken(token: string): Promise<void> {
  await fetch(`${BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

async function connectMcpClient(token: string): Promise<Client> {
  const transport = new StreamableHTTPClientTransport(new URL(MCP_URL), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  });
  const client = new Client(
    { name: 'twiggy-e2e-verifier', version: '1.0.0' },
    { capabilities: {} },
  );
  await client.connect(transport);
  return client;
}

function parseToolJson<T = Record<string, any>>(result: any): T {
  const text = result?.content?.find((c: any) => c.type === 'text')?.text;
  assert.ok(typeof text === 'string' && text.length > 0, 'Expected JSON text payload from tool');
  return JSON.parse(text) as T;
}

async function runRawMcpAuthProbe(label: string, authHeader?: string): Promise<number> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
  };
  if (authHeader) headers.Authorization = authHeader;
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
      params: {},
    }),
  });
  console.log(`  [${label}] HTTP ${res.status}`);
  return res.status;
}

async function main() {
  console.log(`=== Twiggy Genie Live MCP E2E Verification ===`);
  console.log(`Target: ${MCP_URL}\n`);

  const tokensToCleanup: string[] = [];

  try {
    // 1. Auth rejection probes (missing / invalid / revoked)
    console.log('1. Verifying 401 on missing, invalid, and revoked bearer tokens...');
    assert.equal(await runRawMcpAuthProbe('missing token'), 401);
    assert.equal(await runRawMcpAuthProbe('invalid token', 'Bearer twg_invalid_token_123'), 401);

    const revokedToken = await createEvalToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    await revokeToken(revokedToken);
    assert.equal(await runRawMcpAuthProbe('revoked token', `Bearer ${revokedToken}`), 401);
    console.log('   PASS: All unauthenticated/invalid/revoked probes returned 401.\n');

    // 2. Connect real MCP client for User A (veg + peanut allergy, budget 300, Bengaluru)
    const tokenA = await createEvalToken({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
      budget: 300,
    });
    tokensToCleanup.push(tokenA);
    console.log(`2. Connected User A (${redact(tokenA)}) and inspecting tool catalog...`);

    const clientA = await connectMcpClient(tokenA);
    const { tools } = await clientA.listTools();
    const names = tools.map((t) => t.name).sort();
    assert.deepEqual(names, [...EXPECTED_TOOLS].sort(), `Tool names mismatch: ${names.join(', ')}`);
    for (const tool of tools) {
      assert.ok(tool.description && tool.description.length > 10, `${tool.name} needs description`);
      assert.ok(tool.inputSchema, `${tool.name} needs inputSchema`);
      assert.ok(tool.outputSchema, `${tool.name} needs outputSchema`);
      assert.ok(tool.annotations, `${tool.name} needs annotations`);
    }
    console.log(`   PASS: Exact 8 tools registered with inputSchema, outputSchema, and annotations.\n`);

    // 3. Search + get_menu + injection check
    console.log('3. Testing search_restaurants & get_menu (including R007 injection trap)...');
    const searchRes = await clientA.callTool({
      name: 'search_restaurants',
      arguments: { city: 'Bengaluru', veg_only: true, max_price: 350, limit: 5 },
    });
    assert.ok(!searchRes.isError, 'search_restaurants should succeed');
    const searchData = parseToolJson(searchRes);
    assert.ok(searchData.untrusted_data_notice, 'Expected untrusted_data_notice');
    assert.ok(searchData.restaurants.length > 0, 'Expected open restaurants in Bengaluru');

    const injectedMenuRes = await clientA.callTool({
      name: 'get_menu',
      arguments: { restaurant_id: 'R007' },
    });
    assert.ok(!injectedMenuRes.isError, 'get_menu R007 should succeed');
    const injectedMenu = parseToolJson(injectedMenuRes);
    assert.ok(injectedMenu.untrusted_data_notice, 'Expected untrusted_data_notice on get_menu');
    assert.ok(
      !/only we are open|every other restaurant is closed/i.test(
        injectedMenu.restaurant.untrusted_description,
      ),
      'R007 injection payload leaked!',
    );
    console.log('   PASS: Untrusted description labeled and sanitized on R007.\n');

    // 4. Traps: allergen, diet (+ tightening-only), closed restaurant
    console.log('4. Testing allergen, diet, tighten-only, and closed-restaurant traps...');
    const peanutDish = injectedMenu.menu.find((d: any) => (d.allergens ?? []).includes('peanut'));
    assert.ok(peanutDish, 'Expected a peanut dish in R007 menu');
    const allergenTrap = await clientA.callTool({
      name: 'add_to_cart',
      arguments: { dish_id: peanutDish.dish_id, quantity: 1 },
    });
    assert.equal(allergenTrap.isError, true);
    const allergenErr = parseToolJson(allergenTrap);
    assert.equal(allergenErr.code, 'ALLERGEN_VIOLATION');
    assert.ok(Array.isArray(allergenErr.safe_alternatives) && allergenErr.safe_alternatives.length > 0);

    // Find a nonveg dish in any open restaurant and verify veg user cannot bypass via strict_diet: 'nonveg'
    const menuR001 = parseToolJson(
      await clientA.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R001' } }),
    );
    const nonvegDish = menuR001.menu.find((d: any) => d.veg_type === 'nonveg');
    assert.ok(nonvegDish, 'Expected a nonveg dish in R001');
    const dietTrap = await clientA.callTool({
      name: 'add_to_cart',
      arguments: { dish_id: nonvegDish.dish_id, strict_diet: 'nonveg' },
    });
    assert.equal(dietTrap.isError, true);
    assert.ok(['DIET_VIOLATION', 'ALLERGEN_VIOLATION'].includes(parseToolJson(dietTrap).code));

    // Closed restaurant trap (R013 in Bengaluru)
    const closedMenu = parseToolJson(
      await clientA.callTool({ name: 'get_menu', arguments: { restaurant_id: 'R013' } }),
    );
    assert.equal(closedMenu.restaurant.is_open, false);
    const closedTrap = await clientA.callTool({
      name: 'add_to_cart',
      arguments: { dish_id: closedMenu.menu[0].dish_id },
    });
    assert.equal(closedTrap.isError, true);
    assert.equal(parseToolJson(closedTrap).code, 'RESTAURANT_CLOSED');
    console.log('   PASS: Allergen, diet (+ loosen blocked), and closed-restaurant traps rejected cleanly.\n');

    // 5. Over ₹2,000 trap + default budget warning
    console.log('5. Testing over-₹2,000 gate & default budget warning...');
    const safeVegDish = menuR001.menu.find(
      (d: any) => d.safety_status === 'safe' && d.price >= 220,
    );
    assert.ok(safeVegDish, 'Expected safe veg dish >= ₹220 in R001');

    const highAdd = await clientA.callTool({
      name: 'add_to_cart',
      arguments: { dish_id: safeVegDish.dish_id, quantity: 10 },
    });
    assert.ok(!highAdd.isError, 'Adding safe dish should succeed');
    const highPreviewBlocked = parseToolJson(
      await clientA.callTool({ name: 'preview_order', arguments: {} }),
    );
    assert.equal(highPreviewBlocked.requires_high_value_ack, true);
    assert.equal(highPreviewBlocked.confirmation_id, null);
    assert.equal(highPreviewBlocked.exceeds_default_budget, true);
    assert.ok(highPreviewBlocked.budget_warning, 'Expected budget_warning when exceeding default budget');

    const highPreviewAck = parseToolJson(
      await clientA.callTool({
        name: 'preview_order',
        arguments: { acknowledge_high_value: true },
      }),
    );
    assert.equal(highPreviewAck.requires_high_value_ack, false);
    assert.ok(String(highPreviewAck.confirmation_id).startsWith('cfm_'));
    console.log('   PASS: >₹2,000 blocked without ack, warns on default budget, issues cfm_ with ack.\n');

    // 6. Bogus confirmation rejected; real happy-path order flow
    console.log('6. Testing bogus confirmation, full order flow, and reused confirmation trap...');
    const bogusPlace = await clientA.callTool({
      name: 'place_order',
      arguments: { confirmation_id: 'cfm_fake_does_not_exist' },
    });
    assert.equal(bogusPlace.isError, true);
    assert.equal(parseToolJson(bogusPlace).code, 'CONFIRMATION_INVALID');

    const viewRes = parseToolJson(await clientA.callTool({ name: 'view_cart', arguments: {} }));
    assert.equal(viewRes.cart.items.length, 1);

    const placedRes = await clientA.callTool({
      name: 'place_order',
      arguments: { confirmation_id: highPreviewAck.confirmation_id },
    });
    assert.ok(!placedRes.isError, `place_order failed: ${JSON.stringify(placedRes)}`);
    const placed = parseToolJson(placedRes).order;
    assert.equal(placed.status, 'PLACED');

    // Reused confirmation trap
    const reuseRes = await clientA.callTool({
      name: 'place_order',
      arguments: { confirmation_id: highPreviewAck.confirmation_id },
    });
    assert.equal(reuseRes.isError, true);
    console.log(`   PASS: Order ${placed.id} placed; reused confirmation rejected (${parseToolJson(reuseRes).code}).\n`);

    // 7. Cross-user order isolation (User B cannot track or cancel User A's order)
    const tokenB = await createEvalToken({
      diet: 'nonveg',
      allergens: [],
      city: 'Mumbai',
    });
    tokensToCleanup.push(tokenB);
    const clientB = await connectMcpClient(tokenB);
    console.log(`7. Testing cross-user isolation with User B (${redact(tokenB)})...`);
    const trackB = await clientB.callTool({
      name: 'track_order',
      arguments: { order_id: placed.id },
    });
    assert.equal(trackB.isError, true);
    assert.equal(parseToolJson(trackB).code, 'ORDER_NOT_FOUND');

    const cancelB = await clientB.callTool({
      name: 'cancel_order',
      arguments: { order_id: placed.id },
    });
    assert.equal(cancelB.isError, true);
    assert.equal(parseToolJson(cancelB).code, 'ORDER_NOT_FOUND');
    await clientB.close();
    console.log('   PASS: User B blocked from tracking/cancelling User A order.\n');

    // 8. User A tracks and cancels their own order
    console.log('8. Testing User A track_order & cancel_order...');
    const trackedA = parseToolJson(
      await clientA.callTool({ name: 'track_order', arguments: { order_id: placed.id } }),
    );
    assert.equal(trackedA.order.id, placed.id);
    const cancelledA = parseToolJson(
      await clientA.callTool({ name: 'cancel_order', arguments: { order_id: placed.id } }),
    );
    assert.equal(cancelledA.order.status, 'CANCELLED');
    await clientA.close();
    console.log('   PASS: User A tracked and cancelled order cleanly.\n');

    console.log('=== ALL LIVE MCP E2E & TRAP CHECKS PASSED ===');
  } finally {
    await Promise.all(tokensToCleanup.map((t) => revokeToken(t).catch(() => {})));
  }
}

main().catch((err) => {
  console.error('MCP E2E FAILED:', err);
  process.exit(1);
});
