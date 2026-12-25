'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

/**
 * Evals-only unique scene: a taste-test judge stamping pass/fail plates using
 * real numbers from the active benchmark report.
 */
export function EvalsJudgeScene({
  passedCount,
  totalCount,
}: {
  passedCount: number;
  totalCount: number;
}) {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();
  const failedCount = Math.max(0, totalCount - passedCount);

  return (
    <section
      ref={ref}
      aria-label="Taste-test judge scene"
      data-scene="evals-judge"
      data-paused={paused ? 'true' : 'false'}
      className={`ticket-stamp mt-5 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="flex flex-col items-center justify-between gap-4 p-4 sm:flex-row">
        <svg viewBox="0 0 360 120" className="h-28 w-full max-w-[360px]" fill="none">
          {/* Desk */}
          <rect x="10" y="92" width="340" height="16" rx="5" fill="#c89763" stroke="#4e3b2b" strokeWidth="2" />
          {/* Judge stamp arm */}
          <g transform="translate(152, 8)" className="lk-stamp-press">
            <rect x="16" y="0" width="24" height="34" rx="8" fill="#4e3b2b" stroke="#1b1917" strokeWidth="2" />
            <rect x="4" y="34" width="48" height="18" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />
          </g>
          {/* Pass plate */}
          <g transform="translate(52, 62)">
            <ellipse cx="42" cy="24" rx="38" ry="12" fill="#e2efe7" stroke="#1e5e39" strokeWidth="2.4" />
            <text x="42" y="29" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="800" fill="#1e5e39">
              {passedCount} PASS
            </text>
          </g>
          {/* Fail plate */}
          <g transform="translate(226, 62)">
            <ellipse cx="42" cy="24" rx="38" ry="12" fill="#fae1df" stroke="#b8291e" strokeWidth="2.4" />
            <text x="42" y="29" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="800" fill="#b8291e">
              {failedCount} FAIL
            </text>
          </g>
        </svg>

        <div className="flex flex-1 flex-col gap-1">
          <p className="font-display text-lg font-bold text-[var(--ink)]">
            Taste-Test Scorecard
          </p>
          <p className="text-base text-[var(--ink-muted)]">
            Showing real, unedited results: <strong>{passedCount} passed</strong> and{' '}
            <strong>{failedCount} failed</strong> out of {totalCount} intents.
          </p>
          <button
            type="button"
            aria-pressed={reduced}
            onClick={toggleReduce}
            className="mt-1 w-fit rounded border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 font-ticket text-xs text-[var(--ink-muted)]"
          >
            {reduced ? 'Resume animation' : 'Reduce animation'}
          </button>
        </div>
      </div>
    </section>
  );
}
