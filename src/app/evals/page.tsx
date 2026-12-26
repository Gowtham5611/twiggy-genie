'use client';

import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { Navbar } from '@/components/Navbar';

const EvalsJudgeScene = dynamic(
  () => import('@/components/scenes/EvalsJudgeScene').then((m) => m.EvalsJudgeScene),
  { ssr: false },
);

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
  cart_eta_minutes?: number | null;
  reply_excerpt: string;
  error?: string;
}

interface MultiTurnRow {
  id: string;
  name: string;
  passed: boolean;
  violations: string[];
  detail: string;
  model_used: string;
  latency_ms: number;
}

interface EvalReport {
  scorer_version?: string;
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
  multi_turn_results?: MultiTurnRow[];
  results: EvalIntentRow[];
}

interface MtRetestReport {
  report_id: string;
  run_date: string;
  note: string;
  passed_count: number;
  total_count: number;
  results: Array<{
    id: string;
    name: string;
    passed: boolean;
    violations: string[];
    model_used: string;
    fallback_used?: boolean;
    tool_calls?: number;
    latency_ms: number;
    detail: string;
  }>;
}

export default function EvalsPage() {
  const [latest, setLatest] = useState<EvalReport | null>(null);
  const [v2, setV2] = useState<EvalReport | null>(null);
  const [baseline, setBaseline] = useState<EvalReport | null>(null);
  const [mtRetest, setMtRetest] = useState<MtRetestReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'latest' | 'v2' | 'baseline'>('latest');

  function loadEvals() {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12_000);
    fetch('/api/evals', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load eval reports.');
        const json = await res.json();
        setLatest(json.latest ?? null);
        setV2(json.v2 ?? null);
        setBaseline(json.baseline ?? null);
        setMtRetest(json.mtRetest ?? null);
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === 'AbortError') {
          setError('Eval reports took too long to load. Please retry.');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load evals.');
        }
      })
      .finally(() => {
        window.clearTimeout(timer);
        setLoading(false);
      });
  }

  useEffect(() => {
    loadEvals();
  }, []);

  const active =
    tab === 'baseline' && baseline ? baseline : tab === 'v2' && v2 ? v2 : latest;

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <EvalsJudgeScene
        passedCount={active?.task_success_count ?? 0}
        totalCount={active?.intents_run ?? 0}
      />
      <Navbar />
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] px-5 py-4 shadow-sm">
          <div>
            <p className="font-ticket text-xs uppercase tracking-widest text-[var(--leaf)]">
              Real End-to-End Benchmarks (Unedited, All Earlier Runs Kept)
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold">Eval Dashboard</h1>
          </div>
          <div className="flex flex-wrap gap-1 rounded-md border border-[var(--border)] bg-[var(--paper-elevated)]/90 p-1 font-ticket text-xs">
            <button
              type="button"
              onClick={() => setTab('latest')}
              className={`rounded px-3 py-1 ${
                tab === 'latest' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-muted)]'
              }`}
            >
              Latest (v3 Strict)
            </button>
            {v2 && (
              <button
                type="button"
                onClick={() => setTab('v2')}
                className={`rounded px-3 py-1 ${
                  tab === 'v2' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                v2 Phase 5
              </button>
            )}
            {baseline && (
              <button
                type="button"
                onClick={() => setTab('baseline')}
                className={`rounded px-3 py-1 ${
                  tab === 'baseline' ? 'bg-[var(--ink)] text-[var(--paper)]' : 'text-[var(--ink-muted)]'
                }`}
              >
                v1 Baseline
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="kp-panel mt-6 h-48 animate-pulse rounded-xl border border-[var(--border)]" />
        ) : error || !active ? (
          <div className="kp-panel-strong mt-6 rounded-xl border border-dashed border-[var(--border)] p-8 text-center text-sm text-[var(--ink-muted)]">
            <p>{error ?? 'No eval report found yet. Run npm run evals to generate one.'}</p>
            {error && (
              <button
                type="button"
                onClick={() => loadEvals()}
                className="mt-4 rounded-md bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-[var(--paper)]"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <>
            <p className="mt-3 inline-block rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1.5 font-ticket text-xs text-[var(--ink-muted)] shadow-sm">
              Scorer: {active.scorer_version ?? 'v1/v2'} · Run date:{' '}
              {new Date(active.run_date).toLocaleString()} · Models:{' '}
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
                {
                  label: 'Tokens (Cost)',
                  value: `${active.tokens.total.toLocaleString()} ($${active.estimated_cost_usd})`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="ticket-stamp rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 font-ticket shadow-sm"
                >
                  <p className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                    {stat.label}
                  </p>
                  <p className="mt-1 text-lg font-bold">{stat.value}</p>
                </div>
              ))}
            </section>

            {mtRetest && mtRetest.results.length > 0 && (
              <section className="mt-6 rounded-xl border border-[var(--leaf)]/40 bg-[var(--paper-elevated)] p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-bold">
                      New Dated Multi-Turn Retest ({mtRetest.report_id})
                    </h2>
                    <p className="text-xs text-[var(--ink-muted)]">
                      {new Date(mtRetest.run_date).toLocaleString()} · {mtRetest.note}
                    </p>
                  </div>
                  <span className="rounded bg-[var(--leaf)]/15 px-2.5 py-1 font-ticket text-xs font-bold text-[var(--leaf)]">
                    {mtRetest.passed_count}/{mtRetest.total_count} PASS
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {mtRetest.results.map((mt) => (
                    <div
                      key={mt.id}
                      className="rounded-lg border border-[var(--border)] bg-[var(--paper)] p-3 font-ticket text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{mt.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-bold ${
                            mt.passed
                              ? 'bg-[var(--leaf)]/15 text-[var(--leaf)]'
                              : 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                          }`}
                        >
                          {mt.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--ink-muted)]">
                        {mt.detail} · {mt.model_used}
                        {mt.fallback_used ? ' (fallback)' : ''} · {mt.latency_ms}ms
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {active.multi_turn_results && active.multi_turn_results.length > 0 && (
              <section className="mt-6">
                <h2 className="font-display text-lg font-bold">Multi-Turn State Checks</h2>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {active.multi_turn_results.map((mt) => (
                    <div
                      key={mt.id}
                      className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-4 font-ticket text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{mt.name}</span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-bold ${
                            mt.passed
                              ? 'bg-[var(--leaf)]/15 text-[var(--leaf)]'
                              : 'bg-[var(--chilli)]/15 text-[var(--chilli)]'
                          }`}
                        >
                          {mt.passed ? 'PASS' : 'FAIL'}
                        </span>
                      </div>
                      <p className="mt-1 text-[var(--ink-muted)]">
                        {mt.detail} · {mt.model_used} · {mt.latency_ms}ms
                      </p>
                      {mt.violations.length > 0 && (
                        <p className="mt-1 text-[var(--chilli)]">{mt.violations.join(', ')}</p>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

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
                    <th className="px-3 py-2">Cart</th>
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
                      <td className="px-3 py-2">
                        {row.cart_total !== null ? `₹${row.cart_total}` : '—'}
                        {row.cart_eta_minutes ? ` (${row.cart_eta_minutes}m)` : ''}
                      </td>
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
