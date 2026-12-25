'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

/**
 * Connect-only unique scene: an AI robot plugging a cable into the kitchen port;
 * lights up green when a fresh test token is generated.
 */
export function ConnectRobotScene({ connected }: { connected: boolean }) {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();

  return (
    <section
      ref={ref}
      aria-label="AI robot connection scene"
      data-scene="connect-robot"
      data-connected={connected ? 'true' : 'false'}
      data-paused={paused ? 'true' : 'false'}
      className={`ticket-stamp overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="h-44 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--paper)]">
        <svg viewBox="0 0 720 180" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
          {/* AI Robot (Left) */}
          <g transform="translate(105, 36)">
            <g className="lk-bob">
              <line x1="42" y1="0" x2="42" y2="18" stroke="var(--ink)" strokeWidth="3" />
              <circle cx="42" cy="0" r="6" fill={connected ? '#6fd199' : '#f2b959'} stroke="var(--ink)" strokeWidth="2" />
              <rect x="8" y="18" width="68" height="48" rx="12" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="2.4" />
              <circle cx="28" cy="40" r="6" fill={connected ? '#1e5e39' : '#c8beaf'} />
              <circle cx="56" cy="40" r="6" fill={connected ? '#1e5e39' : '#c8beaf'} />
              <rect x="20" y="72" width="44" height="36" rx="8" fill="#d8cebe" stroke="var(--ink)" strokeWidth="2.2" />
              <text x="42" y="128" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
                AI CLIENT
              </text>
            </g>
          </g>

          {/* Cable linking Robot to Kitchen */}
          <path
            d="M196 104 C280 104 340 70 430 104"
            stroke={connected ? '#1e5e39' : 'var(--border)'}
            strokeWidth="7"
            strokeLinecap="round"
            fill="none"
          />
          {connected && (
            <path
              className="lk-cable-pulse"
              d="M196 104 C280 104 340 70 430 104"
              stroke="#6fd199"
              strokeWidth="4"
              strokeDasharray="10 8"
              strokeLinecap="round"
              fill="none"
            />
          )}

          {/* Kitchen Port Socket (Right) */}
          <g transform="translate(492, 40)">
            <rect x="0" y="12" width="120" height="86" rx="12" fill="#e5d6bd" stroke="#1b1917" strokeWidth="2.4" />
            <path d="M-8 22 L12 0 L108 0 L128 22 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.2" />
            <rect x="26" y="42" width="68" height="32" rx="6" fill={connected ? '#1e5e39' : '#2c2420'} stroke="#1b1917" strokeWidth="2" />
            <text x="60" y="63" textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="700" fill="#fffaf0">
              {connected ? 'LIVE' : 'WAIT'}
            </text>
            <text x="60" y="118" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
              KITCHEN
            </text>
          </g>
        </svg>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
        <span className={connected ? 'font-semibold text-[var(--leaf)]' : 'text-[var(--ink-muted)]'}>
          {connected
            ? 'Cable connected — your test token is ready for Cursor, Claude, or Inspector!'
            : 'Generate a test token below to plug your AI assistant into the kitchen.'}
        </span>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="rounded border border-[var(--border)] px-2.5 py-1 font-ticket text-xs text-[var(--ink-muted)]"
        >
          {reduced ? 'Resume' : 'Pause'}
        </button>
      </div>
    </section>
  );
}
