'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';
import { UserAvatar } from '@/components/UserAvatar';

const DIET_SHELF_COLOR: Record<string, string> = {
  veg: '#1e5e39',
  jain: '#c98521',
  eggetarian: '#a66509',
  nonveg: '#b8291e',
};

/**
 * Profile-only full-screen personal pantry shelves backdrop:
 * displays wooden pantry shelves colored by diet, a locked allergen jar,
 * and the user's chosen waving avatar floating in open margin space.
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
  const shelfColor = DIET_SHELF_COLOR[diet] ?? '#1e5e39';

  return (
    <PageBackdrop scene="profile-pantry" className="bg-[var(--paper)]">
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        fill="none"
      >
        {/* Warm pantry plank wallpaper */}
        <rect width="1280" height="760" fill="var(--paper)" />
        <g stroke="var(--border)" strokeWidth="1.5" opacity="0.38">
          {[160, 320, 480, 640, 800, 960, 1120].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="760" />
          ))}
        </g>

        {/* Left Wooden Pantry Shelf + Diet Jars */}
        <g transform="translate(36, 170)" opacity="0.72">
          <rect x="0" y="92" width="240" height="18" rx="4" fill="#9f7041" stroke="#4e3b2b" strokeWidth="2.5" />
          {[28, 92, 156].map((jx, i) => (
            <g key={jx} transform={`translate(${jx}, 18)`}>
              <g className="lk-bob" style={{ animationDelay: `${i * 0.45}s` }}>
                <rect x="8" y="0" width="38" height="12" rx="4" fill="#d8cebe" stroke="#1b1917" strokeWidth="2" />
                <rect x="2" y="12" width="50" height="62" rx="10" fill={shelfColor} opacity={0.62 + i * 0.14} stroke="#1b1917" strokeWidth="2.2" />
              </g>
            </g>
          ))}
        </g>

        {/* Lower Left Shelf */}
        <g transform="translate(36, 440)" className="hidden sm:block" opacity="0.65">
          <rect x="0" y="92" width="240" height="18" rx="4" fill="#9f7041" stroke="#4e3b2b" strokeWidth="2.5" />
          <path d="M56 36 C56 76 116 76 116 36 Z" fill="#e5d6bd" stroke="#1b1917" strokeWidth="2.4" />
          <rect x="148" y="24" width="52" height="68" rx="8" fill="#c98521" opacity="0.8" stroke="#1b1917" strokeWidth="2.2" />
        </g>

        {/* Right Shelf with Locked Allergen Jar */}
        <g transform="translate(1010, 210)" opacity="0.75">
          <rect x="-12" y="114" width="250" height="18" rx="4" fill="#9f7041" stroke="#4e3b2b" strokeWidth="2.5" />
          <g transform="translate(56, 10)">
            <rect x="12" y="20" width="84" height="84" rx="18" fill="var(--paper-elevated)" stroke="#b8291e" strokeWidth="3.6" />
            <rect x="22" y="4" width="64" height="18" rx="5" fill="#b8291e" />
            <path d="M40 58 V46 A14 14 0 0 1 68 46 V58" stroke="#b8291e" strokeWidth="4.5" />
            <rect x="34" y="58" width="40" height="28" rx="6" fill="#b8291e" />
          </g>
          <text x="110" y="158" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill="var(--chilli)">
            {allergens.length} LOCKED
          </text>
        </g>
      </svg>

      {/* Chosen Waving Avatar Positioned in Open Margin on Laptop */}
      <div className="kp-avatar-wave absolute right-10 bottom-16 hidden flex-col items-center gap-1 opacity-90 lg:flex">
        <UserAvatar
          preset={avatarPreset}
          hasUpload={hasAvatarUpload}
          size={88}
          cacheKey={avatarVersion}
        />
        <span className="rounded-full border border-[var(--border)] bg-[var(--paper-elevated)]/90 px-2.5 py-0.5 font-ticket text-[11px] font-bold capitalize text-[var(--ink)]">
          {diet} pantry
        </span>
      </div>
    </PageBackdrop>
  );
}
