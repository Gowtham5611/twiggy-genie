'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

interface ParadeItem {
  id: string;
  label: string;
  cuisines: string[];
  art: () => React.ReactNode;
}

const PARADE_ITEMS: ParadeItem[] = [
  {
    id: 'dosa',
    label: 'Masala Dosa',
    cuisines: ['South Indian'],
    art: () => (
      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
        <ellipse cx="40" cy="54" rx="28" ry="10" fill="#1e5e39" stroke="#1b1917" strokeWidth="2" />
        <path d="M12 48 L58 20 L66 36 L20 58 Z" fill="#d9942a" stroke="#1b1917" strokeWidth="2.2" />
        <circle cx="24" cy="24" r="7" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    id: 'idli',
    label: 'Soft Idli',
    cuisines: ['South Indian', 'Healthy'],
    art: () => (
      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
        <ellipse cx="40" cy="52" rx="28" ry="10" fill="#d8cebe" stroke="#1b1917" strokeWidth="2" />
        <ellipse cx="30" cy="40" rx="14" ry="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
        <ellipse cx="50" cy="36" rx="14" ry="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
        <circle cx="40" cy="50" r="6" fill="#c98521" opacity="0.8" />
      </svg>
    ),
  },
  {
    id: 'noodles',
    label: 'Wok Noodles',
    cuisines: ['Chinese'],
    art: () => (
      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
        <path d="M14 40 C14 60 26 66 40 66 C54 66 66 60 66 40 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.2" />
        <path d="M18 38 Q30 22 40 38 T62 36" stroke="#f2b959" strokeWidth="5" strokeLinecap="round" />
        <line x1="22" y1="16" x2="54" y2="34" stroke="#4e3b2b" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="30" y1="12" x2="58" y2="32" stroke="#4e3b2b" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'biryani',
    label: 'Biryani Pot',
    cuisines: ['Biryani', 'North Indian'],
    art: () => (
      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
        <path d="M16 42 C16 62 28 66 40 66 C52 66 64 62 64 42 Z" fill="#c96b45" stroke="#1b1917" strokeWidth="2.2" />
        <ellipse cx="40" cy="42" rx="24" ry="8" fill="#f2b959" stroke="#1b1917" strokeWidth="2" />
        <path d="M32 28 Q36 18 32 10 M46 28 Q50 18 46 10" stroke="var(--ink-muted)" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'desserts',
    label: 'Sweet Treats',
    cuisines: ['Desserts'],
    art: () => (
      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
        <ellipse cx="40" cy="58" rx="24" ry="8" fill="#d8cebe" stroke="#1b1917" strokeWidth="2" />
        <circle cx="32" cy="46" r="10" fill="#a66509" stroke="#1b1917" strokeWidth="2" />
        <circle cx="48" cy="44" r="10" fill="#b85b22" stroke="#1b1917" strokeWidth="2" />
        <circle cx="40" cy="34" r="9" fill="#d9942a" stroke="#1b1917" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'chaat',
    label: 'Street Chaat',
    cuisines: ['Street Food'],
    art: () => (
      <svg viewBox="0 0 80 80" className="h-16 w-16" fill="none">
        <path d="M16 44 L64 44 L56 62 L24 62 Z" fill="#e5d6bd" stroke="#1b1917" strokeWidth="2" />
        <circle cx="32" cy="40" r="8" fill="#c98521" stroke="#1b1917" strokeWidth="1.8" />
        <circle cx="48" cy="38" r="8" fill="#d9942a" stroke="#1b1917" strokeWidth="1.8" />
        <circle cx="40" cy="34" r="5" fill="#1e5e39" />
      </svg>
    ),
  },
];

/**
 * Explore-only unique scene: floating parade of dishes (dosa, idli, noodles, biryani pot,
 * desserts, chaat) reacting to the active cuisine filter and hover/tap.
 */
export function ExploreParadeScene({
  activeCuisine,
  city,
  onPickCuisine,
}: {
  activeCuisine: string;
  city: string;
  onPickCuisine: (cuisine: string) => void;
}) {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();

  return (
    <section
      ref={ref}
      aria-label="Floating food parade"
      data-scene="explore-parade"
      data-paused={paused ? 'true' : 'false'}
      className={`ticket-stamp overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--paper-elevated)] px-4 py-4 shadow-sm ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-[var(--ink-muted)]">
          {activeCuisine
            ? `Showing ${activeCuisine} favourites in ${city}`
            : `Tap any dish below to filter ${city} menus`}
        </p>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="shrink-0 rounded border border-[var(--border)] bg-[var(--paper)] px-2.5 py-1 font-ticket text-xs text-[var(--ink-muted)] hover:border-[var(--ink)]"
        >
          {reduced ? 'Resume animation' : 'Reduce animation'}
        </button>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-6">
        {PARADE_ITEMS.map((item, idx) => {
          const matched = !activeCuisine || item.cuisines.includes(activeCuisine);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onPickCuisine(activeCuisine === item.cuisines[0] ? '' : item.cuisines[0]!)}
              style={{ animationDelay: `${idx * 0.25}s` }}
              className={`lk-parade-spin flex flex-col items-center justify-center rounded-xl border p-2 transition-opacity ${
                matched
                  ? 'border-[var(--border)] bg-[var(--paper)] opacity-100 hover:border-[var(--chilli)]'
                  : 'border-transparent bg-[var(--paper)]/40 opacity-30 hover:opacity-75'
              }`}
            >
              {item.art()}
              <span className="mt-1 font-ticket text-[11px] font-semibold text-[var(--ink)]">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
