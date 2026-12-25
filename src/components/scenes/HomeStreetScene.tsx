'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Home-only full-screen street story backdrop:
 * - Light theme = sunny daytime sky; Dark theme = starry night with glowing windows.
 * - Continuous delivery scooter rider driving across the full-width road.
 * - Subtle floating food pieces near the hero (bowl, chilli, dosa, noodles).
 * - Strictly transform + opacity only, pointer-events-none, pauses when tab hidden.
 */
export function HomeStreetScene() {
  return (
    <PageBackdrop scene="home-street" className="home-street-bg">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="hsSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--hs-sky-top)" />
            <stop offset="100%" stopColor="var(--hs-sky-bot)" />
          </linearGradient>
          <radialGradient id="hsGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffcf5c" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffcf5c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Full-screen Sky */}
        <rect width="1280" height="760" fill="url(#hsSky)" />

        {/* Daytime Sun & Drifting Clouds */}
        <g style={{ opacity: 'var(--hs-day-op)' }}>
          <circle cx="210" cy="148" r="56" fill="#ffdf7a" opacity="0.45" />
          <circle cx="210" cy="148" r="34" fill="#ffd154" />
          <g fill="#fffdf6" opacity="0.8" className="lk-drift-a scene-desktop-only">
            <ellipse cx="420" cy="142" rx="44" ry="16" />
            <ellipse cx="456" cy="134" rx="28" ry="12" />
            <ellipse cx="980" cy="166" rx="48" ry="17" />
            <ellipse cx="1018" cy="158" rx="30" ry="12" />
          </g>
        </g>

        {/* Nighttime Moon & Twinkling Stars */}
        <g style={{ opacity: 'var(--hs-night-op)' }}>
          <circle cx="1080" cy="142" r="52" fill="#ffe9a6" opacity="0.16" />
          <circle cx="1080" cy="142" r="30" fill="#fde9a8" />
          <circle cx="1093" cy="132" r="26" fill="var(--hs-sky-top)" />
          <g fill="#fff6d0">
            <circle cx="140" cy="110" r="2.6" opacity="0.9" />
            <circle cx="310" cy="84" r="2" opacity="0.75" />
            <circle cx="490" cy="132" r="2.5" opacity="0.85" />
            <circle cx="660" cy="96" r="1.8" opacity="0.7" />
            <circle cx="820" cy="144" r="2.4" opacity="0.8" />
            <circle cx="940" cy="88" r="2" opacity="0.75" />
            <circle cx="1180" cy="200" r="2.2" opacity="0.7" />
          </g>
        </g>

        {/* Floating Doodle Food Pieces Near Hero (Original SVG, desktop-animated) */}
        <g transform="translate(88, 224)" className="scene-desktop-only" opacity="0.78">
          <g className="splash-float-a">
            <ellipse cx="38" cy="36" rx="30" ry="10" fill="#c98521" stroke="#1b1917" strokeWidth="2.4" />
            <path d="M8 36 C8 58 22 66 38 66 C54 66 68 58 68 36 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
            <circle cx="28" cy="35" r="4" fill="#1e5e39" />
            <circle cx="48" cy="36" r="3.5" fill="#fffaf0" />
          </g>
        </g>

        <g transform="translate(1110, 232)" className="scene-desktop-only" opacity="0.8">
          <g className="splash-float-b">
            <path d="M54 12 C50 38 36 58 12 66 C18 52 24 36 36 18 C42 10 48 8 54 12 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
            <path d="M50 10 C55 2 62 2 66 8" stroke="#1e5e39" strokeWidth="3.8" strokeLinecap="round" />
          </g>
        </g>

        <g transform="translate(1020, 412)" className="hidden sm:block" opacity="0.72">
          <g className="splash-float-c">
            <ellipse cx="42" cy="48" rx="32" ry="11" fill="#1e5e39" opacity="0.7" />
            <path d="M12 44 L66 18 L72 32 L20 56 Z" fill="#d9942a" stroke="#1b1917" strokeWidth="2.4" />
            <circle cx="26" cy="24" r="6" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.8" />
          </g>
        </g>

        {/* Soft Distant City Horizon */}
        <g fill="var(--hs-ground)" opacity="0.55">
          <rect x="0" y="458" width="1280" height="220" />
          <rect x="40" y="388" width="76" height="80" rx="6" />
          <rect x="140" y="352" width="88" height="116" rx="6" />
          <rect x="276" y="402" width="66" height="66" rx="6" />
          <rect x="760" y="366" width="92" height="102" rx="6" />
          <rect x="890" y="392" width="74" height="76" rx="6" />
          <rect x="1150" y="346" width="96" height="122" rx="6" />
        </g>

        {/* Full-width Sidewalk & Street Road */}
        <rect x="0" y="616" width="1280" height="28" fill="var(--hs-ground)" stroke="#1b1917" strokeWidth="1.5" opacity="0.92" />
        <rect x="0" y="640" width="1280" height="120" fill="var(--hs-road)" />
        <line x1="0" y1="698" x2="1280" y2="698" stroke="#f7f1e5" strokeWidth="4" strokeDasharray="34 26" opacity="0.65" />

        {/* 1. Left: Phone Order Station */}
        <g transform="translate(96, 470)">
          <rect x="0" y="0" width="78" height="146" rx="14" fill="#1b1917" stroke="#f7f1e5" strokeWidth="2.8" />
          <rect x="9" y="16" width="60" height="106" rx="6" fill="#fffaf0" />
          <g className="lk-phone-glow" style={{ transformOrigin: '39px 68px' }}>
            <rect x="16" y="28" width="46" height="16" rx="3" fill="#1e5e39" opacity="0.9" />
            <rect x="16" y="54" width="38" height="10" rx="2" fill="#c98521" />
            <rect x="16" y="76" width="46" height="24" rx="4" fill="#b8291e" />
          </g>
          <text x="39" y="192" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" fill="#f7f1e5" opacity="0.9">
            1. ORDER
          </text>
        </g>

        {/* 2. Center: Cozy Kitchen Storefront */}
        <g transform="translate(468, 434)">
          <rect x="0" y="42" width="318" height="140" rx="8" fill="#efe2ca" stroke="#1b1917" strokeWidth="3" />
          <path d="M-12 52 L18 14 L306 14 L330 52 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.8" />
          {/* Striped awning accents */}
          <path d="M62 14 L52 52 M122 14 L118 52 M186 14 L188 52 M246 14 L254 52" stroke="#fffaf0" strokeWidth="5" opacity="0.7" />
          {/* Glowing Kitchen Window */}
          <rect x="28" y="76" width="144" height="68" rx="6" fill="#ffbe4f" style={{ opacity: 'var(--hs-window-op)' }} stroke="#1b1917" strokeWidth="2.4" />
          <ellipse cx="100" cy="110" rx="76" ry="38" fill="url(#hsGlow)" style={{ opacity: 'var(--hs-night-op)' }} />
          <path className="lk-steam" d="M88 68 Q96 46 88 26" stroke="#fffaf0" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
          <path className="lk-steam lk-delay-1" d="M126 68 Q118 44 126 24" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" opacity="0.65" />
          {/* Door */}
          <rect x="206" y="78" width="76" height="104" rx="4" fill="#8f5829" stroke="#1b1917" strokeWidth="2.4" />
          <circle cx="222" cy="134" r="4.5" fill="#f7f1e5" />
          <text x="159" y="228" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" fill="#f7f1e5" opacity="0.9">
            2. KITCHEN COOKS
          </text>
        </g>

        {/* 3. Right: Customer Apartment Doorstep */}
        <g transform="translate(954, 426)">
          <path d="M-16 62 L112 10 L240 62 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="3" />
          <rect x="0" y="62" width="224" height="128" rx="6" fill="#f5ebda" stroke="#1b1917" strokeWidth="3" />
          <rect x="26" y="92" width="58" height="44" rx="5" fill="#ffd970" style={{ opacity: 'var(--hs-window-op)' }} stroke="#1b1917" strokeWidth="2.2" />
          <rect x="124" y="88" width="64" height="102" rx="4" fill="#a66509" stroke="#1b1917" strokeWidth="2.4" />
          <circle cx="138" cy="142" r="4.5" fill="#f7f1e5" />
          <text x="112" y="236" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" fill="#f7f1e5" opacity="0.9">
            3. DOORSTEP
          </text>
        </g>

        {/* Delivery Scooter Driving Continuously Across Full Street */}
        <g transform="translate(0, 610)">
          <g className="hs-rider-loop">
            <polygon points="88,26 196,2 196,52" fill="#ffe18c" style={{ opacity: 'var(--hs-beam-op)' }} />
            <rect x="0" y="4" width="34" height="28" rx="5" fill="#b8291e" stroke="#1b1917" strokeWidth="2.6" />
            <circle cx="48" cy="-4" r="11" fill="#f2b959" stroke="#1b1917" strokeWidth="2.2" />
            <path d="M39 8 L58 8 L62 28 L38 28 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="2" />
            <path d="M22 44 L80 44 L90 22" stroke="#1b1917" strokeWidth="4" strokeLinecap="round" />
            <circle cx="24" cy="50" r="12" fill="#fffaf0" stroke="#1b1917" strokeWidth="3.2" />
            <circle cx="78" cy="50" r="12" fill="#fffaf0" stroke="#1b1917" strokeWidth="3.2" />
          </g>
        </g>
      </svg>
    </PageBackdrop>
  );
}
