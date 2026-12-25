const BASE_URL = process.env.BASE_URL ?? 'https://twiggy-genie-theta-swart.vercel.app';
const PROMPT = 'hi give panner pizza';

async function getToken(): Promise<string> {
  const res = await fetch(`${BASE_URL}/api/eval/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ diet: 'veg', allergens: [], city: 'Bengaluru', budget: 500 }),
  });
  if (!res.ok) throw new Error(`eval/token failed: ${res.status}`);
  const j = (await res.json()) as { token: string };
  return j.token;
}

async function runOnce(run: number, token: string) {
  const t0 = Date.now();
  let modelUsed: string | null = null;
  let searchCalls = 0;
  let reply = '';
  let error: string | null = null;
  let sawDone = false;

  try {
    const res = await fetch(`${BASE_URL}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(45_000),
      body: JSON.stringify({
        message: PROMPT,
        conversation_id: null,
        source: 'text',
        client_request_id: `pizza5x_${Date.now()}_${run}`,
      }),
    });
    if (!res.ok || !res.body) {
      error = `HTTP ${res.status}`;
    } else {
      const raw = await res.text();
      for (const line of raw.split('\n')) {
        if (!line.trim()) continue;
        const ev = JSON.parse(line) as Record<string, any>;
        if (ev.type === 'tool_end' && ev.entry?.tool === 'search_restaurants') {
          searchCalls += 1;
        } else if (ev.type === 'error') {
          error = `${ev.code}: ${ev.message}`;
        } else if (ev.type === 'done' && ev.result) {
          sawDone = true;
          modelUsed = ev.result.model_used ?? null;
          reply = String(ev.result.reply ?? '');
        }
      }
      if (!sawDone && !error) error = 'STREAM_DROPPED';
    }
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  const elapsedMs = Date.now() - t0;
  return {
    run,
    elapsed_ms: elapsedMs,
    within_40s: elapsedMs <= 40_000,
    model_used: modelUsed,
    search_calls: searchCalls,
    mentions_no_pizza: /don'?t have pizza|do not have pizza|no pizza|pizza.*(?:not available|unavailable)/i.test(reply),
    mentions_paneer: /paneer/i.test(reply),
    error,
    reply_preview: reply.slice(0, 180),
  };
}

async function main() {
  const token = await getToken();
  const results = [];
  for (let i = 1; i <= 5; i++) {
    const r = await runOnce(i, token);
    results.push(r);
    console.log(`Run ${i}/5: ${r.elapsed_ms}ms | <=40s=${r.within_40s} | model=${r.model_used} | searches=${r.search_calls} | no_pizza=${r.mentions_no_pizza} | paneer=${r.mentions_paneer} | err=${r.error}`);
    if (i < 5) await new Promise((res) => setTimeout(res, 1500));
  }
  console.log('\n=== SUMMARY ===');
  console.log(JSON.stringify({ base_url: BASE_URL, prompt: PROMPT, results }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

export {};
