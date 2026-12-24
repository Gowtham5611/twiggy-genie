'use client';

/**
 * Lightweight CSS 3D tossing-wok loader with real step text.
 * Uses transform & opacity only; respects prefers-reduced-motion.
 */
export function WokLoader3D({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--paper-elevated)] px-3.5 py-2 font-ticket text-xs shadow-sm"
    >
      <div className="relative h-8 w-10 shrink-0" aria-hidden="true">
        {/* Rising steam */}
        <span className="kp-steam absolute left-3 top-0 h-2 w-0.5 rounded-full bg-[var(--ink-muted)]" />
        <span className="kp-steam kp-steam-delay absolute left-5 top-0 h-2.5 w-0.5 rounded-full bg-[var(--chilli)]" />
        {/* Tossing wok + spice speck */}
        <svg viewBox="0 0 48 36" className="kp-wok-toss h-8 w-10" fill="none">
          <circle cx="22" cy="11" r="2.2" fill="#b8291e" />
          <circle cx="28" cy="9" r="1.8" fill="#1e5e39" />
          <circle cx="17" cy="13" r="1.6" fill="#a66509" />
          <path
            d="M8 20 C8 29 14 32 23 32 C32 32 37 29 37 20 Z"
            fill="#1b1917"
            stroke="#524b42"
            strokeWidth="1.5"
          />
          <path d="M36 22 L46 16" stroke="#b8291e" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      </div>
      <div className="min-w-0">
        <p className="truncate font-semibold text-[var(--ink)]">{label}</p>
        <p className="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
          Live Kitchen Step
        </p>
      </div>
    </div>
  );
}
