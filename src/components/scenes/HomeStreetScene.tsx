'use client';

import { useEffect, useState } from 'react';
import { PageBackdrop } from '@/components/scenes/PageBackdrop';

/**
 * Home dual-layer full-screen illustrated backdrop:
 * - Upper layer: kraft delivery bag bursting with soft-shaded Indian dishes
 *   (dosa, biryani handi, noodles, samosa, idli, mango drink, burger, tomato)
 *   drifting at staggered depth speeds with subtle scroll parallax + paper plane.
 * - Lower layer: day/night city street story (phone order → warm kitchen → doorstep)
 *   with an articulated delivery rider whose spinning spoked wheels track the road.
 * - Dedicated lighter phone composition keeps text and buttons completely unobstructed.
 */
export function HomeStreetScene() {
  const [parallaxY, setParallaxY] = useState(0);
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    const onScroll = () => {
      setParallaxY(Math.min(48, Math.max(0, window.scrollY * 0.08)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return (
    <PageBackdrop scene="home-street" className="home-street-bg">
      <svg
        viewBox={isPhone ? '0 0 420 820' : '0 0 1280 760'}
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="hsSkyV3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--hs-sky-top)" />
            <stop offset="100%" stopColor="var(--hs-sky-bot)" />
          </linearGradient>
          <radialGradient id="hsSunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#ffe599" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#ffe599" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hsWindowGlow" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#ffca5c" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#ffca5c" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="hsKraftBag" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e6b174" />
            <stop offset="60%" stopColor="#c88d4e" />
            <stop offset="100%" stopColor="#9e672e" />
          </linearGradient>
          <linearGradient id="hsDosa" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3bc59" />
            <stop offset="65%" stopColor="#c97e21" />
            <stop offset="100%" stopColor="#965611" />
          </linearGradient>
          <linearGradient id="hsCopper" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0%" stopColor="#77321a" />
            <stop offset="40%" stopColor="#df7f4e" />
            <stop offset="100%" stopColor="#612512" />
          </linearGradient>
          <linearGradient id="hsRoad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#46403b" />
            <stop offset="100%" stopColor="#26221f" />
          </linearGradient>
          <filter id="hsShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#18120c" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Full-screen Day / Night Sky */}
        <rect width={isPhone ? 420 : 1280} height={isPhone ? 820 : 760} fill="url(#hsSkyV3)" />

        {/* Day sun & soft clouds */}
        <g style={{ opacity: 'var(--hs-day-op)' }}>
          <circle cx={isPhone ? 74 : 156} cy={isPhone ? 108 : 126} r="72" fill="url(#hsSunGlow)" />
          <circle cx={isPhone ? 74 : 156} cy={isPhone ? 108 : 126} r={isPhone ? 24 : 32} fill="#ffd566" />
          <g fill="#fffdf8" opacity="0.72" className="lk-drift-a scene-desktop-only">
            <ellipse cx="390" cy="120" rx="52" ry="16" />
            <ellipse cx="428" cy="112" rx="30" ry="12" />
            <ellipse cx="760" cy="96" rx="46" ry="14" />
          </g>
        </g>

        {/* Night crescent moon & stars */}
        <g style={{ opacity: 'var(--hs-night-op)' }}>
          <circle cx={isPhone ? 74 : 156} cy={isPhone ? 108 : 126} r="54" fill="#ffe9a6" opacity="0.14" />
          <circle cx={isPhone ? 74 : 156} cy={isPhone ? 108 : 126} r={isPhone ? 22 : 28} fill="#fce8a4" />
          <circle cx={isPhone ? 84 : 168} cy={isPhone ? 100 : 116} r={isPhone ? 18 : 24} fill="var(--hs-sky-top)" />
          <g fill="#fff6d0">
            <circle cx="290" cy="86" r="2.2" opacity="0.85" />
            <circle cx="480" cy="112" r="1.8" opacity="0.7" />
            <circle cx="670" cy="76" r="2.4" opacity="0.85" />
            <circle cx="880" cy="96" r="1.8" opacity="0.75" />
            <circle cx="1090" cy="82" r="2.2" opacity="0.8" />
          </g>
        </g>

        {isPhone ? (
          /* ── Dedicated Clean Phone Composition ── */
          <>
            {/* Soft distant silhouettes */}
            <g fill="var(--hs-ground)" opacity="0.48">
              <rect x="0" y="590" width="420" height="170" />
              <rect x="18" y="520" width="66" height="72" rx="6" />
              <rect x="110" y="486" width="84" height="106" rx="6" />
              <rect x="260" y="510" width="76" height="82" rx="6" />
              <rect x="348" y="492" width="64" height="100" rx="6" />
            </g>

            {/* Subtle edge food accents keeping center text clear */}
            <g transform="translate(352, 134)" filter="url(#hsShadow)">
              <g className="ap-soft-float">
                <path d="M-24 6 C-24 24 -12 30 0 30 C12 30 24 24 24 6 Z" fill="#b8291e" />
                <path d="M-18 5 Q-8 -6 0 6 T18 4" stroke="#f2b959" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            </g>
            <g transform="translate(362, 472)" filter="url(#hsShadow)">
              <g className="ap-soft-float-b">
                <ellipse cx="0" cy="8" rx="22" ry="8" fill="#235c3a" />
                <path d="M-20 4 L16 -14 L22 -4 L-14 12 Z" fill="url(#hsDosa)" />
              </g>
            </g>

            {/* Phone Road & Smooth Rider */}
            <rect x="0" y="692" width="420" height="22" fill="var(--hs-ground)" opacity="0.92" />
            <rect x="0" y="712" width="420" height="108" fill="url(#hsRoad)" />
            <line x1="0" y1="756" x2="420" y2="756" stroke="#f7f1e5" strokeWidth="3.5" strokeDasharray="24 18" opacity="0.5" />
            <g transform="translate(150, 668)">
              <g className="ap-rider-bounce">
                <polygon points="74,22 150,6 150,42" fill="#ffe599" style={{ opacity: 'var(--hs-beam-op)' }} />
                <rect x="0" y="2" width="28" height="24" rx="4" fill="#b8291e" />
                <circle cx="42" cy="-2" r="9" fill="#f2b959" />
                <path d="M35 8 L50 8 L54 26 L34 26 Z" fill="#1e5e39" />
                <path d="M18 36 L68 36 L76 20" stroke="#f2b959" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g transform="translate(20, 42)">
                <g className="ap-wheel">
                  <circle r="10" fill="#1f1b18" />
                  <circle r="5" fill="#e6dfd5" />
                  <line x1="-5" y1="0" x2="5" y2="0" stroke="#524b42" strokeWidth="1.5" />
                </g>
              </g>
              <g transform="translate(66, 42)">
                <g className="ap-wheel">
                  <circle r="10" fill="#1f1b18" />
                  <circle r="5" fill="#e6dfd5" />
                  <line x1="-5" y1="0" x2="5" y2="0" stroke="#524b42" strokeWidth="1.5" />
                </g>
              </g>
            </g>
          </>
        ) : (
          /* ── Full Desktop / Tablet Dual-Layer Composition ── */
          <>
            {/* Dashed flight path & gliding paper plane */}
            <g style={{ transform: `translate3d(0, ${-parallaxY * 0.45}px, 0)` }}>
              <path
                d="M-20 264 Q320 96 680 186 T1320 112"
                stroke="var(--ink-muted)"
                strokeWidth="2"
                strokeDasharray="9 9"
                opacity="0.28"
                fill="none"
              />
              <g transform="translate(0, 184)">
                <g className="plane-fly">
                  <polygon points="0,12 46,0 26,26 19,16" fill="#fffaf0" opacity="0.96" />
                  <polygon points="46,0 19,16 26,26" fill="#e2d7c5" opacity="0.9" />
                  <line x1="46" y1="0" x2="19" y2="16" stroke="#b8291e" strokeWidth="1.5" opacity="0.85" />
                </g>
              </g>
            </g>

            {/* Upper Burst Layer anchored right & left edges (keeps center hero readable) */}
            <g style={{ transform: `translate3d(0, ${-parallaxY}px, 0)` }} filter="url(#hsShadow)">
              {/* Kraft Delivery Bag */}
              <g transform="translate(1062, 258)">
                <path d="M26 24 C26 -8 96 -8 96 24" stroke="#6b4423" strokeWidth="6.5" fill="none" strokeLinecap="round" />
                <polygon points="0,24 122,24 136,162 -14,162" fill="url(#hsKraftBag)" />
                <polygon points="0,24 22,162 -14,162" fill="#8f5b28" opacity="0.24" />
                <path d="M24 54 H98" stroke="#b8291e" strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
                <circle cx="61" cy="100" r="22" fill="#b8291e" />
                <path d="M51 100 L58 107 L72 92" stroke="#fffaf0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>

              {/* Soft-shaded Dosa */}
              <g transform="translate(966, 134)">
                <g className="ap-soft-float">
                  <ellipse cx="0" cy="14" rx="34" ry="12" fill="#1f5e39" opacity="0.92" />
                  <path d="M-32 8 L24 -22 L32 -4 L-22 18 Z" fill="url(#hsDosa)" />
                  <circle cx="-18" cy="-16" r="7" fill="#fffaf0" />
                  <circle cx="-6" cy="-20" r="5" fill="#b8291e" opacity="0.85" />
                </g>
              </g>

              {/* Noodles Bowl */}
              <g transform="translate(1168, 128)">
                <g className="ap-soft-float-b">
                  <path d="M-28 2 C-28 24 -14 32 0 32 C14 32 28 24 28 2 Z" fill="#b8291e" />
                  <ellipse cx="0" cy="2" rx="28" ry="8" fill="#631b15" />
                  <path d="M-20 0 Q-10 -14 0 2 T20 0" stroke="#f2b959" strokeWidth="5" strokeLinecap="round" />
                  <line x1="-18" y1="-22" x2="18" y2="-4" stroke="#6b4423" strokeWidth="3.2" strokeLinecap="round" />
                  <line x1="-8" y1="-26" x2="22" y2="-8" stroke="#8a5a32" strokeWidth="3" strokeLinecap="round" />
                </g>
              </g>

              {/* Copper Biryani Handi */}
              <g transform="translate(1206, 298)">
                <g className="ap-soft-float-c">
                  <path d="M-26 6 C-26 26 -14 32 0 32 C14 32 26 26 26 6 Z" fill="url(#hsCopper)" />
                  <ellipse cx="0" cy="6" rx="26" ry="8" fill="#f2b959" />
                  <path className="ap-steam-curl" d="M-6 -4 Q2 -18 -6 -32" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
                </g>
              </g>

              {/* Crispy Samosa */}
              <g transform="translate(954, 304)">
                <g className="ap-soft-float-b">
                  <polygon points="0,-24 30,22 -30,22" fill="url(#hsDosa)" />
                  <polygon points="0,-24 30,22 2,22" fill="#965611" opacity="0.22" />
                </g>
              </g>

              {/* Idli Plate */}
              <g transform="translate(1078, 92)">
                <g className="ap-soft-float">
                  <ellipse cx="0" cy="12" rx="28" ry="9" fill="#dfd5c5" />
                  <ellipse cx="-10" cy="0" rx="14" ry="9" fill="#fffdf8" />
                  <ellipse cx="10" cy="-3" rx="14" ry="9" fill="#fffdf8" />
                </g>
              </g>

              {/* Mango Lassi */}
              <g transform="translate(1042, 224)">
                <g className="ap-soft-float-c">
                  <line x1="10" y1="-26" x2="2" y2="-4" stroke="#1e5e39" strokeWidth="3.5" strokeLinecap="round" />
                  <polygon points="-16,-8 16,-8 12,30 -12,30" fill="#f5b83d" />
                  <rect x="-20" y="-13" width="40" height="7" rx="3.5" fill="#fffaf0" />
                </g>
              </g>

              {/* Layered Burger (Left edge balance) */}
              <g transform="translate(68, 240)">
                <g className="ap-soft-float">
                  <rect x="-32" y="12" width="64" height="12" rx="6" fill="#d99432" />
                  <rect x="-34" y="1" width="68" height="11" rx="5.5" fill="#5e301a" />
                  <path d="M-32 -2 Q-16 -10 0 -2 T32 -2" stroke="#3aa862" strokeWidth="5.5" strokeLinecap="round" />
                  <path d="M-34 -6 C-34 -26 34 -26 34 -6 Z" fill="url(#hsDosa)" />
                  <circle cx="-12" cy="-16" r="1.8" fill="#fffaf0" opacity="0.8" />
                  <circle cx="8" cy="-18" r="1.8" fill="#fffaf0" opacity="0.8" />
                </g>
              </g>

              {/* Glossy Tomato */}
              <g transform="translate(104, 376)">
                <g className="ap-soft-float-b">
                  <circle cx="0" cy="0" r="17" fill="#cf3026" />
                  <ellipse cx="-5" cy="-5" rx="5" ry="3.5" fill="#ffbbb5" opacity="0.65" />
                  <path d="M0 -17 L-5 -24 M0 -17 L6 -23" stroke="#2e7d47" strokeWidth="2.8" strokeLinecap="round" />
                </g>
              </g>
            </g>

            {/* Distant Skyline Silhouettes */}
            <g fill="var(--hs-ground)" opacity="0.46">
              <rect x="0" y="486" width="1280" height="190" />
              <rect x="46" y="418" width="76" height="72" rx="6" />
              <rect x="150" y="384" width="88" height="106" rx="6" />
              <rect x="780" y="396" width="92" height="94" rx="6" />
              <rect x="910" y="420" width="72" height="70" rx="6" />
            </g>

            {/* Sidewalk & Asphalt Road */}
            <rect x="0" y="616" width="1280" height="28" fill="var(--hs-ground)" opacity="0.94" />
            <rect x="0" y="640" width="1280" height="120" fill="url(#hsRoad)" />
            <line x1="0" y1="698" x2="1280" y2="698" stroke="#f7f1e5" strokeWidth="3.5" strokeDasharray="34 26" opacity="0.52" />

            {/* 1. Smartphone Order Point */}
            <g transform="translate(92, 496)" filter="url(#hsShadow)">
              <rect x="0" y="0" width="66" height="124" rx="12" fill="#231f1c" />
              <rect x="7" y="13" width="52" height="92" rx="6" fill="#fffaf0" />
              <g className="lk-phone-glow" style={{ transformOrigin: '33px 59px' }}>
                <rect x="13" y="25" width="40" height="14" rx="3" fill="#1e5e39" opacity="0.9" />
                <rect x="13" y="47" width="32" height="8" rx="2" fill="#d69632" />
                <rect x="13" y="66" width="40" height="22" rx="4" fill="#b8291e" />
              </g>
            </g>

            {/* 2. Cozy Kitchen Storefront */}
            <g transform="translate(476, 466)" filter="url(#hsShadow)">
              <rect x="0" y="34" width="290" height="120" rx="8" fill="#f0e3cc" />
              <path d="M-12 42 L16 10 L274 10 L302 42 Z" fill="#b8291e" />
              <rect x="26" y="62" width="130" height="58" rx="6" fill="#ffbe4f" style={{ opacity: 'var(--hs-window-op)' }} />
              <ellipse cx="91" cy="91" rx="76" ry="38" fill="url(#hsWindowGlow)" style={{ opacity: 'var(--hs-night-op)' }} />
              <path className="ap-steam-curl" d="M78 52 Q88 32 78 14" stroke="#fffaf0" strokeWidth="4" strokeLinecap="round" opacity="0.6" />
              <rect x="188" y="66" width="66" height="88" rx="5" fill="#8f5829" />
              <circle cx="240" cy="112" r="4" fill="#f2b959" />
            </g>

            {/* 3. Customer Doorstep Home */}
            <g transform="translate(966, 460)" filter="url(#hsShadow)">
              <path d="M-14 54 L104 8 L222 54 Z" fill="#1e5e39" />
              <rect x="0" y="54" width="208" height="110" rx="6" fill="#f5ebda" />
              <rect x="24" y="80" width="52" height="38" rx="5" fill="#ffd970" style={{ opacity: 'var(--hs-window-op)' }} />
              <rect x="116" y="76" width="58" height="88" rx="5" fill="#a66509" />
              <circle cx="160" cy="122" r="3.8" fill="#ffe18c" />
            </g>

            {/* Continuous Delivery Rider (Spinning Spoked Wheels on Road y=640!) */}
            <g transform="translate(0, 608)">
              <g className="hs-rider-loop">
                <polygon points="88,26 206,0 206,52" fill="#ffe18c" style={{ opacity: 'var(--hs-beam-op)' }} />
                <g className="ap-rider-bounce">
                  <rect x="0" y="4" width="34" height="28" rx="5" fill="#b8291e" />
                  <rect x="6" y="12" width="22" height="3" rx="1.5" fill="#fffaf0" opacity="0.7" />
                  <circle cx="50" cy="-4" r="10.5" fill="#f2b959" />
                  <path d="M52 -7 L60 -6 L59 0 L52 0 Z" fill="#231c18" />
                  <path d="M40 8 L59 8 L64 28 L38 28 Z" fill="#1e5e39" />
                  <path d="M22 40 L78 40 L88 22" stroke="#f2b959" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
                </g>
                <g transform="translate(24, 48)">
                  <g className="ap-wheel">
                    <circle r="12" fill="#1d1a18" />
                    <circle r="6.5" fill="#e6dfd5" />
                    <line x1="-6.5" y1="0" x2="6.5" y2="0" stroke="#524b42" strokeWidth="1.6" />
                    <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="#524b42" strokeWidth="1.6" />
                  </g>
                </g>
                <g transform="translate(78, 48)">
                  <g className="ap-wheel">
                    <circle r="12" fill="#1d1a18" />
                    <circle r="6.5" fill="#e6dfd5" />
                    <line x1="-6.5" y1="0" x2="6.5" y2="0" stroke="#524b42" strokeWidth="1.6" />
                    <line x1="0" y1="-6.5" x2="0" y2="6.5" stroke="#524b42" strokeWidth="1.6" />
                  </g>
                </g>
              </g>
            </g>
          </>
        )}
      </svg>
    </PageBackdrop>
  );
}
