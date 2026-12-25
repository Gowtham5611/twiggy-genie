'use client';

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
 * Orders-only full-screen city delivery map backdrop.
 * Reacts to the real active order state (ticket at restaurant, packing bag,
 * rider driving continuously along the route, doorbell & cloche at door).
 */
export function DeliveryMapScene({
  status,
}: {
  status: OrderMapStatus;
  etaMinutes?: number | null;
}) {
  const activeRoute =
    status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED' || status === 'IDLE';

  return (
    <PageBackdrop scene="orders-map" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        data-status={status}
        fill="none"
      >
        {/* City Map Base & Soft Parks */}
        <rect width="1280" height="760" fill="var(--paper)" />
        <path
          d="M0 530 Q300 410 610 510 T1280 460 L1280 760 L0 760 Z"
          fill="var(--leaf)"
          opacity="0.16"
        />
        <ellipse cx="1040" cy="180" rx="190" ry="110" fill="var(--leaf)" opacity="0.11" />

        {/* City Blocks */}
        <g fill="var(--border)" opacity="0.45">
          <rect x="64" y="96" width="190" height="120" rx="18" />
          <rect x="304" y="72" width="230" height="110" rx="18" />
          <rect x="592" y="90" width="210" height="130" rx="18" />
          <rect x="858" y="84" width="180" height="118" rx="18" />
          <rect x="1084" y="102" width="144" height="140" rx="18" />
          <rect x="92" y="424" width="216" height="124" rx="18" />
          <rect x="364" y="468" width="230" height="118" rx="18" />
          <rect x="676" y="444" width="224" height="124" rx="18" />
          <rect x="960" y="438" width="248" height="136" rx="18" />
        </g>

        {/* Main City Roads */}
        <g stroke="var(--paper-elevated)" strokeWidth="28" opacity="0.88">
          <line x1="0" y1="306" x2="1280" y2="306" />
          <line x1="278" y1="0" x2="278" y2="760" />
          <line x1="828" y1="0" x2="828" y2="760" />
        </g>
        <g stroke="var(--border)" strokeWidth="2" strokeDasharray="14 14" opacity="0.6">
          <line x1="0" y1="306" x2="1280" y2="306" />
          <line x1="278" y1="0" x2="278" y2="760" />
        </g>

        {/* Curved Delivery Route spanning full viewport */}
        <path
          d="M196 368 Q430 190 640 340 T1068 352"
          stroke="var(--border)"
          strokeWidth="16"
          strokeLinecap="round"
          fill="none"
          opacity="0.7"
        />
        <path
          d="M196 368 Q430 190 640 340 T1068 352"
          stroke={activeRoute ? 'var(--leaf)' : 'var(--turmeric)'}
          strokeWidth="6"
          strokeDasharray="16 14"
          strokeLinecap="round"
          fill="none"
        />

        {/* ── Restaurant Kitchen Pin (Left) ── */}
        <g transform="translate(128, 286)">
          <ellipse cx="66" cy="112" rx="44" ry="12" fill="#000" opacity="0.14" />
          <rect x="20" y="42" width="92" height="66" rx="10" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="3" />
          <path d="M12 46 L30 16 L102 16 L120 46 Z" fill="var(--chilli)" stroke="var(--ink)" strokeWidth="2.8" />
          <rect x="52" y="72" width="28" height="36" rx="4" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="2" />
          <text x="66" y="138" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
            KITCHEN
          </text>

          {status === 'PLACED' && (
            <g transform="translate(96, -18)">
              <g className="lk-ticket-clip">
                <rect x="0" y="0" width="44" height="52" rx="4" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" strokeDasharray="4 3" />
                <rect x="8" y="12" width="28" height="5" rx="1" fill="#1e5e39" />
                <rect x="8" y="23" width="22" height="4" rx="1" fill="#b8291e" />
                <rect x="8" y="34" width="28" height="5" rx="1" fill="#c98521" />
              </g>
            </g>
          )}

          {(status === 'ACCEPTED' || status === 'PREPARING') && (
            <g transform="translate(106, 26)">
              <g className="lk-bob">
                <rect x="0" y="14" width="46" height="44" rx="6" fill="#d7a056" stroke="#1b1917" strokeWidth="2.4" />
                <path d="M14 14 C14 2 32 2 32 14" stroke="#1b1917" strokeWidth="2.4" fill="none" />
                {status === 'ACCEPTED' ? (
                  <path d="M14 36 L22 44 L34 28" stroke="#1e5e39" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path className="lk-steam" d="M23 8 Q28 -8 23 -20" stroke="var(--ink-muted)" strokeWidth="3" strokeLinecap="round" />
                )}
              </g>
            </g>
          )}
        </g>

        {/* ── Moving Rider Scooter Along the Route ── */}
        {(status === 'OUT_FOR_DELIVERY' || status === 'IDLE') && (
          <g transform="translate(244, 304)">
            <g className="map-rider-cruise">
              <polygon points="74,18 148,0 148,40" fill="#ffe18c" opacity="0.45" />
              <rect x="0" y="-4" width="32" height="26" rx="4" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
              <circle cx="44" cy="-8" r="10" fill="#f2b959" stroke="#1b1917" strokeWidth="2" />
              <path d="M20 34 L66 34 L76 16" stroke="#1b1917" strokeWidth="4" strokeLinecap="round" />
              <circle cx="24" cy="40" r="11" fill="#fffaf0" stroke="#1b1917" strokeWidth="3" />
              <circle cx="70" cy="40" r="11" fill="#fffaf0" stroke="#1b1917" strokeWidth="3" />
            </g>
          </g>
        )}

        {/* ── Customer Door Pin (Right) ── */}
        <g transform="translate(1010, 276)">
          <ellipse cx="64" cy="118" rx="44" ry="12" fill="#000" opacity="0.14" />
          <path d="M16 54 L64 12 L112 54 Z" fill="var(--leaf)" stroke="var(--ink)" strokeWidth="2.8" />
          <rect x="26" y="54" width="76" height="60" rx="8" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="3" />
          <rect x="50" y="76" width="28" height="38" rx="3" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="2" />
          <text x="64" y="144" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
            YOUR DOOR
          </text>

          {status === 'DELIVERED' && (
            <g transform="translate(-62, 56)">
              <ellipse cx="38" cy="52" rx="34" ry="9" fill="#d8d1c7" stroke="#1b1917" strokeWidth="2.2" />
              <g className="lk-cloche-lift">
                <path d="M10 46 C10 10 66 10 66 46 Z" fill="#e8e2d8" stroke="#1b1917" strokeWidth="2.4" />
                <circle cx="38" cy="6" r="6" fill="#c98521" stroke="#1b1917" strokeWidth="1.8" />
              </g>
              <path className="lk-wave" d="M84 -8 Q98 4 84 16" stroke="#b8291e" strokeWidth="3" strokeLinecap="round" />
            </g>
          )}
        </g>
      </svg>
    </PageBackdrop>
  );
}
