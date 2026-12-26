'use client';

import { useState } from 'react';
import { Navbar } from '@/components/Navbar';

const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Pune', 'Chennai'] as const;
const DIETS = ['veg', 'jain', 'eggetarian', 'nonveg'] as const;
const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'soy', 'egg', 'shellfish'] as const;

export default function ConnectPage() {
  const [city, setCity] = useState('Bengaluru');
  const [diet, setDiet] = useState('veg');
  const [allergens, setAllergens] = useState<string[]>(['peanut']);
  const [budget, setBudget] = useState('500');
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const origin =
    typeof window !== 'undefined'
      ? window.location.origin
      : 'https://twiggy-genie-theta-swart.vercel.app';
  const mcpUrl = `${origin}/mcp`;
  const displayToken = token ?? 'twg_<your-token>';

  const cursorConfig = JSON.stringify(
    {
      mcpServers: {
        'twiggy-genie': {
          url: mcpUrl,
          headers: { Authorization: `Bearer ${displayToken}` },
        },
      },
    },
    null,
    2,
  );

  const claudeConfig = JSON.stringify(
    {
      mcpServers: {
        'twiggy-genie': {
          command: 'npx',
          args: [
            '-y',
            'mcp-remote',
            mcpUrl,
            '--header',
            'Authorization:${TWIGGY_AUTH_HEADER}',
          ],
          env: { TWIGGY_AUTH_HEADER: `Bearer ${displayToken}` },
        },
      },
    },
    null,
    2,
  );

  async function generateToken() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/eval/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          diet,
          allergens,
          city,
          budget: budget ? Number.parseInt(budget, 10) : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.token) throw new Error(json.message ?? 'Could not issue token.');
      setToken(json.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create token.');
    } finally {
      setLoading(false);
    }
  }

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {}
  }

  function toggleAllergen(a: string) {
    setAllergens((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  }

  return (
    <div className="min-h-screen bg-[var(--paper)]">
      <Navbar />
      <main className="ui-shell space-y-8 py-10 sm:py-14">
        <header className="max-w-2xl">
          <p className="font-ticket text-xs uppercase tracking-widest text-[var(--chilli)]">
            Remote MCP · Streamable HTTP
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Connect any AI client
          </h1>
          <p className="mt-2 text-base text-[var(--ink-muted)]">
            Endpoint:{' '}
            <code className="rounded bg-[var(--paper-elevated)] px-1.5 py-0.5 text-sm">
              {mcpUrl}
            </code>
            . Authenticate per user with a bearer token and call all 8 typed ordering tools.
          </p>
        </header>

        {/* Clean animated request-to-reply diagram labelled "Example" */}
        <section className="ui-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Request to reply flow</h2>
            <span className="rounded-full bg-[var(--turmeric)]/15 px-3 py-0.5 font-ticket text-xs font-semibold uppercase text-[var(--turmeric)]">
              Example
            </span>
          </div>

          <div className="mt-5 grid items-center gap-4 md:grid-cols-[1fr_auto_1fr_auto_1fr]">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-4">
              <p className="font-ticket text-[11px] uppercase text-[var(--ink-muted)]">Client</p>
              <p className="mt-1 font-semibold">Cursor / Claude / Inspector</p>
              <p className="mt-1 font-ticket text-xs text-[var(--ink-muted)]">
                Bearer token in header
              </p>
            </div>
            <div className="hidden items-center justify-center md:flex">
              <span className="conn-flow-dot font-ticket text-lg font-bold text-[var(--chilli)]">
                →
              </span>
            </div>
            <div className="rounded-xl border border-[var(--leaf)]/40 bg-[var(--leaf)]/10 p-4">
              <p className="font-ticket text-[11px] uppercase text-[var(--leaf)]">Remote /mcp</p>
              <p className="mt-1 font-semibold">Safety &amp; Order Services</p>
              <p className="mt-1 font-ticket text-xs text-[var(--ink-muted)]">
                Diet · Allergens · Budget · Confirm ID
              </p>
            </div>
            <div className="hidden items-center justify-center md:flex">
              <span
                className="conn-flow-dot font-ticket text-lg font-bold text-[var(--leaf)]"
                style={{ animationDelay: '0.6s' }}
              >
                →
              </span>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--paper)] p-4">
              <p className="font-ticket text-[11px] uppercase text-[var(--ink-muted)]">Reply</p>
              <p className="mt-1 font-semibold">Structured JSON result</p>
              <p className="mt-1 font-ticket text-xs text-[var(--ink-muted)]">
                Safe dishes or safe alternatives
              </p>
            </div>
          </div>
        </section>

        {/* Three numbered steps */}
        <section className="ui-card p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-ticket text-xs font-bold text-[var(--paper)]">
              1
            </span>
            <h2 className="font-display text-xl font-bold">Mint a 24-hour test token</h2>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            <select
              aria-label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2.5 text-sm"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <select
              aria-label="Diet"
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2.5 text-sm capitalize"
            >
              {DIETS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={50}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Budget ₹"
              aria-label="Default budget"
              className="rounded-lg border border-[var(--border)] bg-[var(--paper)] px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {ALLERGENS.map((a) => {
              const active = allergens.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAllergen(a)}
                  className={`rounded-full border px-3 py-1 font-ticket text-xs transition ${
                    active
                      ? 'border-[var(--chilli)] bg-[var(--chilli)] text-white'
                      : 'border-[var(--border)] bg-[var(--paper)] text-[var(--ink-muted)] hover:border-[var(--ink)]'
                  }`}
                >
                  {active ? '✕ ' : '+ '}
                  {a}
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={loading}
              onClick={() => void generateToken()}
              className="ui-btn-primary disabled:opacity-50"
            >
              {loading ? 'Generating…' : 'Generate test token'}
            </button>
            {token && (
              <button
                type="button"
                onClick={() => void copyText('token', token)}
                className="ui-btn-secondary"
              >
                {copiedKey === 'token' ? 'Copied token' : 'Copy bearer token'}
              </button>
            )}
          </div>

          {error && <p className="mt-3 text-sm text-[var(--chilli)]">{error}</p>}
          {token && (
            <p className="mt-3 rounded-lg border border-[var(--leaf)]/40 bg-[var(--leaf)]/10 px-3.5 py-2 font-ticket text-xs text-[var(--leaf)]">
              Fresh token issued (hashed server-side, expires in 24h): {token.slice(0, 12)}…[redacted]
            </p>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="ui-card p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-ticket text-xs font-bold text-[var(--paper)]">
                  2
                </span>
                <h2 className="font-display text-lg font-bold">Cursor config</h2>
              </div>
              <button
                type="button"
                onClick={() => void copyText('cursor', cursorConfig)}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 font-ticket text-xs font-semibold hover:border-[var(--ink)]"
              >
                {copiedKey === 'cursor' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-[var(--paper)] p-4 font-ticket text-xs leading-relaxed text-[var(--ink)]">
              {cursorConfig}
            </pre>
          </div>

          <div className="ui-card p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] font-ticket text-xs font-bold text-[var(--paper)]">
                  3
                </span>
                <h2 className="font-display text-lg font-bold">Claude Desktop config</h2>
              </div>
              <button
                type="button"
                onClick={() => void copyText('claude', claudeConfig)}
                className="rounded-lg border border-[var(--border)] px-3 py-1.5 font-ticket text-xs font-semibold hover:border-[var(--ink)]"
              >
                {copiedKey === 'claude' ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-xl bg-[var(--paper)] p-4 font-ticket text-xs leading-relaxed text-[var(--ink)]">
              {claudeConfig}
            </pre>
          </div>
        </section>
      </main>
    </div>
  );
}
