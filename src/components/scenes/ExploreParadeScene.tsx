'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

interface FloatingDish {
  id: string;
  cuisines: string[];
  x: number;
  y: number;
  size: number;
  drift: 'parade-drift-a' | 'parade-drift-b';
  delay: string;
  desktopOnly?: boolean;
  art: () => React.ReactNode;
}

const FLOATING_FOODS: FloatingDish[] = [
  {
    id: 'dosa',
    cuisines: ['South Indian'],
    x: 92,
    y: 162,
    size: 112,
    drift: 'parade-drift-a',
    delay: '0s',
    art: () => (
      <g>
        <ellipse cx="40" cy="54" rx="28" ry="10" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.2" />
        <path d="M12 48 L58 20 L66 36 L20 58 Z" fill="#d9942a" stroke="#1b1917" strokeWidth="2.4" />
        <circle cx="24" cy="24" r="7" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
      </g>
    ),
  },
  {
    id: 'noodles',
    cuisines: ['Chinese'],
    x: 1170,
    y: 170,
    size: 108,
    drift: 'parade-drift-b',
    delay: '0.4s',
    art: () => (
      <g>
        <path d="M14 40 C14 60 26 66 40 66 C54 66 66 60 66 40 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
        <path d="M18 38 Q30 22 40 38 T62 36" stroke="#f2b959" strokeWidth="5.5" strokeLinecap="round" />
        <line x1="22" y1="16" x2="54" y2="34" stroke="#4e3b2b" strokeWidth="3.8" strokeLinecap="round" />
        <line x1="30" y1="12" x2="58" y2="32" stroke="#4e3b2b" strokeWidth="3.8" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'idli',
    cuisines: ['South Indian', 'Healthy'],
    x: 1152,
    y: 540,
    size: 108,
    drift: 'parade-drift-a',
    delay: '0.9s',
    art: () => (
      <g>
        <ellipse cx="40" cy="52" rx="28" ry="10" fill="#d8cebe" stroke="#1b1917" strokeWidth="2.2" />
        <ellipse cx="30" cy="40" rx="14" ry="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
        <ellipse cx="50" cy="36" rx="14" ry="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
        <circle cx="40" cy="50" r="6" fill="#c98521" opacity="0.85" />
      </g>
    ),
  },
  {
    id: 'biryani',
    cuisines: ['Biryani', 'North Indian'],
    x: 96,
    y: 552,
    size: 114,
    drift: 'parade-drift-b',
    delay: '1.2s',
    art: () => (
      <g>
        <path d="M16 42 C16 62 28 66 40 66 C52 66 64 62 64 42 Z" fill="#c96b45" stroke="#1b1917" strokeWidth="2.4" />
        <ellipse cx="40" cy="42" rx="24" ry="8" fill="#f2b959" stroke="#1b1917" strokeWidth="2.2" />
        <path d="M32 28 Q36 18 32 10 M46 28 Q50 18 46 10" stroke="var(--ink-muted)" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'desserts',
    cuisines: ['Desserts'],
    x: 640,
    y: 660,
    size: 102,
    drift: 'parade-drift-a',
    delay: '0.6s',
    desktopOnly: true,
    art: () => (
      <g>
        <ellipse cx="40" cy="58" rx="24" ry="8" fill="#d8cebe" stroke="#1b1917" strokeWidth="2.2" />
        <circle cx="32" cy="46" r="10" fill="#a66509" stroke="#1b1917" strokeWidth="2" />
        <circle cx="48" cy="44" r="10" fill="#b85b22" stroke="#1b1917" strokeWidth="2" />
        <circle cx="40" cy="34" r="9" fill="#d9942a" stroke="#1b1917" strokeWidth="2" />
      </g>
    ),
  },
  {
    id: 'chaat',
    cuisines: ['Street Food'],
    x: 610,
    y: 112,
    size: 98,
    drift: 'parade-drift-b',
    delay: '1.5s',
    desktopOnly: true,
    art: () => (
      <g>
        <path d="M16 44 L64 44 L56 62 L24 62 Z" fill="#e5d6bd" stroke="#1b1917" strokeWidth="2.2" />
        <circle cx="32" cy="40" r="8" fill="#c98521" stroke="#1b1917" strokeWidth="2" />
        <circle cx="48" cy="38" r="8" fill="#d9942a" stroke="#1b1917" strokeWidth="2" />
        <circle cx="40" cy="34" r="5" fill="#1e5e39" />
      </g>
    ),
  },
  {
    id: 'curry',
    cuisines: ['North Indian'],
    x: 920,
    y: 342,
    size: 98,
    drift: 'parade-drift-a',
    delay: '0.2s',
    desktopOnly: true,
    art: () => (
      <g>
        <path d="M12 40 C12 62 26 68 40 68 C54 68 68 62 68 40 Z" fill="#2e3136" stroke="#1b1917" strokeWidth="2.4" />
        <ellipse cx="40" cy="40" rx="28" ry="10" fill="#e07a24" stroke="#1b1917" strokeWidth="2.2" />
        <circle cx="32" cy="40" r="4.5" fill="#fffaf0" />
        <circle cx="48" cy="38" r="4" fill="#1e5e39" />
      </g>
    ),
  },
  {
    id: 'chilli',
    cuisines: ['Street Food', 'Chinese', 'North Indian'],
    x: 290,
    y: 332,
    size: 90,
    drift: 'parade-drift-b',
    delay: '0.7s',
    desktopOnly: true,
    art: () => (
      <g>
        <path d="M54 18 C50 38 38 56 18 62 C24 52 28 38 38 24 C44 16 50 14 54 18 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.4" />
        <path d="M50 16 C54 10 60 10 64 14" stroke="#1e5e39" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    ),
  },
];

/**
 * Explore-only full-screen floating parade of many foods drifting & rotating.
 * Highlights cuisines matching the active filter.
 */
export function ExploreParadeScene({
  activeCuisine,
}: {
  activeCuisine: string;
}) {
  return (
    <PageBackdrop scene="explore-parade" className="bg-[var(--paper)]">
      {/* Subtle warm radial background wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 22%, color-mix(in srgb, var(--turmeric) 14%, transparent), transparent 45%), radial-gradient(circle at 84% 76%, color-mix(in srgb, var(--chilli) 12%, transparent), transparent 48%)',
        }}
      />

      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        {FLOATING_FOODS.map((item) => {
          const matched = !activeCuisine || item.cuisines.includes(activeCuisine);
          const half = item.size / 2;
          return (
            <g
              key={item.id}
              transform={`translate(${item.x}, ${item.y})`}
              className={item.desktopOnly ? 'hidden sm:block' : undefined}
              style={{ opacity: matched ? 0.68 : 0.14, transition: 'opacity 300ms ease' }}
            >
              <g className={item.drift} style={{ animationDelay: item.delay }}>
                <svg x={-half} y={-half} width={item.size} height={item.size} viewBox="0 0 80 80" fill="none">
                  {item.art()}
                </svg>
              </g>
            </g>
          );
        })}
      </svg>
    </PageBackdrop>
  );
}
