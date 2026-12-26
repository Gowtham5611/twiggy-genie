'use client';

import { useEffect, useState } from 'react';
import { PageBackdrop } from '@/components/scenes/PageBackdrop';

interface DinerDef {
  x: number;
  y: number;
  rot: number;
  shirt: string;
  shirtDark: string;
  skin: string;
  hair: string;
  hairStyle: 'bun' | 'short' | 'wavy' | 'beard';
  anim: 'talk' | 'eat' | 'pass';
  delay: string;
}

const DINERS: DinerDef[] = [
  { x: 356, y: 392, rot: -12, shirt: '#1f5e3b', shirtDark: '#143f27', skin: '#e8b58d', hair: '#2a1d17', hairStyle: 'wavy', anim: 'talk', delay: '0s' },
  { x: 492, y: 214, rot: 4, shirt: '#b8291e', shirtDark: '#7f1b13', skin: '#c98a5f', hair: '#1d1410', hairStyle: 'bun', anim: 'eat', delay: '0.6s' },
  { x: 790, y: 214, rot: -4, shirt: '#c7831e', shirtDark: '#8a5911', skin: '#f0c49e', hair: '#3b281e', hairStyle: 'short', anim: 'talk', delay: '1.2s' },
  { x: 924, y: 392, rot: 12, shirt: '#345878', shirtDark: '#21394f', skin: '#b47449', hair: '#1b1411', hairStyle: 'beard', anim: 'pass', delay: '0.3s' },
  { x: 790, y: 562, rot: -8, shirt: '#7d4467', shirtDark: '#522b44', skin: '#dda278', hair: '#231814', hairStyle: 'wavy', anim: 'eat', delay: '1.8s' },
  { x: 492, y: 562, rot: 8, shirt: '#4c574d', shirtDark: '#2f3730', skin: '#ecc098', hair: '#2d201a', hairStyle: 'short', anim: 'talk', delay: '0.9s' },
];

/**
 * Group-only illustrated dining room backdrop:
 * - Warm round walnut table on a woven rug under soft pendant glow.
 * - Real seated friends & family with distinct faces, hair, clothes, and arms
 *   talking, raising spoons to eat, and passing steaming shared dishes (zero empty circles).
 * - When real group members join/add items, their names appear cleanly on seat labels.
 */
export function GroupTableScene({
  members,
}: {
  members: string[];
}) {
  const [isPhone, setIsPhone] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsPhone(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const uniqueMembers = [...new Set(members.filter(Boolean))];
  const visibleDiners = isPhone ? DINERS.slice(0, 4) : DINERS;

  return (
    <PageBackdrop scene="group-table" className="bg-[var(--paper)]">
      <svg
        viewBox={isPhone ? '280 0 720 1100' : '0 0 1280 760'}
        preserveAspectRatio={isPhone ? 'xMidYMax meet' : 'xMidYMid slice'}
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <radialGradient id="gtRoomGlow" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#ffcf75" stopOpacity="0.24" />
            <stop offset="65%" stopColor="var(--turmeric)" stopOpacity="0.06" />
            <stop offset="100%" stopColor="var(--paper)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="gtTableTop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#d9aa73" />
            <stop offset="55%" stopColor="#b87e48" />
            <stop offset="100%" stopColor="#8c582b" />
          </linearGradient>
          <linearGradient id="gtTableRim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a582d" />
            <stop offset="100%" stopColor="#593619" />
          </linearGradient>
          <linearGradient id="gtCopper" x1="0" y1="0" x2="1" y2="0.3">
            <stop offset="0%" stopColor="#77321a" />
            <stop offset="45%" stopColor="#df7f4e" />
            <stop offset="100%" stopColor="#5e2412" />
          </linearGradient>
          <filter id="gtShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="9" floodColor="#18120c" floodOpacity="0.2" />
          </filter>
        </defs>

        {/* Warm ambient overhead dining glow & woven rug */}
        <rect width="1280" height="760" fill="url(#gtRoomGlow)" />
        <ellipse cx="640" cy="390" rx="490" ry="285" fill="var(--turmeric)" opacity="0.1" />
        <ellipse cx="640" cy="390" rx="438" ry="248" stroke="var(--turmeric)" strokeWidth="2.5" strokeDasharray="18 12" opacity="0.22" />

        {/* Wooden dining chairs tucked under seated friends */}
        {visibleDiners.map((d, i) => (
          <ellipse
            key={`chair-${i}`}
            cx={d.x}
            cy={d.y + 18}
            rx="46"
            ry="34"
            fill="#694324"
            opacity="0.36"
          />
        ))}

        {/* Round Walnut Dining Table */}
        <g filter="url(#gtShadow)">
          <ellipse cx="640" cy="404" rx="284" ry="146" fill="url(#gtTableRim)" />
          <ellipse cx="640" cy="388" rx="282" ry="144" fill="url(#gtTableTop)" />
          <ellipse cx="640" cy="384" rx="258" ry="126" fill="#e6be8c" opacity="0.38" />
          {/* Warm centre runner mat */}
          <ellipse cx="640" cy="388" rx="146" ry="74" fill="#b8291e" opacity="0.14" />
        </g>

        {/* Individual place settings & plates in front of each friend */}
        {visibleDiners.map((d, i) => {
          const px = 640 + (d.x - 640) * 0.62;
          const py = 388 + (d.y - 388) * 0.62;
          return (
            <g key={`plate-${i}`} transform={`translate(${px}, ${py})`}>
              <ellipse rx="24" ry="15" fill="#fffaf0" opacity="0.92" />
              <ellipse rx="16" ry="10" fill="#d98e29" opacity="0.78" />
              <circle cx="-4" cy="-2" r="3" fill="#2d7a4c" />
              <circle cx="5" cy="1" r="2.8" fill="#b8291e" />
            </g>
          );
        })}

        {/* Shared Steaming Dishes + Animated Passing Curry Bowl */}
        <g transform="translate(596, 378)" filter="url(#gtShadow)">
          <g className="ap-pass-dish">
            <ellipse cx="0" cy="4" rx="34" ry="20" fill="url(#gtCopper)" />
            <ellipse cx="0" cy="-1" rx="30" ry="15" fill="#fffaf0" />
            <ellipse cx="0" cy="-1" rx="23" ry="11" fill="#d97a26" />
            <circle cx="-7" cy="-3" r="4" fill="#2d7a4c" />
            <circle cx="6" cy="0" r="3.5" fill="#f5c95e" />
            <path className="ap-steam-curl" d="M-4 -10 Q4 -26 -4 -42" stroke="#fffaf0" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          </g>
        </g>
        <g transform="translate(696, 396)" filter="url(#gtShadow)">
          <ellipse cx="0" cy="3" rx="30" ry="17" fill="#fffaf0" />
          <ellipse cx="0" cy="0" rx="23" ry="12" fill="#b8291e" opacity="0.88" />
          <circle cx="6" cy="-2" r="4" fill="#fffaf0" opacity="0.85" />
          <path className="ap-steam-curl-b" d="M4 -8 Q-4 -24 4 -40" stroke="#fffaf0" strokeWidth="3" strokeLinecap="round" opacity="0.48" />
        </g>
        {/* Warm tea / lassi tumblers */}
        <circle cx="540" cy="396" r="9" fill="#f5b83d" opacity="0.85" />
        <circle cx="746" cy="370" r="9" fill="#f5b83d" opacity="0.85" />

        {/* Real Seated Illustrated Diners (Friends & Family!) */}
        {visibleDiners.map((d, i) => {
          const animClass =
            d.anim === 'eat' ? 'ap-breathe-b' : d.anim === 'pass' ? 'ap-breathe-c' : 'ap-talk-bob';
          const realName = uniqueMembers[i];
          const armDir = d.x < 640 ? 1 : -1;
          return (
            <g key={`diner-${i}`} transform={`translate(${d.x}, ${d.y})`}>
              <g className={animClass} style={{ animationDelay: d.delay }}>
                {/* Shoulders & rounded tailored shirt */}
                <path
                  d="M-46 28 C-46 -10 -22 -24 0 -24 C22 -24 46 -10 46 28 Z"
                  fill={d.shirt}
                />
                <path d="M-14 -20 L0 -4 L14 -20 Z" fill={d.shirtDark} opacity="0.65" />

                {/* Jointed Arms Resting/Eating/Passing Towards Table */}
                <g className={d.anim === 'eat' ? 'ap-eat-raise' : ''}>
                  <path
                    d={`M${armDir * 24} -6 L${armDir * 52} 10 L${armDir * 44} 24 L${armDir * 16} 10 Z`}
                    fill={d.shirtDark}
                  />
                  <circle cx={armDir * 52} cy="16" r="9.5" fill={d.skin} />
                  {d.anim === 'eat' && (
                    <line
                      x1={armDir * 52}
                      y1="16"
                      x2={armDir * 38}
                      y2="-6"
                      stroke="#d8d1c7"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  )}
                </g>

                {/* Head & Hair */}
                <g className="ap-head-tilt-a" style={{ animationDelay: d.delay }}>
                  <circle cx="-22" cy="-28" r="6" fill={d.skin} />
                  <circle cx="22" cy="-28" r="6" fill={d.skin} />
                  <ellipse cx="0" cy="-30" rx="22" ry="25" fill={d.skin} />

                  {/* Distinct hairstyles */}
                  {d.hairStyle === 'bun' && (
                    <>
                      <circle cx="0" cy="-58" r="12" fill={d.hair} />
                      <path d="M-23 -32 C-24 -58 24 -58 23 -32 C12 -44 -12 -44 -23 -32 Z" fill={d.hair} />
                    </>
                  )}
                  {d.hairStyle === 'wavy' && (
                    <path d="M-25 -22 C-28 -58 28 -58 25 -22 C18 -42 -18 -42 -25 -22 Z" fill={d.hair} />
                  )}
                  {d.hairStyle === 'short' && (
                    <path d="M-22 -36 C-20 -58 20 -58 22 -36 C12 -46 -12 -46 -22 -36 Z" fill={d.hair} />
                  )}
                  {d.hairStyle === 'beard' && (
                    <>
                      <path d="M-22 -36 C-20 -58 20 -58 22 -36 C12 -46 -12 -46 -22 -36 Z" fill={d.hair} />
                      <path d="M-16 -16 C-12 -4 12 -4 16 -16 C8 -10 -8 -10 -16 -16 Z" fill={d.hair} opacity="0.88" />
                    </>
                  )}

                  {/* Blinking warm eyes & friendly smile */}
                  <g className="lk-blink" style={{ transformOrigin: '0px -30px', animationDelay: d.delay }}>
                    <circle cx="-8" cy="-30" r="2.6" fill="#231c18" />
                    <circle cx="8" cy="-30" r="2.6" fill="#231c18" />
                  </g>
                  <path d="M-7 -19 Q0 -13 7 -19" stroke="#7d4a2b" strokeWidth="2" strokeLinecap="round" />
                </g>

                {/* Crisp place-card name tag ONLY for joined real group members */}
                {realName && (
                  <g transform="translate(0, 44)">
                    <rect x="-54" y="-12" width="108" height="24" rx="12" fill="var(--paper-elevated)" opacity="0.92" />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fontSize="12"
                      fontFamily="monospace"
                      fontWeight="700"
                      fill="var(--ink)"
                    >
                      {realName.length > 12 ? `${realName.slice(0, 11)}…` : realName}
                    </text>
                  </g>
                )}
              </g>
            </g>
          );
        })}
      </svg>
    </PageBackdrop>
  );
}
