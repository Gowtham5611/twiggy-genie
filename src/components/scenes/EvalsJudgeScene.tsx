'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Evals-only full-screen taste-test judge backdrop stamping pass & fail plates
 * with real report numbers.
 */
export function EvalsJudgeScene({
  passedCount,
  totalCount,
}: {
  passedCount: number;
  totalCount: number;
}) {
  const failedCount = Math.max(0, totalCount - passedCount);

  return (
    <PageBackdrop scene="evals-judge" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <rect width="1280" height="760" fill="var(--paper)" />

        {/* Judge desk surface along lower third */}
        <rect x="0" y="590" width="1280" height="170" fill="#c89763" opacity="0.25" />
        <line x1="0" y1="590" x2="1280" y2="590" stroke="#9f7041" strokeWidth="4" opacity="0.35" />

        {/* Pass Plate (Left) */}
        <g transform="translate(88, 496)" opacity="0.72">
          <ellipse cx="96" cy="54" rx="88" ry="26" fill="#e2efe7" stroke="#1e5e39" strokeWidth="4" />
          <text x="96" y="62" textAnchor="middle" fontSize="24" fontFamily="monospace" fontWeight="800" fill="#1e5e39">
            {passedCount} PASS
          </text>
        </g>

        {/* Judge Stamp Arm (Center-Right) */}
        <g transform="translate(996, 178)" opacity="0.78">
          <g className="lk-stamp-press">
            <rect x="38" y="0" width="44" height="74" rx="14" fill="#4e3b2b" stroke="#1b1917" strokeWidth="3.5" />
            <rect x="8" y="72" width="104" height="36" rx="8" fill="#b8291e" stroke="#1b1917" strokeWidth="3.5" />
          </g>
        </g>

        {/* Fail Plate (Right) */}
        <g transform="translate(982, 496)" opacity="0.72">
          <ellipse cx="96" cy="54" rx="88" ry="26" fill="#fae1df" stroke="#b8291e" strokeWidth="4" />
          <text x="96" y="62" textAnchor="middle" fontSize="24" fontFamily="monospace" fontWeight="800" fill="#b8291e">
            {failedCount} FAIL
          </text>
        </g>
      </svg>
    </PageBackdrop>
  );
}
