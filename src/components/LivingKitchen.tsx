'use client';

import { useEffect, useState } from 'react';

export type KitchenSceneState =
  | 'idle'
  | 'searching'
  | 'safety_check'
  | 'added_to_cart'
  | 'preview'
  | 'approved_placed'
  | 'preparing'
  | 'out_for_delivery'
  | 'delivered';

export const KITCHEN_SCENE_META: Record<
  KitchenSceneState,
  { title: string; caption: string; badge: string }
> = {
  idle: {
    title: 'Kitchen Pass Ready',
    caption: 'Pots steam gently and fresh ingredients drift while awaiting your order.',
    badge: 'IDLE',
  },
  searching: {
    title: 'Scanning Recipe Cards',
    caption: 'Chef flips through open restaurant menus for matching dishes.',
    badge: 'SEARCHING',
  },
  safety_check: {
    title: 'Safety Inspection',
    caption: 'Chef inspects tags and pushes blocked allergens into the labelled bin.',
    badge: 'SAFETY CHECK',
  },
  added_to_cart: {
    title: 'Plated on Ticket Tray',
    caption: 'Safe dish dropped onto your tray — server recalculated totals.',
    badge: 'IN CART',
  },
  preview: {
    title: 'Ticket on the Rail',
    caption: 'Preview clipped on the rail with single-use confirmation ready for your stamp.',
    badge: 'PREVIEW',
  },
  approved_placed: {
    title: 'Order Up!',
    caption: 'Chef rings the service bell — your approved order is stamped into the kitchen.',
    badge: 'PLACED',
  },
  preparing: {
    title: 'On the Flame',
    caption: 'Chopping herbs and tossing the wok fresh for your kitchen ticket.',
    badge: 'PREPARING',
  },
  out_for_delivery: {
    title: 'En Route Across Town',
    caption: 'Scooter glides past city rooftops on the way to your address.',
    badge: 'OUT FOR DELIVERY',
  },
  delivered: {
    title: 'Served Hot',
    caption: 'Silver cloche lifts on your completed demo order.',
    badge: 'DELIVERED',
  },
};

function SceneArt({ state }: { state: KitchenSceneState }) {
  return (
    <svg
      viewBox="0 0 360 120"
      className="h-24 w-full max-w-[440px] sm:h-28"
      role="img"
      aria-label={KITCHEN_SCENE_META[state].caption}
      fill="none"
    >
      <defs>
        <linearGradient id="lkCounter" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--paper-elevated)" />
          <stop offset="100%" stopColor="var(--border)" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="lkPot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--ink)" stopOpacity="0.88" />
          <stop offset="100%" stopColor="var(--ink-muted)" />
        </linearGradient>
        <linearGradient id="lkGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f5c66b" />
          <stop offset="100%" stopColor="var(--turmeric)" />
        </linearGradient>
        <linearGradient id="lkSteel" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d8d1c7" />
          <stop offset="50%" stopColor="#fffaf0" />
          <stop offset="100%" stopColor="#b8afa4" />
        </linearGradient>
      </defs>

      {/* Soft counter shelf shared across states */}
      <rect x="8" y="92" width="344" height="18" rx="6" fill="url(#lkCounter)" stroke="var(--border)" strokeWidth="1.5" />

      {state === 'idle' && (
        <g>
          {/* Floating doodle ingredients */}
          <g className="lk-drift-a">
            <path d="M54 34 C50 48 38 56 26 58 C30 48 36 38 46 32 Z" fill="var(--chilli)" stroke="var(--ink)" strokeWidth="1.5" />
            <path d="M50 31 C54 25 59 26 61 29" stroke="var(--leaf)" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g className="lk-drift-b">
            <circle cx="305" cy="34" r="9" fill="var(--chilli)" opacity="0.85" stroke="var(--ink)" strokeWidth="1.5" />
            <path d="M305 24 L305 20" stroke="var(--leaf)" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <circle className="lk-drift-a" cx="256" cy="28" r="5" fill="var(--leaf)" />
          {/* Two simmering pots with steam */}
          <g transform="translate(104, 48)">
            <path className="lk-steam" d="M22 -2 Q26 -12 22 -22" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" />
            <path className="lk-steam lk-delay-1" d="M36 -4 Q40 -14 36 -24" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" />
            <rect x="4" y="10" width="54" height="34" rx="8" fill="url(#lkPot)" />
            <rect x="0" y="6" width="62" height="8" rx="4" fill="var(--border)" stroke="var(--ink)" strokeWidth="1.4" />
            <path d="M-4 18 L4 18 M58 18 L66 18" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          </g>
          <g transform="translate(198, 56)">
            <path className="lk-steam lk-delay-1" d="M24 -2 Q20 -12 24 -20" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" />
            <rect x="2" y="8" width="46" height="28" rx="7" fill="var(--chilli)" opacity="0.9" stroke="var(--ink)" strokeWidth="1.5" />
            <rect x="12" y="2" width="26" height="7" rx="3" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.2" />
          </g>
        </g>
      )}

      {state === 'searching' && (
        <g>
          {/* Flipping recipe cards */}
          <g className="lk-card-flip" style={{ transformOrigin: '132px 58px' }}>
            <rect x="102" y="24" width="60" height="68" rx="6" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="1.6" />
            <rect x="110" y="34" width="44" height="6" rx="2" fill="var(--turmeric)" />
            <rect x="110" y="46" width="38" height="4" rx="2" fill="var(--border)" />
            <rect x="110" y="55" width="32" height="4" rx="2" fill="var(--border)" />
            <rect x="110" y="64" width="26" height="4" rx="2" fill="var(--leaf)" opacity="0.7" />
          </g>
          <g className="lk-card-flip lk-delay-1" style={{ transformOrigin: '188px 58px' }}>
            <rect x="158" y="20" width="60" height="72" rx="6" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="1.6" />
            <rect x="166" y="30" width="44" height="6" rx="2" fill="var(--chilli)" />
            <rect x="166" y="42" width="40" height="4" rx="2" fill="var(--border)" />
            <rect x="166" y="51" width="30" height="4" rx="2" fill="var(--border)" />
            <circle cx="176" cy="72" r="7" fill="var(--leaf)" opacity="0.25" stroke="var(--leaf)" strokeWidth="1.5" />
          </g>
          {/* Chef hat + lens */}
          <g className="lk-bob" transform="translate(244, 24)">
            <path d="M10 38 C2 36 0 22 10 18 C12 8 28 6 34 16 C44 16 48 32 38 38 Z" fill="#fffaf0" stroke="var(--ink)" strokeWidth="1.6" />
            <rect x="10" y="38" width="28" height="10" rx="2" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="1.6" />
            <circle cx="48" cy="54" r="10" fill="var(--turmeric)" fillOpacity="0.22" stroke="var(--ink)" strokeWidth="2.2" />
            <path d="M55 61 L63 69" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
          </g>
        </g>
      )}

      {state === 'safety_check' && (
        <g>
          {/* Safe green checkmark dish */}
          <g transform="translate(64, 48)">
            <ellipse cx="30" cy="36" rx="26" ry="8" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.4" />
            <circle cx="30" cy="24" r="13" fill="var(--leaf)" opacity="0.2" stroke="var(--leaf)" strokeWidth="2" />
            <path d="M23 24 L28 29 L38 19" stroke="var(--leaf)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {/* Blocked red allergen pushed into labelled bin */}
          <g className="lk-push-bin">
            <circle cx="176" cy="40" r="11" fill="var(--chilli)" stroke="var(--ink)" strokeWidth="1.5" />
            <path d="M172 36 L180 44 M180 36 L172 44" stroke="#fffaf0" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g transform="translate(226, 40)">
            <path d="M8 10 L56 10 L50 52 L14 52 Z" fill="var(--paper-elevated)" stroke="var(--chilli)" strokeWidth="2" />
            <rect x="4" y="4" width="56" height="7" rx="3" fill="var(--chilli)" />
            <text x="32" y="34" textAnchor="middle" fill="var(--chilli)" fontSize="8" fontWeight="700" fontFamily="monospace">
              BLOCKED
            </text>
            <text x="32" y="44" textAnchor="middle" fill="var(--ink-muted)" fontSize="7" fontFamily="monospace">
              BIN
            </text>
          </g>
        </g>
      )}

      {state === 'added_to_cart' && (
        <g>
          {/* Serving tray */}
          <ellipse cx="180" cy="84" rx="84" ry="12" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.8" />
          {/* Dropping dish bowl */}
          <g className="lk-drop-in">
            <path d="M138 52 C138 72 154 78 180 78 C206 78 222 72 222 52 Z" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="1.8" />
            <ellipse cx="180" cy="52" rx="42" ry="11" fill="#fffaf0" stroke="var(--ink)" strokeWidth="1.6" />
            <circle cx="168" cy="50" r="4" fill="var(--leaf)" />
            <circle cx="192" cy="53" r="4" fill="var(--chilli)" />
            <circle cx="180" cy="48" r="3" fill="var(--turmeric)" />
          </g>
        </g>
      )}

      {state === 'preview' && (
        <g>
          {/* Brass order rail */}
          <rect x="40" y="18" width="280" height="8" rx="4" fill="url(#lkGold)" stroke="var(--ink)" strokeWidth="1.4" />
          {/* Clipping kitchen ticket */}
          <g className="lk-ticket-clip" style={{ transformOrigin: '180px 22px' }}>
            <rect x="136" y="24" width="88" height="66" rx="3" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="1.6" strokeDasharray="4 2" />
            <rect x="168" y="15" width="24" height="12" rx="3" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.4" />
            <rect x="148" y="38" width="64" height="6" rx="2" fill="var(--ink)" opacity="0.85" />
            <rect x="148" y="50" width="46" height="4" rx="2" fill="var(--leaf)" />
            <rect x="148" y="60" width="54" height="4" rx="2" fill="var(--border)" />
            <rect x="148" y="72" width="38" height="6" rx="2" fill="var(--turmeric)" />
          </g>
        </g>
      )}

      {state === 'approved_placed' && (
        <g>
          {/* Service bell ringing */}
          <g className="lk-bell-ring" style={{ transformOrigin: '180px 84px' }}>
            <path d="M132 82 C132 46 228 46 228 82 Z" fill="url(#lkGold)" stroke="var(--ink)" strokeWidth="2" />
            <rect x="122" y="82" width="116" height="10" rx="4" fill="var(--ink)" />
            <rect x="172" y="36" width="16" height="8" rx="3" fill="var(--chilli)" stroke="var(--ink)" strokeWidth="1.4" />
          </g>
          {/* Sound wave arcs */}
          <path className="lk-wave" d="M116 48 Q106 38 116 28" stroke="var(--chilli)" strokeWidth="2.4" strokeLinecap="round" />
          <path className="lk-wave lk-delay-1" d="M244 48 Q254 38 244 28" stroke="var(--chilli)" strokeWidth="2.4" strokeLinecap="round" />
          <path className="lk-wave lk-delay-1" d="M104 54 Q90 38 104 22" stroke="var(--turmeric)" strokeWidth="2" strokeLinecap="round" />
          <path className="lk-wave" d="M256 54 Q270 38 256 22" stroke="var(--turmeric)" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {state === 'preparing' && (
        <g>
          {/* Chopping board & knife */}
          <g transform="translate(56, 54)">
            <rect x="0" y="24" width="90" height="14" rx="4" fill="var(--turmeric)" opacity="0.65" stroke="var(--ink)" strokeWidth="1.5" />
            <circle cx="24" cy="20" r="5" fill="var(--leaf)" />
            <circle cx="38" cy="21" r="4" fill="var(--chilli)" />
            <g className="lk-chop" style={{ transformOrigin: '68px 20px' }}>
              <path d="M24 10 L62 10 L56 22 L28 22 Z" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.4" />
              <rect x="62" y="10" width="20" height="7" rx="3" fill="var(--ink)" />
            </g>
          </g>
          {/* Tossing wok */}
          <g transform="translate(184, 34)">
            <g className="lk-wok-big" style={{ transformOrigin: '48px 34px' }}>
              <circle cx="42" cy="14" r="4" fill="var(--chilli)" />
              <circle cx="58" cy="8" r="3.5" fill="var(--leaf)" />
              <circle cx="28" cy="18" r="3" fill="var(--turmeric)" />
              <path d="M12 28 C12 48 26 56 48 56 C70 56 84 48 84 28 Z" fill="url(#lkPot)" stroke="var(--ink)" strokeWidth="1.8" />
              <path d="M84 34 L112 22" stroke="var(--chilli)" strokeWidth="5.5" strokeLinecap="round" />
            </g>
          </g>
        </g>
      )}

      {state === 'out_for_delivery' && (
        <g>
          {/* City skyline silhouette */}
          <g fill="var(--border)" opacity="0.55">
            <rect x="28" y="42" width="28" height="50" rx="2" />
            <rect x="64" y="28" width="34" height="64" rx="2" />
            <rect x="112" y="48" width="24" height="44" rx="2" />
            <rect x="198" y="34" width="36" height="58" rx="2" />
            <rect x="248" y="24" width="32" height="68" rx="2" />
            <rect x="292" y="46" width="38" height="46" rx="2" />
          </g>
          {/* Riding doodle scooter */}
          <g className="lk-scooter">
            <rect x="118" y="46" width="26" height="22" rx="4" fill="var(--chilli)" stroke="var(--ink)" strokeWidth="1.5" />
            <path d="M144 68 L178 68 L184 54 L172 44" stroke="var(--ink)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M130 74 L176 74 L182 64" stroke="var(--turmeric)" strokeWidth="5" strokeLinecap="round" />
            <circle cx="136" cy="82" r="10" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="2.5" />
            <circle cx="178" cy="82" r="10" fill="var(--paper-elevated)" stroke="var(--ink)" strokeWidth="2.5" />
            <circle cx="156" cy="40" r="8" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="1.5" />
          </g>
        </g>
      )}

      {state === 'delivered' && (
        <g>
          {/* Served plate */}
          <ellipse cx="180" cy="86" rx="68" ry="10" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.8" />
          <path d="M144 82 Q180 56 216 82 Z" fill="var(--turmeric)" stroke="var(--ink)" strokeWidth="1.6" />
          <circle cx="172" cy="74" r="3" fill="var(--leaf)" />
          <circle cx="189" cy="75" r="3" fill="var(--chilli)" />
          {/* Lifting silver cloche */}
          <g className="lk-cloche-lift">
            <path d="M128 70 C128 30 232 30 232 70 Z" fill="url(#lkSteel)" stroke="var(--ink)" strokeWidth="1.8" />
            <circle cx="180" cy="24" r="6" fill="url(#lkGold)" stroke="var(--ink)" strokeWidth="1.5" />
          </g>
          <path className="lk-steam" d="M168 62 Q172 52 168 44" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" />
          <path className="lk-steam lk-delay-1" d="M192 62 Q196 52 192 44" stroke="var(--ink-muted)" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

export function LivingKitchen({
  state,
  compact = false,
}: {
  state: KitchenSceneState;
  compact?: boolean;
}) {
  const [reduced, setReduced] = useState(false);
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    try {
      setReduced(localStorage.getItem('twiggy_reduce_motion') === '1');
    } catch {}
    const onVis = () => setTabHidden(document.visibilityState === 'hidden');
    onVis();
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  function toggleReduce() {
    const next = !reduced;
    setReduced(next);
    try {
      localStorage.setItem('twiggy_reduce_motion', next ? '1' : '0');
    } catch {}
  }

  const meta = KITCHEN_SCENE_META[state];
  const paused = reduced || tabHidden;

  return (
    <section
      aria-label={`Living Kitchen scene: ${meta.title}`}
      data-kitchen-state={state}
      data-paused={paused ? 'true' : 'false'}
      className={`lk-root ticket-stamp overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)]/95 shadow-sm ${
        compact ? 'px-3 py-2' : 'px-4 py-3'
      }`}
    >
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
        <div className="w-full min-w-0 flex-1 sm:max-w-[420px]">
          <SceneArt state={state} />
        </div>
        <div className="flex w-full min-w-0 flex-1 flex-col items-start justify-center gap-1 sm:pl-4">
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <span className="rounded bg-[var(--leaf)]/15 px-2 py-0.5 font-ticket text-[10px] font-bold uppercase tracking-wider text-[var(--leaf)]">
              ● {meta.badge}
            </span>
            <button
              type="button"
              aria-pressed={reduced}
              onClick={toggleReduce}
              className="rounded border border-[var(--border)] bg-[var(--paper)] px-2 py-0.5 font-ticket text-[10px] text-[var(--ink-muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
            >
              {reduced ? 'Resume animation' : 'Reduce animation'}
            </button>
          </div>
          <p className="font-display text-sm font-bold text-[var(--ink)] sm:text-base">
            {meta.title}
          </p>
          <p className="text-xs leading-snug text-[var(--ink-muted)]">{meta.caption}</p>
        </div>
      </div>
    </section>
  );
}
