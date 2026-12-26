'use client';

import { useEffect, useState } from 'react';
import { PageBackdrop } from '@/components/scenes/PageBackdrop';

interface FloatingDish {
  id: string;
  cuisines: string[];
  x: number;
  y: number;
  size: number;
  drift: 'ap-soft-float' | 'ap-soft-float-b' | 'ap-soft-float-c';
  delay: string;
  desktopOnly?: boolean;
  art: () => React.ReactNode;
}

const FLOATING_FOODS: FloatingDish[] = [
  {
    id: 'dosa',
    cuisines: ['South Indian'],
    x: 92,
    y: 168,
    size: 118,
    drift: 'ap-soft-float',
    delay: '0s',
    art: () => (
      <g>
        <ellipse cx="40" cy="54" rx="30" ry="11" fill="#1e5e39" opacity="0.92" />
        <path d="M12 48 L60 18 L68 35 L20 58 Z" fill="url(#epDosa)" />
        <circle cx="24" cy="24" r="7.5" fill="#fffaf0" />
        <circle cx="38" cy="20" r="5" fill="#d94436" opacity="0.9" />
      </g>
    ),
  },
  {
    id: 'noodles',
    cuisines: ['Chinese'],
    x: 1172,
    y: 176,
    size: 114,
    drift: 'ap-soft-float-b',
    delay: '0.4s',
    art: () => (
      <g>
        <path d="M14 40 C14 60 26 67 40 67 C54 67 66 60 66 40 Z" fill="#b8291e" />
        <ellipse cx="40" cy="40" rx="26" ry="7" fill="#631b15" />
        <path d="M18 38 Q30 22 40 38 T62 36" stroke="#f2b959" strokeWidth="5.5" strokeLinecap="round" />
        <line x1="22" y1="14" x2="54" y2="33" stroke="#6b4423" strokeWidth="3.5" strokeLinecap="round" />
        <line x1="30" y1="10" x2="58" y2="31" stroke="#8a5a32" strokeWidth="3.2" strokeLinecap="round" />
      </g>
    ),
  },
  {
    id: 'idli',
    cuisines: ['South Indian', 'Healthy'],
    x: 1152,
    y: 540,
    size: 112,
    drift: 'ap-soft-float-c',
    delay: '0.9s',
    art: () => (
      <g>
        <ellipse cx="40" cy="52" rx="29" ry="10" fill="#dfd5c5" />
        <ellipse cx="30" cy="40" rx="14" ry="10" fill="#fffdf8" />
        <ellipse cx="50" cy="36" rx="14" ry="10" fill="#fffdf8" />
        <circle cx="40" cy="51" r="6" fill="#d69632" opacity="0.88" />
      </g>
    ),
  },
  {
    id: 'biryani',
    cuisines: ['Biryani', 'North Indian'],
    x: 96,
    y: 552,
    size: 118,
    drift: 'ap-soft-float-b',
    delay: '1.2s',
    art: () => (
      <g>
        <path d="M14 42 C14 63 26 68 40 68 C54 68 66 63 66 42 Z" fill="url(#epCopper)" />
        <ellipse cx="40" cy="42" rx="26" ry="8.5" fill="#f2b959" />
        <path className="ap-steam-curl" d="M32 28 Q38 14 32 2" stroke="var(--ink-muted)" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
        <path className="ap-steam-curl-b" d="M46 28 Q40 16 46 4" stroke="var(--ink-muted)" strokeWidth="2.8" strokeLinecap="round" opacity="0.5" />
      </g>
    ),
  },
  {
    id: 'desserts',
    cuisines: ['Desserts'],
    x: 640,
    y: 660,
    size: 106,
    drift: 'ap-soft-float',
    delay: '0.6s',
    desktopOnly: true,
    art: () => (
      <g>
        <ellipse cx="40" cy="58" rx="26" ry="8.5" fill="#dfd5c5" />
        <circle cx="31" cy="46" r="10.5" fill="#9c5a18" />
        <circle cx="49" cy="44" r="10.5" fill="#b86b24" />
        <circle cx="40" cy="34" r="9.5" fill="#d9942a" />
      </g>
    ),
  },
  {
    id: 'chaat',
    cuisines: ['Street Food'],
    x: 610,
    y: 112,
    size: 102,
    drift: 'ap-soft-float-c',
    delay: '1.5s',
    desktopOnly: true,
    art: () => (
      <g>
        <path d="M14 44 L66 44 L56 64 L24 64 Z" fill="#e6d7be" />
        <circle cx="31" cy="39" r="8.5" fill="#d69632" />
        <circle cx="49" cy="38" r="8.5" fill="#e5ab3e" />
        <circle cx="40" cy="33" r="5" fill="#1e5e39" />
      </g>
    ),
  },
  {
    id: 'curry',
    cuisines: ['North Indian'],
    x: 920,
    y: 342,
    size: 102,
    drift: 'ap-soft-float',
    delay: '0.2s',
    desktopOnly: true,
    art: () => (
      <g>
        <path d="M12 40 C12 63 26 68 40 68 C54 68 68 63 68 40 Z" fill="#2f3237" />
        <ellipse cx="40" cy="40" rx="28" ry="10" fill="#e07a24" />
        <circle cx="32" cy="40" r="4.5" fill="#fffaf0" />
        <circle cx="48" cy="38" r="4" fill="#2d7a4c" />
      </g>
    ),
  },
  {
    id: 'chilli',
    cuisines: ['Street Food', 'Chinese', 'North Indian'],
    x: 290,
    y: 332,
    size: 94,
    drift: 'ap-soft-float-b',
    delay: '0.7s',
    desktopOnly: true,
    art: () => (
      <g>
        <path d="M54 18 C50 38 38 56 18 62 C24 52 28 38 38 24 C44 16 50 14 54 18 Z" fill="url(#epChilli)" />
        <path d="M50 16 C54 10 60 10 64 14" stroke="#2d7a4c" strokeWidth="3.5" strokeLinecap="round" />
      </g>
    ),
  },
];

/**
 * Explore-only full-screen floating parade of soft-shaded illustrated dishes.
 * Highlights cuisines matching the active filter cleanly.
 */
export function ExploreParadeScene({
  activeCuisine,
}: {
  activeCuisine: string;
}) {
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const visible = isPhone ? FLOATING_FOODS.filter((f) => !f.desktopOnly) : FLOATING_FOODS;

  return (
    <PageBackdrop scene="explore-parade" className="bg-[var(--paper)]">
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
        <defs>
          <linearGradient id="epDosa" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5c462" />
            <stop offset="68%" stopColor="#c97e21" />
            <stop offset="100%" stopColor="#8e5110" />
          </linearGradient>
          <linearGradient id="epCopper" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0%" stopColor="#77321a" />
            <stop offset="45%" stopColor="#df7f4e" />
            <stop offset="100%" stopColor="#612512" />
          </linearGradient>
          <linearGradient id="epChilli" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ef5343" />
            <stop offset="100%" stopColor="#991c15" />
          </linearGradient>
          <filter id="epShadow" x="-25%" y="-25%" width="150%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#18120c" floodOpacity="0.16" />
          </filter>
        </defs>

        {visible.map((item) => {
          const matched = !activeCuisine || item.cuisines.includes(activeCuisine);
          const half = item.size / 2;
          return (
            <g
              key={item.id}
              transform={`translate(${item.x}, ${item.y})`}
              filter="url(#epShadow)"
              style={{ opacity: matched ? 0.78 : 0.14, transition: 'opacity 300ms ease' }}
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
