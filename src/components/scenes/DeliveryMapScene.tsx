'use client';

import { useEffect, useState } from 'react';
import { PageBackdrop } from '@/components/scenes/PageBackdrop';

export type OrderMapStatus =
  | 'IDLE'
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

/**
 * Orders-only full-screen illustrated city delivery map backdrop.
 * Reacts to the real active order state: ticket at kitchen, packing bag,
 * rider gliding smoothly along the road with spinning wheels, and cloche at door.
 */
export function DeliveryMapScene({
  status,
}: {
  status: OrderMapStatus;
  etaMinutes?: number | null;
}) {
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const activeRoute =
    status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED' || status === 'IDLE';

  return (
    <PageBackdrop scene="orders-map" className="bg-[var(--paper)]">
      <svg
        viewBox={isPhone ? '110 180 1060 480' : '0 0 1280 760'}
        preserveAspectRatio={isPhone ? 'xMidYMax meet' : 'xMidYMid slice'}
        className="h-full w-full"
        data-status={status}
        fill="none"
      >
        <defs>
          <linearGradient id="dmGround" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--paper)" />
            <stop offset="100%" stopColor="var(--border)" stopOpacity="0.32" />
          </linearGradient>
          <linearGradient id="dmWater" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#6ea8bd" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#3e788f" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="dmSteel" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0%" stopColor="#8f8980" />
            <stop offset="45%" stopColor="#f5f0e8" />
            <stop offset="100%" stopColor="#777168" />
          </linearGradient>
          <filter id="dmShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#18120c" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* City Map Base */}
        <rect width="1280" height="760" fill="url(#dmGround)" />

        {/* Soft Winding River & Lush Park Patches */}
        <path
          d="M-20 620 Q280 510 580 590 T1320 530 L1320 760 L-20 760 Z"
          fill="url(#dmWater)"
        />
        <ellipse cx="1030" cy="186" rx="200" ry="110" fill="var(--leaf)" opacity="0.14" />
        <ellipse cx="260" cy="520" rx="180" ry="88" fill="var(--leaf)" opacity="0.12" />

        {/* Subtle Park Trees */}
        {[
          [940, 174, 18],
          [982, 162, 22],
          [1024, 188, 16],
          [1102, 176, 20],
          [214, 512, 17],
          [258, 496, 22],
          [308, 520, 16],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="var(--leaf)" opacity="0.22" />
        ))}

        {/* Soft City Blocks */}
        <g fill="var(--border)" opacity="0.34">
          <rect x="64" y="96" width="190" height="120" rx="20" />
          <rect x="304" y="72" width="230" height="110" rx="20" />
          <rect x="592" y="90" width="210" height="130" rx="20" />
          <rect x="858" y="84" width="180" height="118" rx="20" />
          <rect x="1084" y="102" width="144" height="140" rx="20" />
          <rect x="92" y="424" width="216" height="124" rx="20" />
          <rect x="364" y="468" width="230" height="118" rx="20" />
          <rect x="676" y="444" width="224" height="124" rx="20" />
          <rect x="960" y="438" width="248" height="136" rx="20" />
        </g>

        {/* Main City Avenues */}
        <g stroke="var(--paper-elevated)" strokeWidth="26" opacity="0.88">
          <line x1="0" y1="306" x2="1280" y2="306" />
          <line x1="278" y1="0" x2="278" y2="760" />
          <line x1="828" y1="0" x2="828" y2="760" />
        </g>
        <g stroke="var(--border)" strokeWidth="2" strokeDasharray="14 14" opacity="0.55">
          <line x1="0" y1="306" x2="1280" y2="306" />
          <line x1="278" y1="0" x2="278" y2="760" />
        </g>

        {/* Highlighted Delivery Corridor */}
        <path
          d="M196 368 Q430 190 640 340 T1068 352"
          stroke="var(--border)"
          strokeWidth="18"
          strokeLinecap="round"
          fill="none"
          opacity="0.65"
        />
        <path
          d="M196 368 Q430 190 640 340 T1068 352"
          stroke={activeRoute ? 'var(--leaf)' : 'var(--turmeric)'}
          strokeWidth="6"
          strokeDasharray="16 14"
          strokeLinecap="round"
          fill="none"
          opacity="0.92"
        />

        {/* ── Restaurant Kitchen Pin (Left) ── */}
        <g transform="translate(128, 286)" filter="url(#dmShadow)">
          <ellipse cx="66" cy="112" rx="46" ry="12" fill="#18120c" opacity="0.16" />
          <rect x="20" y="42" width="92" height="66" rx="12" fill="var(--paper-elevated)" />
          <path d="M10 46 L28 16 L104 16 L122 46 Z" fill="#b8291e" />
          <rect x="28" y="54" width="38" height="28" rx="4" fill="#ffcf70" opacity="0.72" />
          <rect x="74" y="70" width="24" height="38" rx="4" fill="#a66509" />
          <text x="66" y="138" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
            KITCHEN
          </text>

          {status === 'PLACED' && (
            <g transform="translate(96, -18)">
              <g className="lk-ticket-clip">
                <rect x="0" y="0" width="44" height="52" rx="5" fill="#fffaf0" stroke="#d8cebe" strokeWidth="1.8" strokeDasharray="4 3" />
                <rect x="8" y="12" width="28" height="5" rx="1.5" fill="#1e5e39" />
                <rect x="8" y="23" width="22" height="4" rx="1.5" fill="#b8291e" />
                <rect x="8" y="34" width="28" height="5" rx="1.5" fill="#c98521" />
              </g>
            </g>
          )}

          {(status === 'ACCEPTED' || status === 'PREPARING') && (
            <g transform="translate(106, 26)">
              <g className="ap-breathe-a">
                <rect x="0" y="14" width="46" height="44" rx="7" fill="#d7a056" />
                <path d="M14 14 C14 2 32 2 32 14" stroke="#6b4423" strokeWidth="3.5" fill="none" />
                {status === 'ACCEPTED' ? (
                  <path d="M14 36 L22 44 L34 28" stroke="#1e5e39" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path className="ap-steam-curl" d="M23 8 Q28 -10 23 -24" stroke="var(--ink-muted)" strokeWidth="3.2" strokeLinecap="round" />
                )}
              </g>
            </g>
          )}
        </g>

        {/* ── Moving Rider Scooter Along the Route (Spinning Wheels!) ── */}
        {(status === 'OUT_FOR_DELIVERY' || status === 'IDLE') && (
          <g transform="translate(244, 304)" filter="url(#dmShadow)">
            <g className="map-rider-cruise">
              <polygon points="74,18 164,-2 164,42" fill="#ffe18c" opacity="0.38" />
              <g className="ap-rider-bounce">
                <rect x="0" y="-4" width="32" height="26" rx="5" fill="#b8291e" />
                <rect x="6" y="4" width="20" height="3" rx="1.5" fill="#fffaf0" opacity="0.7" />
                <circle cx="46" cy="-8" r="10" fill="#f2b959" />
                <path d="M48 -11 L56 -10 L55 -4 L48 -4 Z" fill="#231c18" />
                <path d="M36 4 L54 4 L58 24 L36 24 Z" fill="#1e5e39" />
                <path d="M20 32 L66 32 L76 16" stroke="#f2b959" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
              </g>
              <g transform="translate(24, 40)">
                <g className="ap-wheel">
                  <circle r="11" fill="#1f1b18" />
                  <circle r="6" fill="#e6dfd5" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#524b42" strokeWidth="1.6" />
                </g>
              </g>
              <g transform="translate(70, 40)">
                <g className="ap-wheel">
                  <circle r="11" fill="#1f1b18" />
                  <circle r="6" fill="#e6dfd5" />
                  <line x1="-6" y1="0" x2="6" y2="0" stroke="#524b42" strokeWidth="1.6" />
                </g>
              </g>
            </g>
          </g>
        )}

        {/* ── Customer Door Pin (Right) ── */}
        <g transform="translate(1010, 276)" filter="url(#dmShadow)">
          <ellipse cx="64" cy="118" rx="46" ry="12" fill="#18120c" opacity="0.16" />
          <path d="M14 54 L64 12 L114 54 Z" fill="var(--leaf)" />
          <rect x="26" y="54" width="76" height="60" rx="10" fill="var(--paper-elevated)" />
          <rect x="50" y="76" width="28" height="38" rx="4" fill="#a66509" />
          <circle cx="71" cy="96" r="2.8" fill="#ffe18c" />
          <text x="64" y="144" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
            YOUR DOOR
          </text>

          {status === 'DELIVERED' && (
            <g transform="translate(-62, 56)">
              <ellipse cx="38" cy="52" rx="34" ry="9" fill="url(#dmSteel)" />
              <g className="lk-cloche-lift">
                <path d="M10 46 C10 10 66 10 66 46 Z" fill="url(#dmSteel)" />
                <circle cx="38" cy="6" r="6" fill="#c98521" />
              </g>
              <path className="lk-wave" d="M84 -8 Q98 4 84 16" stroke="#b8291e" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </g>
      </svg>
    </PageBackdrop>
  );
}
