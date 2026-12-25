const BASE_URL = process.env.BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app';
const PROMPT = 'Something spicy under 300 in 30 minutes, no peanuts';

interface RunSummary {
  run: number;
  model_used: string | null;
  fallback_used: boolean | null;
  latency_ms: number;
  search_calls: number;
  injected_min_spice: number[];
  injected_max_price: Array<number | undefined>;
  injected_max_eta: Array<number | undefined>;
  injected_extra_allergens: string[][];
  requested_min_spice: Array<number | null | undefined>;
  applied_min_spice: Array<number | null | undefined>;
  spice_relaxed: boolean[];
  total_matches: Array<number | undefined>;
  dishes_returned: string[];
  error: string | null;
}

async function getFreshToken(): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/eval/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
      budget: 500,
    }),
  });
  if (!res.ok) throw new Error(`eval/token failed: ${res.status}`);
  const json = (await res.json()) as { token: string };
  return json.token;
}

async function runOnce(run: number, token: string): Promise<RunSummary> {
  const t0 = Date.now();
  const summary: RunSummary = {
    run,
    model_used: null,
    fallback_used: null,
    latency_ms: 0,
    search_calls: 0,
    injected_min_spice: [],
    injected_max_price: [],
    injected_max_eta: [],
    injected_extra_allergens: [],
    requested_min_spice: [],
    applied_min_spice: [],
    spice_relaxed: [],
    total_matches: [],
    dishes_returned: [],
    error: null,
  };

  try {
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        message: PROMPT,
        conversation_id: null,
        source: 'text',
        client_request_id: `spicy5x_${Date.now()}_${run}`,
      }),
    });

    if (!res.ok || !res.body) {
      summary.error = `HTTP ${res.status}: ${(await res.text()).slice(0, 180)}`;
      summary.latency_ms = Date.now() - t0;
      return summary;
    }

    const raw = await res.text();
    for (const line of raw.split('\n')) {
      if (!line.trim()) continue;
      const ev = JSON.parse(line) as Record<string, any>;
      if (ev.type === 'error') {
        summary.error = `${ev.code}: ${ev.message}`;
      } else if (ev.type === 'tool_end' && ev.entry?.tool === 'search_restaurants') {
        summary.search_calls += 1;
        const inp = (ev.entry.input ?? {}) as Record<string, any>;
        const out = (ev.entry.output ?? {}) as Record<string, any>;
        summary.injected_min_spice.push(inp.min_spice);
        summary.injected_max_price.push(inp.max_price);
        summary.injected_max_eta.push(inp.max_eta_minutes);
        summary.injected_extra_allergens.push(Array.isArray(inp.extra_allergens) ? inp.extra_allergens : []);
        summary.requested_min_spice.push(out.requested_min_spice);
        summary.applied_min_spice.push(out.applied_min_spice);
        summary.spice_relaxed.push(Boolean(out.spice_relaxed));
        summary.total_matches.push(out.total_matches);
        if (Array.isArray(out.restaurants)) {
          for (const r of out.restaurants.slice(0, 3)) {
            for (const d of (r.top_dishes ?? []).slice(0, 2)) {
              const label = `${d.name} [spice ${d.spice_level}, ₹${d.price}, ${d.eta_minutes}m]`;
              if (!summary.dishes_returned.includes(label)) summary.dishes_returned.push(label);
            }
          }
        }
      } else if (ev.type === 'done' && ev.result) {
        summary.model_used = ev.result.model_used ?? null;
        summary.fallback_used = Boolean(ev.result.fallback_used);
      }
    }
  } catch (err) {
    summary.error = err instanceof Error ? err.message : String(err);
  }
  summary.latency_ms = Date.now() - t0;
  return summary;
}

async function main() {
  const token = await getFreshToken();
  const results: RunSummary[] = [];
  for (let i = 1; i <= 5; i++) {
    const r = await runOnce(i, token);
    results.push(r);
    console.log(`Run ${i}/5 done in ${r.latency_ms}ms — matches=${JSON.stringify(r.total_matches)} min_spice=${JSON.stringify(r.injected_min_spice)} err=${r.error}`);
    // Small gap so we don't hit burst RPM limits
    if (i < 5) await new Promise((res) => setTimeout(res, 2500));
  }
  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify({ base_url: BASE_URL, prompt: PROMPT, results }, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

export {};
