'use client';

import { useEffect, useState } from 'react';
import { useSceneMotion } from '@/components/scenes/useSceneMotion';

/**
 * Home-only unique scene: a day-to-night neighborhood street showing
 * (1) order tapped on phone -> (2) kitchen lights up -> (3) rider arrives at door.
 * Uses only transform and opacity, reacting to scroll progress and theme.
 */
export function HomeStreetScene() {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();
  const [scrollRatio, setScrollRatio] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrollRatio(Math.min(1, Math.max(0, y / 700)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const duskOpacity = reduced ? 0.3 : Math.min(0.92, scrollRatio * 0.92);

  return (
    <section
      ref={ref}
      aria-label="Neighborhood delivery street animation"
      data-scene="home-street"
      data-paused={paused ? 'true' : 'false'}
      className={`ticket-stamp overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="relative h-48 w-full overflow-hidden sm:h-56">
        <svg viewBox="0 0 960 240" preserveAspectRatio="xMidYMid slice" className="h-full w-full" fill="none">
          {/* Daytime Sky */}
          <rect width="960" height="240" fill="#cbe5f8" />
          {/* Dusk / Night Sky Overlay controlled by scroll opacity */}
          <g style={{ opacity: duskOpacity }}>
            <rect width="960" height="240" fill="#131934" />
            <circle cx="820" cy="46" r="18" fill="#fde9a8" />
            <circle cx="829" cy="41" r="15" fill="#131934" />
            <circle cx="140" cy="42" r="2" fill="#fff6d0" />
            <circle cx="310" cy="32" r="1.8" fill="#fff6d0" />
            <circle cx="520" cy="54" r="2" fill="#fff6d0" />
            <circle cx="660" cy="28" r="1.6" fill="#fff6d0" />
          </g>
          {/* Daytime Sun */}
          <circle cx="180" cy="52" r="22" fill="#ffd970" style={{ opacity: 1 - duskOpacity }} />

          {/* Road & sidewalk */}
          <rect x="0" y="182" width="960" height="58" fill="#3a3532" />
          <rect x="0" y="172" width="960" height="14" fill="#d8cebe" />
          <line x1="0" y1="212" x2="960" y2="212" stroke="#f7f1e5" strokeWidth="3" strokeDasharray="24 18" opacity="0.7" />

          {/* 1. Left: Order tapped on phone */}
          <g transform="translate(88, 74)">
            <rect x="0" y="0" width="54" height="98" rx="10" fill="#1b1917" stroke="#f7f1e5" strokeWidth="2" />
            <rect x="6" y="12" width="42" height="68" rx="4" fill="var(--paper-elevated)" />
            <g className="lk-phone-glow" style={{ transformOrigin: '27px 46px' }}>
              <rect x="11" y="22" width="32" height="10" rx="2" fill="#1e5e39" opacity="0.85" />
              <rect x="11" y="38" width="26" height="6" rx="2" fill="#c98521" />
              <rect x="11" y="50" width="32" height="14" rx="3" fill="#b8291e" />
            </g>
            <text x="27" y="130" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="#f7f1e5">
              1. ORDER
            </text>
          </g>

          {/* 2. Center: Cozy Kitchen Storefront lights up */}
          <g transform="translate(366, 56)">
            <rect x="0" y="26" width="210" height="90" rx="6" fill="#e8dbc4" stroke="#1b1917" strokeWidth="2.4" />
            {/* Awning */}
            <path d="M-8 34 L12 8 L208 8 L220 34 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.2" />
            {/* Kitchen window lights up warmly as evening sets in */}
            <rect x="20" y="48" width="96" height="44" rx="4" fill="#ffbe4f" style={{ opacity: 0.45 + duskOpacity * 0.55 }} stroke="#1b1917" strokeWidth="2" />
            <path className="lk-steam" d="M58 42 Q62 28 58 18" stroke="#fffaf0" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
            <rect x="136" y="48" width="48" height="68" rx="3" fill="#8f5829" stroke="#1b1917" strokeWidth="2" />
            <text x="105" y="148" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="#f7f1e5">
              2. KITCHEN COOKS
            </text>
          </g>

          {/* 3. Right: Customer Apartment Door */}
          <g transform="translate(744, 52)">
            <path d="M-10 42 L74 6 L158 42 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.2" />
            <rect x="0" y="42" width="148" height="78" rx="4" fill="#f3e9d6" stroke="#1b1917" strokeWidth="2.4" />
            <rect x="18" y="60" width="36" height="28" rx="3" fill="#ffd970" style={{ opacity: 0.35 + duskOpacity * 0.65 }} stroke="#1b1917" strokeWidth="1.8" />
            <rect x="82" y="58" width="42" height="62" rx="3" fill="#a66509" stroke="#1b1917" strokeWidth="2" />
            <circle cx="92" cy="92" r="3" fill="#f7f1e5" />
            <text x="74" y="152" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="#f7f1e5">
              3. DOORSTEP
            </text>
          </g>

          {/* Moving Delivery Scooter riding along the street */}
          <g transform="translate(170, 152)">
            <g className="lk-scooter">
              <polygon points="62,22 126,6 126,40" fill="#ffe18c" style={{ opacity: 0.25 + duskOpacity * 0.4 }} />
              <rect x="0" y="6" width="22" height="18" rx="3" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />
              <circle cx="32" cy="2" r="7.5" fill="#f2b959" stroke="#1b1917" strokeWidth="1.8" />
              <path d="M16 32 L54 32 L60 18" stroke="#1b1917" strokeWidth="3" strokeLinecap="round" />
              <circle cx="18" cy="36" r="8" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
              <circle cx="54" cy="36" r="8" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
            </g>
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm">
        <span className="text-[var(--ink-muted)]">
          From phone tap to kitchen flame to your doorstep — scroll to turn day into night.
        </span>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="shrink-0 rounded border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 font-ticket text-xs text-[var(--ink-muted)] hover:border-[var(--ink)]"
        >
          {reduced ? 'Resume animation' : 'Reduce animation'}
        </button>
      </div>
    </section>
  );
}
