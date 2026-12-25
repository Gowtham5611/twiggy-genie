'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';
import { Navbar } from '@/components/Navbar';

const ConnectRobotScene = dynamic(
  () => import('@/components/scenes/ConnectRobotScene').then((m) => m.ConnectRobotScene),
  { ssr: false },
);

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
    <div className="relative min-h-screen overflow-x-hidden">
      <ConnectRobotScene connected={Boolean(token)} />
      <Navbar />
      <main className="relative z-10 mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="kp-panel rounded-2xl border border-[var(--border)] px-5 py-4 shadow-sm">
          <p className="font-ticket text-xs uppercase tracking-widest text-[var(--chilli)]">
            Remote MCP · Streamable HTTP
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold">Connect Any AI Client</h1>
          <p className="mt-2 text-sm text-[var(--ink-muted)]">
            Endpoint: <code className="rounded bg-[var(--paper-elevated)] px-1.5 py-0.5">{mcpUrl}</code>.
            Generate a fresh isolated test token below and paste the config into MCP Inspector, Cursor, or Claude Desktop.
          </p>
        </div>

        {/* Token generator */}
        <section className="kp-panel-strong ticket-stamp mt-6 rounded-xl border border-[var(--border)] p-5 shadow-sm">
          <h2 className="font-display text-lg font-bold">1. Mint a 24-hour Test Token</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <select
              aria-label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Diet"
              value={diet}
              onChange={(e) => setDiet(e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm capitalize"
            >
              {DIETS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <input
              type="number"
              min={50}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Budget ₹"
              className="rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-2 text-sm"
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {ALLERGENS.map((a) => {
              const active = allergens.includes(a);
              return (
                <button
                  key={a}
                  type="button"
                  onClick={() => toggleAllergen(a)}
                  className={`rounded-full px-2.5 py-1 font-ticket text-[11px] ${
                    active
                      ? 'bg-[var(--chilli)] text-white'
                      : 'border border-[var(--border)] text-[var(--ink-muted)]'
                  }`}
                >
                  {active ? '✕ ' : '+ '}
                  {a}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void generateToken()}
            className="mt-4 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)] disabled:opacity-50"
          >
            {loading ? 'Generating…' : 'Generate Test Token'}
          </button>

          {error && <p className="mt-2 text-sm text-[var(--chilli)]">{error}</p>}
          {token && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--leaf)]/40 bg-[var(--leaf)]/10 p-3 font-ticket text-xs">
              <span className="break-all text-[var(--leaf)]">{token}</span>
              <button
                type="button"
                onClick={() => void copyText('token', token)}
                className="shrink-0 rounded bg-[var(--leaf)] px-2.5 py-1 text-white"
              >
                {copiedKey === 'token' ? 'Copied!' : 'Copy token'}
              </button>
            </div>
          )}
        </section>

        {/* Client configs */}
        <section className="mt-6 space-y-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">2. Cursor (<code>.cursor/mcp.json</code>)</h3>
              <button
                type="button"
                onClick={() => void copyText('cursor', cursorConfig)}
                className="rounded border border-[var(--border)] px-2.5 py-1 font-ticket text-xs"
              >
                {copiedKey === 'cursor' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded bg-[var(--paper)] p-3 font-ticket text-xs">
              {cursorConfig}
            </pre>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold">3. Claude Desktop (via <code>mcp-remote</code>)</h3>
              <button
                type="button"
                onClick={() => void copyText('claude', claudeConfig)}
                className="rounded border border-[var(--border)] px-2.5 py-1 font-ticket text-xs"
              >
                {copiedKey === 'claude' ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto rounded bg-[var(--paper)] p-3 font-ticket text-xs">
              {claudeConfig}
            </pre>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 text-sm">
            <h3 className="font-display text-base font-bold">4. MCP Inspector</h3>
            <p className="mt-1 text-[var(--ink-muted)]">
              Run <code>npx @modelcontextprotocol/inspector</code>, choose <strong>Streamable HTTP</strong>,
              URL <code>{mcpUrl}</code>, and header <code>Authorization: Bearer {displayToken}</code>.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
