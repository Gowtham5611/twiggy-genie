'use client';

import { useSceneMotion } from '@/components/scenes/useSceneMotion';

export type HatchMood = 'idle' | 'password' | 'success' | 'error';

const HATCH_LABELS: Record<HatchMood, string> = {
  idle: 'Chef is peeking through the serving hatch — ready when you are!',
  password: 'Hands over eyes — your password stays private.',
  success: 'Welcome in! Opening your kitchen pass…',
  error: 'Oops — check your details and try again.',
};

/**
 * Login/Signup-only unique scene: a serving hatch with a peeking chef who
 * covers their eyes during password entry, waves on success, and shakes on error.
 */
export function AuthHatchScene({ mood }: { mood: HatchMood }) {
  const { ref, reduced, paused, toggleReduce } = useSceneMotion<HTMLElement>();

  return (
    <section
      ref={ref}
      aria-label="Serving hatch animation"
      data-scene="auth-hatch"
      data-mood={mood}
      data-paused={paused ? 'true' : 'false'}
      className={`mb-5 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--paper)] ${
        paused ? 'scene-paused' : ''
      }`}
    >
      <div className="h-32 w-full overflow-hidden">
        <svg viewBox="0 0 360 130" className="h-full w-full" fill="none">
          {/* Serving hatch wooden frame */}
          <rect x="0" y="0" width="360" height="130" fill="var(--paper)" />
          <rect x="86" y="14" width="188" height="96" rx="14" fill="#2c2420" stroke="#4e3b2b" strokeWidth="6" />
          {/* Striped awning */}
          <path d="M76 26 L94 8 L266 8 L284 26 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2" />

          {/* Chef peeking through the hatch */}
          <g transform="translate(180, 68)">
            <g className={mood === 'error' ? 'lk-head-shake' : 'lk-bob'}>
              {/* Coat shoulders */}
              <path d="M-38 42 C-36 18 -20 12 0 12 C20 12 36 18 38 42 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
              <path d="M-14 14 L0 26 L14 14 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="1.6" />
              {/* Head */}
              <circle cx="0" cy="-6" r="24" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.2" />
              {/* Puffy hat */}
              <path d="M-24 -22 C-34 -28 -32 -48 -14 -48 C-8 -60 8 -60 14 -48 C32 -48 34 -28 24 -22 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
              {/* Eyes / expression */}
              {mood !== 'password' && (
                <g className="lk-blink" style={{ transformOrigin: '0px -8px' }}>
                  <circle cx="-8" cy="-8" r="2.8" fill="#1b1917" />
                  <circle cx="8" cy="-8" r="2.8" fill="#1b1917" />
                </g>
              )}
              {mood === 'error' ? (
                <path d="M-8 6 Q0 0 8 6" stroke="#b8291e" strokeWidth="2.4" strokeLinecap="round" />
              ) : (
                <path d="M-9 2 Q0 10 9 2" stroke="#1b1917" strokeWidth="2.4" strokeLinecap="round" />
              )}

              {/* Hands covering eyes when typing password */}
              {mood === 'password' && (
                <g>
                  <ellipse cx="-10" cy="-8" rx="9" ry="7" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
                  <ellipse cx="10" cy="-8" rx="9" ry="7" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
                </g>
              )}

              {/* Waving hand on success */}
              {mood === 'success' && (
                <g transform="translate(34, -2)" className="lk-hand-wave">
                  <circle cx="0" cy="-6" r="8" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
                  <text x="14" y="-12" fontSize="14" fill="#1e5e39">✓</text>
                </g>
              )}
            </g>
          </g>

          {/* Hatch wooden ledge */}
          <rect x="64" y="106" width="232" height="12" rx="4" fill="#c89763" stroke="#4e3b2b" strokeWidth="2.2" />
        </svg>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--paper-elevated)] px-3 py-1.5 text-xs text-[var(--ink-muted)]">
        <span>{HATCH_LABELS[mood]}</span>
        <button
          type="button"
          aria-pressed={reduced}
          onClick={toggleReduce}
          className="shrink-0 rounded border border-[var(--border)] px-1.5 py-0.5 font-ticket text-[10px]"
        >
          {reduced ? 'Animate' : 'Pause'}
        </button>
      </div>
    </section>
  );
}
