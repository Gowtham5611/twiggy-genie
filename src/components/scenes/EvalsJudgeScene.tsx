'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Evals-only illustrated "Test Lab" kitchen backdrop:
 * - Soft-shaded inspector tasting & ticking clipboard (left margin),
 *   bubbling sample flask & scanning magnifying glass (right margin),
 *   and plates gliding along a conveyor belt under glowing green/amber scanners (bottom).
 * - Zero numbers, zero text, zero heavy cartoon outlines.
 */
export function EvalsJudgeScene(_props: { passedCount?: number; totalCount?: number }) {
  return (
    <PageBackdrop scene="evals-lab" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="labBeamGreenV2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2fae67" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#2fae67" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="labBeamAmberV2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f2b959" stopOpacity="0.46" />
            <stop offset="100%" stopColor="#f2b959" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="labCoat" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fffdf9" />
            <stop offset="100%" stopColor="#ded4c2" />
          </linearGradient>
          <linearGradient id="labSkin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f2c49e" />
            <stop offset="100%" stopColor="#c4865d" />
          </linearGradient>
          <linearGradient id="labSteel" x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#8d877e" />
            <stop offset="45%" stopColor="#f5f0e8" />
            <stop offset="100%" stopColor="#777168" />
          </linearGradient>
          <filter id="labShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#18120c" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* Clean architectural tile grid */}
        <g stroke="var(--border)" strokeWidth="1" opacity="0.24">
          {[120, 240, 360, 480, 600].map((y) => (
            <line key={y} x1="0" y1={y} x2="1280" y2={y} />
          ))}
          {[160, 320, 960, 1120].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="620" />
          ))}
        </g>

        {/* ── LEFT MARGIN: Soft-Shaded Food Inspector & Ticking Clipboard ── */}
        <g transform="translate(26, 286)" className="hidden lg:block" filter="url(#labShadow)" opacity="0.9">
          <g className="ap-breathe-a">
            <path d="M18 190 C22 128 52 108 86 108 C120 108 150 128 154 190 Z" fill="url(#labCoat)" />
            <path d="M62 110 L86 146 L110 110" stroke="#1e5e39" strokeWidth="3.5" fill="none" />
            <rect x="75" y="92" width="22" height="20" rx="9" fill="url(#labSkin)" />
            <g className="ap-head-tilt-a">
              <circle cx="86" cy="74" r="29" fill="url(#labSkin)" />
              {/* Clear lab safety glasses */}
              <rect x="64" y="64" width="18" height="12" rx="4" fill="#d9f2ff" fillOpacity="0.72" stroke="#2c2420" strokeWidth="1.8" />
              <rect x="90" y="64" width="18" height="12" rx="4" fill="#d9f2ff" fillOpacity="0.72" stroke="#2c2420" strokeWidth="1.8" />
              <line x1="82" y1="70" x2="90" y2="70" stroke="#2c2420" strokeWidth="1.8" />
              <path d="M58 54 C46 40 62 18 86 18 C110 18 126 40 114 54 Z" fill="url(#labCoat)" />
            </g>
            {/* Articulated tasting spoon arm */}
            <g className="ap-eat-raise" style={{ transformOrigin: '108px 132px' }}>
              <path d="M104 126 L138 104 L132 118 L100 138 Z" fill="url(#labCoat)" />
              <circle cx="136" cy="108" r="7" fill="url(#labSkin)" />
              <path d="M136 108 L158 92" stroke="url(#labSteel)" strokeWidth="3.2" strokeLinecap="round" />
              <ellipse cx="162" cy="89" rx="9" ry="5" fill="#e5d6bd" />
            </g>
          </g>

          {/* Ticking Clipboard */}
          <g transform="translate(8, 200)">
            <rect x="0" y="6" width="58" height="72" rx="7" fill="#c89763" />
            <rect x="6" y="14" width="46" height="58" rx="4" fill="#fffaf0" />
            <rect x="18" y="2" width="22" height="10" rx="3" fill="url(#labSteel)" />
            <path className="lab-clip-tick" d="M12 28 L17 33 L25 23" stroke="#1e5e39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="30" y1="29" x2="46" y2="29" stroke="#d8cebe" strokeWidth="3" strokeLinecap="round" />
            <path className="lab-clip-tick" style={{ animationDelay: '0.8s' }} d="M12 44 L17 49 L25 39" stroke="#1e5e39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="30" y1="45" x2="46" y2="45" stroke="#d8cebe" strokeWidth="3" strokeLinecap="round" />
            <path className="lab-clip-tick" style={{ animationDelay: '1.6s' }} d="M12 60 L17 65 L25 55" stroke="#c98521" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="30" y1="61" x2="46" y2="61" stroke="#d8cebe" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>

        {/* ── RIGHT MARGIN: Bubbling Flask & Scanning Magnifying Glass ── */}
        <g transform="translate(1114, 248)" className="hidden lg:block" filter="url(#labShadow)" opacity="0.9">
          <path d="M56 260 L72 190 L98 190 L114 260 Z" fill="#e6f7ef" fillOpacity="0.88" />
          <path d="M62 256 L70 222 L100 222 L108 256 Z" fill="#3dad6d" opacity="0.72" />
          <rect x="68" y="184" width="34" height="8" rx="4" fill="url(#labSteel)" />
          <circle className="boil-bubble" cx="80" cy="236" r="4" fill="#fffaf0" />
          <circle className="boil-bubble" style={{ animationDelay: '0.6s' }} cx="92" cy="230" r="3" fill="#fffaf0" />

          <g transform="translate(16, 40)">
            <g className="lab-glass-scan">
              <circle cx="42" cy="42" r="34" fill="#d9f2ff" fillOpacity="0.45" stroke="#2c2420" strokeWidth="5" />
              <circle cx="42" cy="42" r="24" stroke="#1e5e39" strokeWidth="2" strokeDasharray="6 6" opacity="0.55" />
              <line x1="68" y1="68" x2="104" y2="104" stroke="#6b4423" strokeWidth="10" strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* ── BOTTOM MARGIN: Conveyor Belt + Scanners + Rolling Wheels ── */}
        <g transform="translate(0, 622)">
          <g transform="translate(270, -108)">
            <polygon points="10,24 150,24 185,118 -25,118" fill="url(#labBeamGreenV2)" className="lab-scan-glow" />
            <rect x="0" y="0" width="160" height="28" rx="10" fill="#2c2420" />
            <circle cx="80" cy="14" r="6" fill="#45d184" />
          </g>
          <g transform="translate(860, -108)" className="hidden sm:block">
            <polygon points="10,24 150,24 185,118 -25,118" fill="url(#labBeamAmberV2)" className="lab-scan-glow" style={{ animationDelay: '1.6s' }} />
            <rect x="0" y="0" width="160" height="28" rx="10" fill="#2c2420" />
            <circle cx="80" cy="14" r="6" fill="#f2b959" />
          </g>

          {[
            { cls: 'lab-conveyor', dome: '#e07a24' },
            { cls: 'lab-conveyor-d2', dome: '#22663f' },
            { cls: 'lab-conveyor-d3', dome: '#c94335' },
          ].map((pl, idx) => (
            <g key={idx} transform="translate(0, 4)">
              <g className={pl.cls}>
                <ellipse cx="44" cy="22" rx="40" ry="10" fill="#fffaf0" />
                <path d="M18 19 Q44 -14 70 19 Z" fill={pl.dome} />
                <path className="ap-steam-curl" d="M44 -14 Q50 -28 44 -40" stroke="var(--ink-muted)" strokeWidth="2.4" strokeLinecap="round" opacity="0.55" />
              </g>
            </g>
          ))}

          <rect x="0" y="34" width="1280" height="36" rx="10" fill="#3a332d" />
          {[60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140, 1240].map((cx) => (
            <g key={cx} transform={`translate(${cx}, 52)`}>
              <g className="ap-wheel" style={{ animationDuration: '2.2s' }}>
                <circle r="10" fill="#7d7268" />
                <line x1="-6" y1="0" x2="6" y2="0" stroke="#3a332d" strokeWidth="1.8" />
              </g>
            </g>
          ))}
          <rect x="0" y="70" width="1280" height="72" fill="#29231f" opacity="0.32" />
        </g>
      </svg>
    </PageBackdrop>
  );
}
