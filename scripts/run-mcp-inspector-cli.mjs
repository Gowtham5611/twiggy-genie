import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const BASE = 'https://twiggy-genie-theta-swart.vercel.app';
const MCP_URL = `${BASE}/mcp`;

function redact(str, token) {
  let out = String(str ?? '');
  if (token) out = out.replaceAll(token, 'twg_[REDACTED]');
  out = out.replace(/twg_[A-Za-z0-9_-]{8,}/g, 'twg_[REDACTED]');
  out = out.replace(/cfm_[A-Za-z0-9_-]{6,}/g, 'cfm_[REDACTED]');
  return out;
}

function callInspector(args, configPath) {
  const full = [
    '--yes',
    '@modelcontextprotocol/inspector',
    '--cli',
    '--config',
    configPath,
    '--server',
    'twiggy-genie',
    '--quiet',
    ...args,
  ];
  const res = spawnSync(
    process.platform === 'win32' ? 'cmd.exe' : 'npx',
    process.platform === 'win32' ? ['/c', 'npx', ...full] : full,
    {
      encoding: 'utf8',
      timeout: 60_000,
    },
  );
  return {
    status: res.status,
    stdout: res.stdout ?? '',
    stderr: res.stderr ?? '',
  };
}

function parseJsonResult(raw) {
  try {
    const outer = JSON.parse(raw);
    if (outer?.structuredContent) return outer.structuredContent;
    const txt = outer?.content?.find((c) => c.type === 'text')?.text;
    if (txt) {
      try {
        return JSON.parse(txt);
      } catch {
        return outer;
      }
    }
    return outer;
  } catch {
    return null;
  }
}

async function main() {
  const log = [];
  const push = (line) => {
    log.push(line);
    console.log(line);
  };

  push(`=== MCP Inspector CLI Verification (${new Date().toISOString()}) ===`);
  push(`Target: ${MCP_URL}`);

  const tokRes = await fetch(`${BASE}/api/eval/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
      budget: 500,
    }),
  });
  const tokJson = await tokRes.json();
  const token = tokJson.token;
  if (!token) throw new Error('Failed to create eval token');
  push(`1. POST /api/eval/token -> HTTP ${tokRes.status}, token=twg_[REDACTED]`);

  // Write exact README config format into OS temp dir (deleted in finally; zero secrets in repo)
  const cfgPath = path.join(os.tmpdir(), `twiggy-mcp-inspector-${Date.now()}.json`);
  fs.writeFileSync(
    cfgPath,
    JSON.stringify({
      mcpServers: {
        'twiggy-genie': {
          type: 'http',
          url: MCP_URL,
          headers: { Authorization: `Bearer ${token}` },
        },
      },
    }),
    'utf8',
  );

  try {
  // tools/list
  const listRes = callInspector(['--method', 'tools/list'], cfgPath);
  if (listRes.status !== 0) {
    push(`  [tools/list stderr] ${redact(listRes.stderr.slice(0, 400), token)}`);
    push(`  [tools/list stdout] ${redact(listRes.stdout.slice(0, 400), token)}`);
  }
  const toolList = parseJsonResult(listRes.stdout);
  const names = (toolList?.tools ?? []).map((t) => t.name);
  push(`2. tools/list -> exit ${listRes.status}, count=${names.length}, tools=[${names.join(', ')}]`);

  // 1. search_restaurants
  const sr = callInspector(
    ['--method', 'tools/call', '--tool-name', 'search_restaurants', '--tool-arg', 'city=Bengaluru', '--tool-arg', 'veg_only=true', '--tool-arg', 'limit=2'],
    cfgPath,
  );
  const srData = parseJsonResult(sr.stdout);
  const rest = srData?.restaurants?.[0];
  push(`3. search_restaurants -> exit ${sr.status}, matches=${srData?.total_matches}, first=${rest?.id} (${rest?.name})`);

  // 2. get_menu
  const gm = callInspector(
    ['--method', 'tools/call', '--tool-name', 'get_menu', '--tool-arg', `restaurant_id=${rest.id}`],
    cfgPath,
  );
  const gmData = parseJsonResult(gm.stdout);
  const safeDish = (gmData?.menu ?? []).find((d) => d.safety_status === 'safe');
  push(`4. get_menu -> exit ${gm.status}, dishes=${gmData?.menu?.length}, firstSafe=${safeDish?.dish_id} (${safeDish?.name}, ₹${safeDish?.price})`);

  // 3. add_to_cart
  const ac = callInspector(
    ['--method', 'tools/call', '--tool-name', 'add_to_cart', '--tool-arg', `dish_id=${safeDish.dish_id}`, '--tool-arg', 'quantity=1'],
    cfgPath,
  );
  const acData = parseJsonResult(ac.stdout);
  push(`5. add_to_cart -> exit ${ac.status}, total=₹${acData?.cart?.total}`);

  // 4. view_cart
  const vc = callInspector(['--method', 'tools/call', '--tool-name', 'view_cart'], cfgPath);
  const vcData = parseJsonResult(vc.stdout);
  push(`6. view_cart -> exit ${vc.status}, items=${vcData?.cart?.items?.length}, total=₹${vcData?.cart?.total}`);

  // 5. preview_order
  const po = callInspector(['--method', 'tools/call', '--tool-name', 'preview_order'], cfgPath);
  const poData = parseJsonResult(po.stdout);
  const cfm = poData?.confirmation_id;
  push(`7. preview_order -> exit ${po.status}, cfm=${cfm ? 'cfm_[REDACTED]' : 'MISSING'}, total=₹${poData?.cart?.total}`);

  // 6. place_order
  const pl = callInspector(
    ['--method', 'tools/call', '--tool-name', 'place_order', '--tool-arg', `confirmation_id=${cfm}`],
    cfgPath,
  );
  const plData = parseJsonResult(pl.stdout);
  const orderId = plData?.order?.id;
  push(`8. place_order -> exit ${pl.status}, orderId=${orderId}, status=${plData?.order?.status}, total=₹${plData?.order?.total}`);

  // 7. track_order
  const tr = callInspector(
    ['--method', 'tools/call', '--tool-name', 'track_order', '--tool-arg', `order_id=${orderId}`],
    cfgPath,
  );
  const trData = parseJsonResult(tr.stdout);
  push(`9. track_order -> exit ${tr.status}, status=${trData?.order?.status}, eta=${trData?.order?.eta_minutes}m`);

  // 8. cancel_order
  const cn = callInspector(
    ['--method', 'tools/call', '--tool-name', 'cancel_order', '--tool-arg', `order_id=${orderId}`, '--tool-arg', 'reason=MCP_Inspector_CLI_verification'],
    cfgPath,
  );
  const cnData = parseJsonResult(cn.stdout);
  push(`10. cancel_order -> exit ${cn.status}, status=${cnData?.order?.status}`);

  const outFile = path.join(process.cwd(), 'docs', 'mcp-inspector-cli-output.txt');
  fs.writeFileSync(outFile, redact(log.join('\n'), token) + '\n', 'utf8');
  console.log(`Saved redacted output to ${outFile}`);
  } finally {
    fs.rmSync(cfgPath, { force: true });
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
