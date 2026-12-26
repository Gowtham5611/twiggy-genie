'use client';

import { useEffect, useState } from 'react';
import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Home V2 dual-layer full-screen backdrop:
 * - Upper layer: Delivery bag on the right bursting with dosa, idli, biryani pot,
 *   noodles, samosa, burger, drinks, and tomatoes floating/rotating at different depths,
 *   plus a dashed flight path with a gliding paper plane & gentle scroll parallax.
 * - Lower layer: Full-screen street story with continuous rider (day light / night dark).
 * - Phone: fewer decorative items positioned strictly around the edges.
 */
export function HomeStreetScene() {
  const [parallaxY, setParallaxY] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      setParallaxY(Math.min(48, Math.max(0, window.scrollY * 0.08)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <PageBackdrop scene="home-street" className="home-street-bg">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="hsSkyV2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--hs-sky-top)" />
            <stop offset="100%" stopColor="var(--hs-sky-bot)" />
          </linearGradient>
          <radialGradient id="hsGlowV2" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffcf5c" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#ffcf5c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Full-screen Day / Night Sky */}
        <rect width="1280" height="760" fill="url(#hsSkyV2)" />

        {/* Day sun & clouds */}
        <g style={{ opacity: 'var(--hs-day-op)' }}>
          <circle cx="152" cy="128" r="54" fill="#ffdf7a" opacity="0.4" />
          <circle cx="152" cy="128" r="32" fill="#ffd154" />
          <g fill="#fffdf6" opacity="0.78" className="lk-drift-a scene-desktop-only">
            <ellipse cx="380" cy="126" rx="44" ry="15" />
            <ellipse cx="416" cy="118" rx="28" ry="11" />
          </g>
        </g>

        {/* Night moon & stars */}
        <g style={{ opacity: 'var(--hs-night-op)' }}>
          <circle cx="148" cy="128" r="46" fill="#ffe9a6" opacity="0.16" />
          <circle cx="148" cy="128" r="28" fill="#fde9a8" />
          <circle cx="160" cy="118" r="24" fill="var(--hs-sky-top)" />
          <g fill="#fff6d0">
            <circle cx="290" cy="86" r="2.2" opacity="0.85" />
            <circle cx="480" cy="112" r="2" opacity="0.7" />
            <circle cx="670" cy="76" r="2.5" opacity="0.85" />
            <circle cx="880" cy="96" r="2" opacity="0.75" />
            <circle cx="1090" cy="82" r="2.2" opacity="0.8" />
          </g>
        </g>

        {/* Dashed Flight Path + Paper Plane */}
        <g style={{ transform: `translate3d(0, ${-parallaxY * 0.5}px, 0)` }}>
          <path
            d="M-20 260 Q320 96 680 184 T1320 112"
            stroke="var(--ink-muted)"
            strokeWidth="2.4"
            strokeDasharray="10 10"
            opacity="0.32"
            fill="none"
          />
          <g transform="translate(0, 186)" className="scene-desktop-only">
            <g className="plane-fly">
              <polygon points="0,12 44,0 24,26 18,16" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" strokeLinejoin="round" />
              <line x1="44" y1="0" x2="18" y2="16" stroke="#b8291e" strokeWidth="1.6" />
            </g>
          </g>
        </g>

        {/* ── UPPER LAYER: Delivery Bag on Right + Bursting Foods (gentle parallax) ── */}
        <g style={{ transform: `translate3d(0, ${-parallaxY}px, 0)` }}>
          {/* Kraft Delivery Bag anchored right edge (desktop/tablet) */}
          <g transform="translate(1070, 260)" className="hidden md:block">
            <path d="M24 22 C24 -8 96 -8 96 22" stroke="#6b4423" strokeWidth="7" fill="none" strokeLinecap="round" />
            <polygon points="0,24 120,24 134,158 -14,158" fill="#d99f5e" stroke="#4e3b2b" strokeWidth="3.2" />
            <path d="M24 52 H96" stroke="#b8291e" strokeWidth="6" strokeLinecap="round" />
            <circle cx="60" cy="96" r="22" fill="#b8291e" stroke="#fffaf0" strokeWidth="2.5" />
          </g>

          {/* Bursting Dosa (top-right edge) */}
          <g transform="translate(970, 128)" className="hidden sm:block">
            <g className="burst-float-1">
              <svg x="-42" y="-42" width="84" height="84" viewBox="0 0 80 80" fill="none">
                <ellipse cx="40" cy="54" rx="28" ry="10" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.4" />
                <path d="M12 48 L58 20 L66 36 L20 58 Z" fill="#e5a238" stroke="#1b1917" strokeWidth="2.5" />
                <circle cx="24" cy="24" r="7" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
              </svg>
            </g>
          </g>

          {/* Bursting Noodles */}
          <g transform="translate(1168, 126)">
            <g className="burst-float-2">
              <svg x="-40" y="-40" width="80" height="80" viewBox="0 0 80 80" fill="none">
                <path d="M14 40 C14 60 26 66 40 66 C54 66 66 60 66 40 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
                <path d="M18 38 Q30 22 40 38 T62 36" stroke="#f2b959" strokeWidth="5.5" strokeLinecap="round" />
                <line x1="22" y1="16" x2="54" y2="34" stroke="#4e3b2b" strokeWidth="3.8" strokeLinecap="round" />
              </svg>
            </g>
          </g>

          {/* Bursting Biryani Pot */}
          <g transform="translate(1204, 294)" className="hidden lg:block">
            <g className="burst-float-1" style={{ animationDelay: '0.7s' }}>
              <svg x="-38" y="-38" width="76" height="76" viewBox="0 0 80 80" fill="none">
                <path d="M16 42 C16 62 28 66 40 66 C52 66 64 62 64 42 Z" fill="#c96b45" stroke="#1b1917" strokeWidth="2.4" />
                <ellipse cx="40" cy="42" rx="24" ry="8" fill="#f2b959" stroke="#1b1917" strokeWidth="2.2" />
              </svg>
            </g>
          </g>

          {/* Bursting Samosa */}
          <g transform="translate(960, 296)" className="hidden lg:block">
            <g className="burst-float-2" style={{ animationDelay: '1.1s' }}>
              <svg x="-32" y="-32" width="64" height="64" viewBox="0 0 80 80" fill="none">
                <polygon points="40,12 72,62 8,62" fill="#d9942a" stroke="#1b1917" strokeWidth="3" strokeLinejoin="round" />
                <path d="M26 52 L54 52" stroke="#8f5829" strokeWidth="2.5" strokeLinecap="round" />
              </svg>
            </g>
          </g>

          {/* Bursting Idli */}
          <g transform="translate(1078, 92)" className="hidden md:block">
            <g className="burst-float-2" style={{ animationDelay: '0.4s' }}>
              <svg x="-32" y="-32" width="64" height="64" viewBox="0 0 80 80" fill="none">
                <ellipse cx="40" cy="52" rx="26" ry="9" fill="#d8cebe" stroke="#1b1917" strokeWidth="2.2" />
                <ellipse cx="32" cy="40" rx="13" ry="9" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
                <ellipse cx="50" cy="36" rx="13" ry="9" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
              </svg>
            </g>
          </g>

          {/* Bursting Drink Cup */}
          <g transform="translate(1048, 224)" className="hidden lg:block">
            <g className="burst-float-1" style={{ animationDelay: '1.4s' }}>
              <svg x="-30" y="-30" width="60" height="60" viewBox="0 0 80 80" fill="none">
                <line x1="48" y1="6" x2="40" y2="28" stroke="#1e5e39" strokeWidth="4" strokeLinecap="round" />
                <polygon points="22,26 58,26 52,70 28,70" fill="#ffd154" stroke="#1b1917" strokeWidth="2.5" />
                <rect x="18" y="20" width="44" height="8" rx="4" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
              </svg>
            </g>
          </g>

          {/* Floating Burger (Left upper edge for balance) */}
          <g transform="translate(64, 240)">
            <g className="burst-float-1" style={{ animationDelay: '0.3s' }}>
              <svg x="-36" y="-36" width="72" height="72" viewBox="0 0 90 80" fill="none">
                <rect x="12" y="52" width="66" height="14" rx="7" fill="#d99432" stroke="#1b1917" strokeWidth="2.5" />
                <rect x="10" y="40" width="70" height="12" rx="6" fill="#63331c" stroke="#1b1917" strokeWidth="2.4" />
                <path d="M12 36 Q26 28 45 36 T78 36" stroke="#3aa862" strokeWidth="6" strokeLinecap="round" />
                <path d="M10 32 C10 10 80 10 80 32 Z" fill="#e6a33e" stroke="#1b1917" strokeWidth="2.5" />
              </svg>
            </g>
          </g>

          {/* Floating Tomato (Left edge) */}
          <g transform="translate(106, 376)" className="hidden sm:block">
            <g className="burst-float-2" style={{ animationDelay: '0.9s' }}>
              <circle cx="0" cy="0" r="18" fill="#d92c24" stroke="#5b120f" strokeWidth="2.4" />
              <circle cx="-5" cy="-5" r="4" fill="#ffafa8" opacity="0.7" />
              <path d="M0 -18 L-4 -26 M0 -18 L5 -25" stroke="#2e7d47" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          </g>
        </g>

        {/* Soft Distant Horizon */}
        <g fill="var(--hs-ground)" opacity="0.5">
          <rect x="0" y="486" width="1280" height="190" />
          <rect x="46" y="418" width="76" height="72" rx="6" />
          <rect x="150" y="384" width="88" height="106" rx="6" />
          <rect x="780" y="396" width="92" height="94" rx="6" />
          <rect x="910" y="420" width="72" height="70" rx="6" />
        </g>

        {/* ── LOWER LAYER: Full-screen Street Story + Continuous Rider ── */}
        <rect x="0" y="616" width="1280" height="28" fill="var(--hs-ground)" stroke="#1b1917" strokeWidth="1.5" opacity="0.92" />
        <rect x="0" y="640" width="1280" height="120" fill="var(--hs-road)" />
        <line x1="0" y1="698" x2="1280" y2="698" stroke="#f7f1e5" strokeWidth="4" strokeDasharray="34 26" opacity="0.65" />

        {/* 1. Phone Order */}
        <g transform="translate(88, 494)">
          <rect x="0" y="0" width="68" height="126" rx="12" fill="#1b1917" stroke="#f7f1e5" strokeWidth="2.4" />
          <rect x="8" y="14" width="52" height="90" rx="5" fill="#fffaf0" />
          <g className="lk-phone-glow" style={{ transformOrigin: '34px 58px' }}>
            <rect x="14" y="26" width="40" height="14" rx="3" fill="#1e5e39" opacity="0.9" />
            <rect x="14" y="48" width="32" height="8" rx="2" fill="#c98521" />
            <rect x="14" y="66" width="40" height="20" rx="4" fill="#b8291e" />
          </g>
        </g>

        {/* 2. Kitchen Storefront */}
        <g transform="translate(476, 466)">
          <rect x="0" y="34" width="290" height="120" rx="8" fill="#efe2ca" stroke="#1b1917" strokeWidth="2.8" />
          <path d="M-10 42 L16 10 L274 10 L300 42 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.6" />
          <rect x="26" y="62" width="130" height="58" rx="5" fill="#ffbe4f" style={{ opacity: 'var(--hs-window-op)' }} stroke="#1b1917" strokeWidth="2.2" />
          <ellipse cx="91" cy="91" rx="70" ry="34" fill="url(#hsGlowV2)" style={{ opacity: 'var(--hs-night-op)' }} />
          <path className="lk-steam" d="M78 56 Q86 38 78 22" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" opacity="0.72" />
          <rect x="188" y="66" width="66" height="88" rx="4" fill="#8f5829" stroke="#1b1917" strokeWidth="2.2" />
        </g>

        {/* 3. Doorstep */}
        <g transform="translate(966, 460)">
          <path d="M-14 54 L104 8 L222 54 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.8" />
          <rect x="0" y="54" width="208" height="110" rx="6" fill="#f5ebda" stroke="#1b1917" strokeWidth="2.8" />
          <rect x="24" y="80" width="52" height="38" rx="4" fill="#ffd970" style={{ opacity: 'var(--hs-window-op)' }} stroke="#1b1917" strokeWidth="2" />
          <rect x="116" y="76" width="58" height="88" rx="4" fill="#a66509" stroke="#1b1917" strokeWidth="2.2" />
        </g>

        {/* Continuous Delivery Scooter */}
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
