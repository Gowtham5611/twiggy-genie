'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Connect-only full-screen AI assistant → kitchen MCP port backdrop:
 * - Soft-shaded assistant node (left) connected by a braided conduit to the
 *   warm kitchen socket (right).
 * - Smooth glowing request packets travel continuously across the cable;
 *   turns vibrant leaf green with pulsing signal when a test token is minted.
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
        <defs>
          <linearGradient id="crBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--paper-elevated)" />
            <stop offset="100%" stopColor="var(--border)" />
          </linearGradient>
          <linearGradient id="crAwning" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cf3d32" />
            <stop offset="100%" stopColor="#941d15" />
          </linearGradient>
          <radialGradient id="crPulseGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={connected ? '#6fd199' : '#f2b959'} stopOpacity="0.95" />
            <stop offset="100%" stopColor={connected ? '#6fd199' : '#f2b959'} stopOpacity="0" />
          </radialGradient>
          <filter id="crShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#18120c" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* Subtle architectural grid */}
        <g stroke="var(--border)" strokeWidth="1.1" opacity="0.26">
          {[120, 260, 400, 540, 680].map((y) => (
            <line key={y} x1="0" y1={y} x2="1280" y2={y} />
          ))}
          {[160, 320, 480, 640, 800, 960, 1120].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="760" />
          ))}
        </g>

        {/* Soft Conduit Cable + Traveling Request Packet */}
        <path
          d="M224 388 C460 388 760 296 1020 388"
          stroke={connected ? '#1e5e39' : 'var(--border)'}
          strokeWidth="12"
          strokeLinecap="round"
          fill="none"
          opacity="0.52"
        />
        <path
          className={connected ? 'lk-cable-pulse' : ''}
          d="M224 388 C460 388 760 296 1020 388"
          stroke={connected ? '#6fd199' : 'var(--turmeric)'}
          strokeWidth="4.5"
          strokeDasharray="16 14"
          strokeLinecap="round"
          fill="none"
          opacity={connected ? 0.95 : 0.5}
        />
        {/* Travelling request dot */}
        <g transform="translate(228, 356)">
          <g className="ap-flow-pulse" style={{ animationDuration: '4.2s' }}>
            <circle r="20" fill="url(#crPulseGlow)" />
            <circle r="7" fill={connected ? '#6fd199' : '#f2b959'} />
          </g>
        </g>

        {/* Friendly Assistant Robot (Left) */}
        <g transform="translate(86, 268)" filter="url(#crShadow)" opacity="0.92">
          <g className="ap-breathe-a">
            <line x1="64" y1="0" x2="64" y2="30" stroke="var(--ink-muted)" strokeWidth="4" strokeLinecap="round" />
            <circle cx="64" cy="-2" r="10" fill={connected ? '#6fd199' : '#f2b959'} />
            <rect x="10" y="30" width="108" height="78" rx="24" fill="url(#crBody)" />
            <rect x="24" y="48" width="80" height="42" rx="14" fill="#231c18" opacity="0.88" />
            <g className="lk-blink" style={{ transformOrigin: '64px 69px' }}>
              <circle cx="46" cy="69" r="8" fill={connected ? '#6fd199' : '#f2b959'} />
              <circle cx="82" cy="69" r="8" fill={connected ? '#6fd199' : '#f2b959'} />
            </g>
            <rect x="30" y="116" width="68" height="58" rx="14" fill="url(#crBody)" />
            <circle cx="64" cy="144" r="9" fill={connected ? '#1e5e39' : '#a66509'} opacity="0.85" />
            <text x="64" y="206" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
              AI CLIENT
            </text>
          </g>
        </g>

        {/* Kitchen MCP Socket (Right) */}
        <g transform="translate(1014, 286)" filter="url(#crShadow)" opacity="0.92">
          <rect x="0" y="22" width="194" height="136" rx="22" fill="url(#crBody)" />
          <path d="M-10 38 L22 0 L172 0 L204 38 Z" fill="url(#crAwning)" />
          <rect x="38" y="70" width="118" height="54" rx="12" fill={connected ? '#1e5e39' : '#2c2420'} />
          <text x="97" y="103" textAnchor="middle" fontSize="16" fontFamily="monospace" fontWeight="700" fill="#fffaf0">
            {connected ? 'CONNECTED' : 'READY'}
          </text>
          <text x="97" y="190" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
            KITCHEN /MCP
          </text>
        </g>
      </svg>
    </PageBackdrop>
  );
}
