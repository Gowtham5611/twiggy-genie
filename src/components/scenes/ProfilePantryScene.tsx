'use client';

import { UserAvatar } from '@/components/UserAvatar';
import { useSceneMotion } from '@/components/scenes/useSceneMotion';

const DIET_SHELF_COLOR: Record<string, string> = {
  veg: '#1e5e39',
  jain: '#c98521',
  eggetarian: '#a66509',
  nonveg: '#b8291e',
};

const DIET_SHELF_LABEL: Record<string, string> = {
  veg: 'Veggies & grains shelf',
  jain: 'Pure Jain pantry (no onion/garlic)',
  eggetarian: 'Veg + egg shelf',
  nonveg: 'All-access chef shelf',
};

/**
 * Profile-only unique scene: personal pantry where chosen avatar waves,
 * selected allergens drop into a locked jar, and diet updates the shelf.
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
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();
  const shelfColor = DIET_SHELF_COLOR[diet] ?? '#1e5e39';

  return (
    <section
      ref={ref}
      aria-label="Personal pantry scene"
      data-scene="profile-pantry"
      data-paused={paused ? 'true' : 'false'}
      className={`mb-5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--paper)] p-4 ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-ticket text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Personal Pantry · {DIET_SHELF_LABEL[diet] ?? diet}
        </span>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="rounded border border-[var(--border)] px-2 py-0.5 font-ticket text-[10px] text-[var(--ink-muted)]"
        >
          {reduced ? 'Animate' : 'Pause'}
        </button>
      </div>

      <div className="mt-3 grid items-center gap-4 sm:grid-cols-[auto_1fr_auto]">
        {/* Waving chosen avatar */}
        <div className="flex flex-col items-center gap-1">
          <div className="kp-avatar-wave">
            <UserAvatar
              preset={avatarPreset}
              hasUpload={hasAvatarUpload}
              size={58}
              cacheKey={avatarVersion}
            />
          </div>
          <span className="font-ticket text-[10px] text-[var(--ink-muted)]">You</span>
        </div>

        {/* Dynamic diet shelf */}
        <div className="rounded-lg border border-[var(--border)] bg-[var(--paper-elevated)] p-3">
          <div className="flex items-end justify-around gap-2 pb-1">
            {['Jar 1', 'Jar 2', 'Jar 3'].map((j, i) => (
              <div
                key={j}
                className="flex flex-col items-center"
                style={{ opacity: diet === 'jain' && i === 2 ? 0.55 : 1 }}
              >
                <div className="h-2.5 w-6 rounded-t border border-[#1b1917] bg-[#d8cebe]" />
                <div
                  className="h-9 w-8 rounded-b border-2 border-[#1b1917]"
                  style={{ backgroundColor: shelfColor, opacity: 0.72 + i * 0.12 }}
                />
              </div>
            ))}
          </div>
          <div className="h-2.5 w-full rounded bg-[#9f7041] shadow-inner" />
          <p className="mt-1.5 text-center font-ticket text-[11px] font-semibold capitalize text-[var(--ink)]">
            {diet} pantry active
          </p>
        </div>

        {/* Locked Allergen Jar */}
        <div className="flex flex-col items-center rounded-lg border-2 border-[var(--chilli)]/45 bg-[var(--chilli)]/5 px-3 py-2">
          <svg viewBox="0 0 64 56" className="h-12 w-14" fill="none">
            <rect x="14" y="14" width="36" height="36" rx="8" fill="var(--paper-elevated)" stroke="#b8291e" strokeWidth="2.4" />
            <rect x="18" y="6" width="28" height="9" rx="3" fill="#b8291e" />
            {/* Lock icon */}
            <path d="M27 30 V25 A5 5 0 0 1 37 25 V30" stroke="#b8291e" strokeWidth="2.2" />
            <rect x="24" y="30" width="16" height="12" rx="3" fill="#b8291e" />
          </svg>
          <span className="font-ticket text-[10px] font-bold text-[var(--chilli)]">
            {allergens.length} Locked
          </span>
          {allergens.length > 0 && (
            <span className="max-w-[100px] truncate text-[10px] text-[var(--ink-muted)]">
              {allergens.join(', ')}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
