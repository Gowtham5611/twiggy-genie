'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';
import { UserAvatar } from '@/components/UserAvatar';

const DIET_SHELF_COLOR: Record<string, { main: string; light: string }> = {
  veg: { main: '#256c42', light: '#54aa77' },
  jain: { main: '#c98521', light: '#f0b857' },
  eggetarian: { main: '#b36b0e', light: '#e5a23e' },
  nonveg: { main: '#b8291e', light: '#e85d52' },
};

/**
 * Profile-only illustrated personal pantry backdrop:
 * - Warm wooden wainscoting panels + floating walnut shelves colored by diet.
 * - Soft-shaded spice & grain jars with glossy glass highlights.
 * - Locked allergen apothecary jar with brass padlock showing exact blocked count.
 * - User's waving avatar perched softly in open laptop margin space.
 */
export function ProfilePantryScene({
  diet,
  allergens,
  avatarPreset,
  hasAvatarUpload,
  avatarVersion,
}: {
  diet: string;
  allergens: string[];
  avatarPreset?: string | null;
  hasAvatarUpload?: boolean;
  avatarVersion?: number;
}) {
  const palette = DIET_SHELF_COLOR[diet] ?? DIET_SHELF_COLOR.veg!;

  return (
    <PageBackdrop scene="profile-pantry" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        <defs>
          <linearGradient id="ppWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#c89763" />
            <stop offset="100%" stopColor="#8e5e32" />
          </linearGradient>
          <linearGradient id="ppJarFill" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={palette.main} />
            <stop offset="42%" stopColor={palette.light} />
            <stop offset="100%" stopColor={palette.main} />
          </linearGradient>
          <linearGradient id="ppBrass" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffe194" />
            <stop offset="55%" stopColor="#c98521" />
            <stop offset="100%" stopColor="#805011" />
          </linearGradient>
          <filter id="ppShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#18120c" floodOpacity="0.16" />
          </filter>
        </defs>

        {/* Warm pantry plank wallpaper */}
        <rect width="1280" height="760" fill="var(--paper)" />
        <g stroke="var(--border)" strokeWidth="1.2" opacity="0.34">
          {[160, 320, 480, 640, 800, 960, 1120].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="760" />
          ))}
        </g>

        {/* Left Walnut Pantry Shelf + Soft-Shaded Diet Jars */}
        <g transform="translate(36, 170)" filter="url(#ppShadow)">
          <rect x="0" y="92" width="246" height="16" rx="4" fill="url(#ppWood)" />
          <rect x="24" y="108" width="12" height="18" rx="2" fill="#593a1d" opacity="0.55" />
          <rect x="208" y="108" width="12" height="18" rx="2" fill="#593a1d" opacity="0.55" />
          {[28, 94, 160].map((jx, i) => (
            <g key={jx} transform={`translate(${jx}, ${18 + (i % 2) * 4})`}>
              <g className="ap-breathe-a" style={{ animationDelay: `${i * 0.5}s` }}>
                <rect x="8" y="0" width="38" height="11" rx="3.5" fill="url(#ppWood)" />
                <rect x="2" y="11" width="50" height={63 - (i % 2) * 4} rx="11" fill="url(#ppJarFill)" opacity={0.78 + i * 0.08} />
                <rect x="9" y="19" width="6" height="36" rx="3" fill="#fffaf0" opacity="0.35" />
              </g>
            </g>
          ))}
        </g>

        {/* Lower Left Pantry Ceramic Bowl & Turmeric Tin */}
        <g transform="translate(36, 444)" className="hidden sm:block" filter="url(#ppShadow)">
          <rect x="0" y="92" width="246" height="16" rx="4" fill="url(#ppWood)" />
          <path d="M44 40 C44 82 118 82 118 40 Z" fill="#ebe0cd" />
          <ellipse cx="81" cy="40" rx="37" ry="10" fill="#fffaf0" />
          <rect x="148" y="24" width="56" height="68" rx="10" fill="#d69632" opacity="0.88" />
          <rect x="155" y="34" width="6" height="44" rx="3" fill="#fffaf0" opacity="0.3" />
          <rect x="152" y="14" width="48" height="10" rx="4" fill="url(#ppWood)" />
        </g>

        {/* Right Shelf with Locked Allergen Apothecary Jar */}
        <g transform="translate(1004, 210)" filter="url(#ppShadow)">
          <rect x="-12" y="114" width="256" height="16" rx="4" fill="url(#ppWood)" />
          <g transform="translate(56, 10)">
            <g className="ap-breathe-b">
              <rect x="12" y="20" width="84" height="84" rx="20" fill="var(--paper-elevated)" opacity="0.96" stroke="#b8291e" strokeWidth="2.5" />
              <rect x="20" y="4" width="68" height="18" rx="5" fill="#b8291e" />
              <rect x="22" y="32" width="8" height="52" rx="4" fill="#fffaf0" opacity="0.45" />
              {/* Brass Padlock icon */}
              <path d="M40 58 V46 A14 14 0 0 1 68 46 V58" stroke="url(#ppBrass)" strokeWidth="5" fill="none" />
              <rect x="34" y="58" width="40" height="28" rx="6" fill="url(#ppBrass)" />
              <circle cx="54" cy="70" r="3.5" fill="#543308" />
            </g>
          </g>
          <text x="112" y="156" textAnchor="middle" fontSize="13" fontFamily="monospace" fontWeight="700" fill="var(--chilli)">
            {allergens.length} LOCKED
          </text>
        </g>
      </svg>

      {/* Chosen Waving Avatar Positioned in Open Margin on Laptop */}
      <div className="kp-avatar-wave absolute bottom-16 right-10 hidden flex-col items-center gap-1 opacity-92 lg:flex">
        <UserAvatar
          preset={avatarPreset}
          hasUpload={hasAvatarUpload}
          size={88}
          cacheKey={avatarVersion}
        />
        <span className="rounded-full border border-[var(--border)] bg-[var(--paper-elevated)]/92 px-3 py-0.5 font-ticket text-[11px] font-bold capitalize text-[var(--ink)] shadow-sm">
          {diet} pantry
        </span>
      </div>
    </PageBackdrop>
  );
}
