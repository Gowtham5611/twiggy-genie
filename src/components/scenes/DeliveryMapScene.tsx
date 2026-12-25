'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

export type OrderMapStatus =
  | 'IDLE'
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

const MAP_META: Record<OrderMapStatus, { badge: string; title: string; caption: string }> = {
  IDLE: {
    badge: 'Map ready',
    title: 'Your City Delivery Route',
    caption: 'Place an order to watch the rider travel from restaurant to your doorstep.',
  },
  PLACED: {
    badge: 'Placed',
    title: 'Ticket Received at Restaurant',
    caption: 'Your kitchen ticket is clipped at the restaurant pin.',
  },
  ACCEPTED: {
    badge: 'Accepted',
    title: 'Packing Your Safe Order',
    caption: 'Restaurant accepted the ticket and is sealing your bag.',
  },
  PREPARING: {
    badge: 'Preparing',
    title: 'Cooking Fresh Before Pickup',
    caption: 'Bag is getting ready beside the pickup bay while dishes finish.',
  },
  OUT_FOR_DELIVERY: {
    badge: 'Out for delivery',
    title: 'Rider on the Route',
    caption: 'Your courier is cruising along the city route toward your door.',
  },
  DELIVERED: {
    badge: 'Delivered',
    title: 'Doorbell Ring — Served Hot!',
    caption: 'Silver cloche opened at your doorstep. Enjoy your meal!',
  },
  CANCELLED: {
    badge: 'Cancelled',
    title: 'Order Cancelled',
    caption: 'This delivery route has been closed.',
  },
};

export function DeliveryMapScene({
  status,
  etaMinutes,
}: {
  status: OrderMapStatus;
  etaMinutes?: number | null;
}) {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();
  const meta = MAP_META[status] ?? MAP_META.IDLE;
  const activeRoute =
    status === 'OUT_FOR_DELIVERY' || status === 'DELIVERED';

  return (
    <section
      ref={ref}
      aria-label={`Delivery map: ${meta.title}`}
      data-scene="orders-map"
      data-status={status}
      data-paused={paused ? 'true' : 'false'}
      className={`ticket-stamp overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] shadow-sm ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="relative h-56 w-full overflow-hidden border-b border-[var(--border)] sm:h-64">
        <svg
          viewBox="0 0 800 260"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
          role="img"
          aria-label={meta.caption}
          fill="none"
        >
          {/* Map land & soft blocks */}
          <rect width="800" height="260" fill="var(--paper)" />
          <path d="M0 190 Q200 140 390 185 T800 165 L800 260 L0 260 Z" fill="var(--leaf)" opacity="0.14" />
          <rect x="42" y="34" width="110" height="62" rx="10" fill="var(--border)" opacity="0.45" />
          <rect x="190" y="22" width="136" height="58" rx="10" fill="var(--border)" opacity="0.38" />
          <rect x="364" y="28" width="128" height="72" rx="10" fill="var(--border)" opacity="0.42" />
          <rect x="530" y="26" width="108" height="64" rx="10" fill="var(--border)" opacity="0.38" />
          <rect x="668" y="36" width="96" height="74" rx="10" fill="var(--border)" opacity="0.44" />
          <rect x="66" y="138" width="130" height="52" rx="10" fill="var(--border)" opacity="0.36" />
          <rect x="598" y="148" width="142" height="54" rx="10" fill="var(--border)" opacity="0.36" />

          {/* Road grid */}
          <path d="M0 112 L800 112" stroke="var(--paper-elevated)" strokeWidth="18" />
          <path d="M172 0 L172 260 M498 0 L498 260" stroke="var(--paper-elevated)" strokeWidth="14" />

          {/* Curved Delivery Route */}
          <path
            d="M128 140 Q270 60 400 120 T672 132"
            stroke="var(--border)"
            strokeWidth="8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M128 140 Q270 60 400 120 T672 132"
            stroke={activeRoute ? 'var(--leaf)' : 'var(--turmeric)'}
            strokeWidth="4"
            strokeDasharray="10 8"
            strokeLinecap="round"
            fill="none"
          />

          {/* ── Restaurant Pin (Left) ── */}
          <g transform="translate(86, 86)">
            <ellipse cx="42" cy="70" rx="28" ry="8" fill="#000" opacity="0.12" />
            <rect x="14" y="28" width="56" height="40" rx="6" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="2.4" />
            <path d="M10 30 L20 12 L64 12 L74 30 Z" fill="var(--chilli)" stroke="var(--ink)" strokeWidth="2.2" />
            <rect x="33" y="46" width="18" height="22" rx="3" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="1.6" />
            <text x="42" y="90" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
              KITCHEN
            </text>

            {/* Ticket clipped at restaurant when PLACED */}
            {status === 'PLACED' && (
              <g className="lk-ticket-clip" transform="translate(56, -16)">
                <rect x="0" y="0" width="32" height="38" rx="3" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" strokeDasharray="3 2" />
                <rect x="6" y="8" width="20" height="4" rx="1" fill="#1e5e39" />
                <rect x="6" y="16" width="16" height="3" rx="1" fill="#b8291e" />
                <rect x="6" y="24" width="20" height="4" rx="1" fill="#c98521" />
              </g>
            )}

            {/* Sealed packing bag when ACCEPTED / PREPARING */}
            {(status === 'ACCEPTED' || status === 'PREPARING') && (
              <g className="lk-bob" transform="translate(64, 18)">
                <rect x="0" y="10" width="34" height="32" rx="4" fill="#d7a056" stroke="#1b1917" strokeWidth="2" />
                <path d="M10 10 C10 2 24 2 24 10" stroke="#1b1917" strokeWidth="2" fill="none" />
                {status === 'ACCEPTED' ? (
                  <path d="M10 27 L16 33 L26 21" stroke="#1e5e39" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                ) : (
                  <path className="lk-steam" d="M17 6 Q20 -6 17 -14" stroke="var(--ink-muted)" strokeWidth="2.4" strokeLinecap="round" />
                )}
              </g>
            )}
          </g>

          {/* ── Moving Rider Scooter Along Route (OUT_FOR_DELIVERY) ── */}
          {status === 'OUT_FOR_DELIVERY' && (
            <g transform="translate(190, 96)">
              <g className="lk-rider-route">
                <polygon points="50,12 96,0 96,26" fill="#ffe18c" opacity="0.45" />
                <rect x="0" y="-4" width="22" height="18" rx="3" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />
                <circle cx="30" cy="-6" r="7" fill="#f2b959" stroke="#1b1917" strokeWidth="1.8" />
                <path d="M14 22 L46 22 L52 10" stroke="#1b1917" strokeWidth="3" strokeLinecap="round" />
                <circle cx="16" cy="26" r="7.5" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
                <circle cx="48" cy="26" r="7.5" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
              </g>
            </g>
          )}

          {/* ── Customer Door Pin (Right) ── */}
          <g transform="translate(632, 82)">
            <ellipse cx="42" cy="74" rx="28" ry="8" fill="#000" opacity="0.12" />
            <path d="M12 34 L42 8 L72 34 Z" fill="var(--leaf)" stroke="var(--ink)" strokeWidth="2.2" />
            <rect x="18" y="34" width="48" height="38" rx="5" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="2.4" />
            <rect x="34" y="48" width="16" height="24" rx="2" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="1.6" />
            <text x="42" y="94" textAnchor="middle" fontSize="11" fontFamily="monospace" fontWeight="700" fill="var(--ink)">
              YOUR DOOR
            </text>

            {/* Doorbell ring + cloche opening at door on DELIVERED */}
            {status === 'DELIVERED' && (
              <g transform="translate(-44, 34)">
                <ellipse cx="26" cy="36" rx="24" ry="6" fill="#d8d1c7" stroke="#1b1917" strokeWidth="1.8" />
                <g className="lk-cloche-lift">
                  <path d="M6 32 C6 8 46 8 46 32 Z" fill="#e8e2d8" stroke="#1b1917" strokeWidth="2" />
                  <circle cx="26" cy="5" r="4" fill="#c98521" stroke="#1b1917" strokeWidth="1.4" />
                </g>
                <path className="lk-wave" d="M58 -6 Q68 2 58 10" stroke="#b8291e" strokeWidth="2.4" strokeLinecap="round" />
              </g>
            )}
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-block rounded bg-[var(--leaf)]/15 px-2.5 py-0.5 font-ticket text-xs font-bold uppercase tracking-wider text-[var(--leaf)]">
              ● {meta.badge}
            </span>
            {typeof etaMinutes === 'number' && status !== 'DELIVERED' && status !== 'CANCELLED' && status !== 'IDLE' && (
              <span className="font-ticket text-xs font-semibold text-[var(--ink-muted)]">
                Est. ~{etaMinutes} min
              </span>
            )}
          </div>
          <h2 className="mt-1 font-display text-lg font-bold text-[var(--ink)]">{meta.title}</h2>
          <p className="text-base text-[var(--ink-muted)]">{meta.caption}</p>
        </div>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--paper)] px-3 py-1.5 font-ticket text-xs font-medium text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
        >
          {reduced ? 'Resume animation' : 'Reduce animation'}
        </button>
      </div>
    </section>
  );
}
