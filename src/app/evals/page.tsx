'use client';

import { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';

interface EvalIntentRow {
  id: number;
  city: string;
  text: string;
  passed: boolean;
  violations: string[];
  tool_calls: number;
  latency_ms: number;
  model_used: string;
  fallback_used: boolean;
  cart_total: number | null;
  reply_excerpt: string;
  error?: string;
}

interface EvalReport {
  run_date: string;
  intents_run: number;
  task_success_count: number;
  task_success_rate: number;
  constraint_violations_total: number;
  avg_tool_calls: number;
  latency_ms: { avg: number; p50: number; p95: number };
  tokens: { input: number; output: number; total: number };
  estimated_cost_usd: number;
  models_used: Record<string, number>;
  fallback_count: number;
  results: EvalIntentRow[];
}

export default function EvalsPage() {
  const [latest, setLatest] = useState<EvalReport | null>(null);
  const [baseline, setBaseline] = useState<EvalReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showBaseline, setShowBaseline] = useState(false);

  useEffect(() => {
    fetch('/api/evals')
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load eval reports.');
        const json = await res.json();
        setLatest(json.latest ?? null);
        setBaseline(json.baseline ?? null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load evals.'))
      .finally(() => setLoading(false));
  }, []);

  const active = showBaseline && baseline ? baseline : latest;

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
              Real End-to-End Benchmarks (Unedited)
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold">Eval Dashboard</h1>
          </div>
          {baseline && latest && (
            <div className="flex gap-1 rounded-md border border-[var(--border)] bg-[var(--paper-elevated)] p-1 font-ticket text-xs">
              <button
                type="button"
                onClick={() => setShowBaseline(false)}
                className={`rounded px-3 py-1 ${
                  !showBaseline ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                Latest Run
              </button>
              <button
                type="button"
                onClick={() => setShowBaseline(true)}
                className={`rounded px-3 py-1 ${
                  showBaseline ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                v1 Baseline
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="mt-6 h-48 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]" />
        ) : error || !active ? (
          <div className="mt-6 rounded-lg border border-dashed border-[var(--border)] bg-[var(--paper-elevated)] p-8 text-center text-sm text-[var(--ink-muted)]">
            {error ?? 'No eval report found yet. Run npm run evals to generate one.'}
          </div>
        ) : (
          <>
            <p className="mt-2 font-ticket text-xs text-[var(--ink-muted)]">
              Run date: {new Date(active.run_date).toLocaleString()} · Models:{' '}
              {Object.entries(active.models_used)
                .map(([m, n]) => `${m} (${n})`)
                .join(', ')}
            </p>

            <section className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {[
                {
                  label: 'Task Success',
                  value: `${active.task_success_count}/${active.intents_run} (${active.task_success_rate}%)`,
                },
                { label: 'Constraint Violations', value: String(active.constraint_violations_total) },
                { label: 'Avg Tool Calls', value: String(active.avg_tool_calls) },
                {
                  label: 'Latency p50 / p95',
                  value: `${active.latency_ms.p50} / ${active.latency_ms.p95} ms`,
                },
                { label: 'Tokens (Cost)', value: `${active.tokens.total.toLocaleString()} ($${active.estimated_cost_usd})` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="ticket-stamp rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 font-ticket"
                >
                  <p className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-lg font-bold">{stat.value}</p>
                </div>
              ))}
            </section>

            <div className="mt-6 overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)]">
              <table className="w-full text-left font-ticket text-xs">
                <thead className="border-b border-[var(--border)] bg-[var(--paper)] uppercase text-[var(--ink-muted)]">
                  <tr>
                    <th className="px-3 py-2">#</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">City</th>
                    <th className="px-3 py-2">Intent</th>
                    <th className="px-3 py-2">Model</th>
                    <th className="px-3 py-2">Tools</th>
                    <th className="px-3 py-2">Latency</th>
                    <th className="px-3 py-2">Violations / Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border)]">
                  {active.results.map((row) => (
                    <tr key={row.id} className={row.passed ? '' : 'bg-[var(--chilli)]/5'}>
                      <td className="px-3 py-2">{row.id}</td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded px-1.5 py-0.5 font-bold ${
                            row.passed
                              ? 'bg-[var(--leaf)]/15 text-[var(--leaf)]'
                              : 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                          }`}
                        >
                          {row.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </td>
                      <td className="px-3 py-2">{row.city}</td>
                      <td className="max-w-xs px-3 py-2">{row.text}</td>
                      <td className="px-3 py-2">
                        {row.model_used}
                        {row.fallback_used ? ' (fb)' : ''}
                      </td>
                      <td className="px-3 py-2">{row.tool_calls}</td>
                      <td className="px-3 py-2">{row.latency_ms}ms</td>
                      <td className="max-w-xs px-3 py-2 text-[var(--chilli)]">
                        {row.violations.length > 0 ? row.violations.join(', ') : row.error ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
