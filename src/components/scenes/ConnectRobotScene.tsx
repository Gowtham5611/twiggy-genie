'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Connect-only full-screen AI robot plugging a cable into the kitchen port.
 * Cable and eyes glow green when a test token is minted.
 */
export function ConnectRobotScene({ connected }: { connected: boolean }) {
  return (
    <PageBackdrop scene="connect-robot" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        data-connected={connected ? 'true' : 'false'}
        fill="none"
      >
        {/* Subtle circuit grid */}
        <g stroke="var(--border)" strokeWidth="1.2" opacity="0.28">
          {[120, 260, 400, 540, 680].map((y) => (
            <line key={y} x1="0" y1={y} x2="1280" y2={y} />
          ))}
          {[160, 320, 480, 640, 800, 960, 1120].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="760" />
          ))}
        </g>

        {/* AI Robot (Left) */}
        <g transform="translate(86, 268)" opacity="0.82">
          <g className="lk-bob">
            <line x1="64" y1="0" x2="64" y2="30" stroke="var(--ink)" strokeWidth="5" />
            <circle cx="64" cy="0" r="10" fill={connected ? '#6fd199' : '#f2b959'} stroke="var(--ink)" strokeWidth="3" />
            <rect x="10" y="30" width="108" height="78" rx="20" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="4" />
            <circle cx="44" cy="68" r="10" fill={connected ? '#1e5e39' : '#c8beaf'} />
            <circle cx="84" cy="68" r="10" fill={connected ? '#1e5e39' : '#c8beaf'} />
            <rect x="30" y="118" width="68" height="58" rx="12" fill="#d8cebe" stroke="var(--ink)" strokeWidth="3.5" />
            <text x="64" y="210" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
              AI CLIENT
            </text>
          </g>
        </g>

        {/* Cable spanning behind frosted content */}
        <path
          d="M224 388 C460 388 760 288 1020 388"
          stroke={connected ? '#1e5e39' : 'var(--border)'}
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.65"
        />
        {connected && (
          <path
            className="lk-cable-pulse"
            d="M224 388 C460 388 760 288 1020 388"
            stroke="#6fd199"
            strokeWidth="6"
            strokeDasharray="16 12"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Kitchen Port Socket (Right) */}
        <g transform="translate(1018, 286)" opacity="0.82">
          <rect x="0" y="22" width="190" height="136" rx="20" fill="#e5d6bd" stroke="var(--ink)" strokeWidth="4" />
          <path d="M-12 36 L20 0 L170 0 L202 36 Z" fill="#b8291e" stroke="var(--ink)" strokeWidth="3.5" />
          <rect x="40" y="72" width="110" height="50" rx="10" fill={connected ? '#1e5e39' : '#2c2420'} stroke="var(--ink)" strokeWidth="3" />
          <text x="95" y="104" textAnchor="middle" fontSize="18" fontFamily="monospace" fontWeight="700" fill="#fffaf0">
            {connected ? 'LIVE' : 'WAIT'}
          </text>
          <text x="95" y="190" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
            KITCHEN
          </text>
        </g>
      </svg>
    </PageBackdrop>
  );
}
