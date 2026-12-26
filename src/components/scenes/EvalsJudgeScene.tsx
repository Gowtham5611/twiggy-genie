'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Evals-only V2 "Test Lab" kitchen backdrop:
 * - Zero numbers, zero text, zero shapes bleeding under central cards.
 * - Framed strictly along the left, right, and bottom margins.
 * - Food inspector tasting & ticking clipboard (left), magnifying glass (right),
 *   and plates gliding along a conveyor belt under a glowing green/amber scanner (bottom).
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
          <linearGradient id="labBeamGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2fae67" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#2fae67" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="labBeamAmber" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f2b959" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#f2b959" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Clean subtle tile grid */}
        <g stroke="var(--border)" strokeWidth="1" opacity="0.28">
          {[120, 240, 360, 480, 600].map((y) => (
            <line key={y} x1="0" y1={y} x2="1280" y2={y} />
          ))}
          {[160, 320, 960, 1120].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="620" />
          ))}
        </g>

        {/* ── LEFT MARGIN: Food Inspector Tasting + Ticking Clipboard ── */}
        <g transform="translate(26, 290)" className="hidden lg:block" opacity="0.82">
          {/* Inspector silhouette */}
          <g className="lk-bob">
            <path d="M18 190 C22 128 52 108 86 108 C120 108 150 128 154 190 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.8" />
            {/* Lab coat collar */}
            <path d="M62 110 L86 146 L110 110" stroke="#1e5e39" strokeWidth="3.5" fill="none" />
            <circle cx="86" cy="76" r="30" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.6" />
            {/* Safety glasses */}
            <rect x="64" y="66" width="18" height="12" rx="4" fill="#d9f2ff" opacity="0.7" stroke="#1b1917" strokeWidth="2" />
            <rect x="90" y="66" width="18" height="12" rx="4" fill="#d9f2ff" opacity="0.7" stroke="#1b1917" strokeWidth="2" />
            <line x1="82" y1="72" x2="90" y2="72" stroke="#1b1917" strokeWidth="2" />
            {/* Hat */}
            <path d="M58 56 C46 42 62 18 86 18 C110 18 126 42 114 56 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
            {/* Tasting spoon */}
            <path d="M108 118 L142 98" stroke="#8a8175" strokeWidth="3.5" strokeLinecap="round" />
            <ellipse cx="146" cy="95" rx="9" ry="5" fill="#e5d6bd" stroke="#1b1917" strokeWidth="2" />
          </g>

          {/* Ticking clipboard */}
          <g transform="translate(8, 200)">
            <rect x="0" y="6" width="58" height="72" rx="6" fill="#c89763" stroke="#4e3b2b" strokeWidth="2.2" />
            <rect x="6" y="14" width="46" height="58" rx="3" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.6" />
            <rect x="18" y="2" width="22" height="10" rx="3" fill="#70665c" stroke="#1b1917" strokeWidth="1.6" />
            <path className="lab-clip-tick" d="M12 28 L17 33 L25 23" stroke="#1e5e39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="30" y1="29" x2="46" y2="29" stroke="#d8cebe" strokeWidth="3" strokeLinecap="round" />
            <path className="lab-clip-tick" style={{ animationDelay: '0.8s' }} d="M12 44 L17 49 L25 39" stroke="#1e5e39" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="30" y1="45" x2="46" y2="45" stroke="#d8cebe" strokeWidth="3" strokeLinecap="round" />
            <path className="lab-clip-tick" style={{ animationDelay: '1.6s' }} d="M12 60 L17 65 L25 55" stroke="#c98521" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="30" y1="61" x2="46" y2="61" stroke="#d8cebe" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>

        {/* ── RIGHT MARGIN: Lab Magnifying Glass & Sample Flask ── */}
        <g transform="translate(1118, 250)" className="hidden lg:block" opacity="0.82">
          {/* Glowing amber/green sample beaker */}
          <path d="M56 260 L72 190 L98 190 L114 260 Z" fill="#dff5e9" stroke="#1b1917" strokeWidth="2.6" />
          <path d="M62 256 L70 222 L100 222 L108 256 Z" fill="#46b676" opacity="0.72" />
          <circle className="boil-bubble" cx="80" cy="236" r="4" fill="#fffaf0" />
          <circle className="boil-bubble" style={{ animationDelay: '0.6s' }} cx="92" cy="230" r="3" fill="#fffaf0" />

          {/* Moving Magnifying Glass */}
          <g transform="translate(16, 40)">
            <g className="lab-glass-scan">
              <circle cx="42" cy="42" r="34" fill="#d9f2ff" fillOpacity="0.45" stroke="#1b1917" strokeWidth="6" />
              <circle cx="42" cy="42" r="24" stroke="#1e5e39" strokeWidth="2" strokeDasharray="6 6" opacity="0.6" />
              <line x1="68" y1="68" x2="104" y2="104" stroke="#4e3b2b" strokeWidth="10" strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* ── BOTTOM MARGIN: Lab Conveyor Belt + Green/Amber Overhead Scanner ── */}
        <g transform="translate(0, 622)">
          {/* Scanner Arch (Green beam) */}
          <g transform="translate(270, -108)">
            <polygon points="10,24 150,24 185,118 -25,118" fill="url(#labBeamGreen)" className="lab-scan-glow" />
            <rect x="0" y="0" width="160" height="28" rx="10" fill="#2c2420" stroke="#1b1917" strokeWidth="2.8" />
            <circle cx="80" cy="14" r="6" fill="#45d184" />
          </g>
          {/* Second Scanner Arch (Amber beam) */}
          <g transform="translate(860, -108)" className="hidden sm:block">
            <polygon points="10,24 150,24 185,118 -25,118" fill="url(#labBeamAmber)" className="lab-scan-glow" style={{ animationDelay: '1.6s' }} />
            <rect x="0" y="0" width="160" height="28" rx="10" fill="#2c2420" stroke="#1b1917" strokeWidth="2.8" />
            <circle cx="80" cy="14" r="6" fill="#f2b959" />
          </g>

          {/* Moving Dish Plates on Belt */}
          {[
            { cls: 'lab-conveyor', dome: '#e07a24' },
            { cls: 'lab-conveyor-d2', dome: '#1e5e39' },
            { cls: 'lab-conveyor-d3', dome: '#c94335' },
          ].map((pl, idx) => (
            <g key={idx} transform="translate(0, 4)">
              <g className={pl.cls}>
                <ellipse cx="44" cy="22" rx="40" ry="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
                <path d="M18 19 Q44 -14 70 19 Z" fill={pl.dome} stroke="#1b1917" strokeWidth="2.2" />
                <path className="lk-steam" d="M44 -14 Q48 -28 44 -38" stroke="var(--ink-muted)" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />
              </g>
            </g>
          ))}

          {/* Conveyor Track & Rollers */}
          <rect x="0" y="34" width="1280" height="36" rx="10" fill="#3a332d" stroke="#1b1917" strokeWidth="3" />
          <g fill="#7d7268" stroke="#1b1917" strokeWidth="2">
            {[60, 180, 300, 420, 540, 660, 780, 900, 1020, 1140, 1240].map((cx) => (
              <circle key={cx} cx={cx} cy="52" r="10" />
            ))}
          </g>
          <rect x="0" y="70" width="1280" height="72" fill="#29231f" opacity="0.35" />
        </g>
      </svg>
    </PageBackdrop>
  );
}
