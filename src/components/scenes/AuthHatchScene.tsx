'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

export type HatchMood = 'idle' | 'password' | 'success' | 'error';

/**
 * Login & Signup V2 full-screen warm red app-splash backdrop:
 * - Floating basil leaves, tomatoes, and rising steam.
 * - Continuous delivery rider crossing the bottom road.
 * - Strictly transform + opacity only, pointer-events-none, pauses when tab hidden.
 */
export function AuthHatchScene({ mood }: { mood: HatchMood }) {
  return (
    <PageBackdrop
      scene="auth-splash"
      className="bg-gradient-to-br from-[#c93024] via-[#a32017] to-[#5e100b]"
    >
      <div
        className="absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 20% 25%, rgba(255, 200, 110, 0.36), transparent 46%), radial-gradient(circle at 80% 70%, rgba(255, 115, 75, 0.3), transparent 50%)',
        }}
      />

      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        data-mood={mood}
        fill="none"
      >
        {/* Top-left floating basil leaf */}
        <g transform="translate(74, 92)">
          <g className="splash-float-a">
            <path d="M0 32 C12 2 46 0 58 24 C38 44 14 48 0 32 Z" fill="#2e7d47" stroke="#163c22" strokeWidth="2.4" />
            <path d="M4 30 Q26 22 50 24" stroke="#6fd199" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          </g>
        </g>

        {/* Top-right tomato slice */}
        <g transform="translate(1124, 96)" className="scene-desktop-only">
          <g className="splash-float-b">
            <circle cx="34" cy="34" r="28" fill="#e53935" stroke="#5f1210" strokeWidth="3" />
            <circle cx="34" cy="34" r="20" fill="#ff7369" opacity="0.85" />
            <ellipse cx="26" cy="28" rx="6" ry="3.5" fill="#ffd166" transform="rotate(-25 26 28)" />
            <ellipse cx="42" cy="40" rx="6" ry="3.5" fill="#ffd166" transform="rotate(25 42 40)" />
          </g>
        </g>

        {/* Mid-left cherry tomato */}
        <g transform="translate(52, 500)">
          <g className="splash-float-c">
            <circle cx="22" cy="22" r="18" fill="#d92c24" stroke="#5b120f" strokeWidth="2.4" />
            <circle cx="15" cy="15" r="4.5" fill="#ffafa8" opacity="0.7" />
            <path d="M22 4 L18 -5 M22 4 L27 -4" stroke="#2e7d47" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </g>

        {/* Bottom-right basil leaf */}
        <g transform="translate(1148, 520)" className="hidden sm:block">
          <g className="splash-float-a">
            <path d="M0 28 C18 -2 54 -4 66 22 C44 46 16 50 0 28 Z" fill="#286e3e" stroke="#14361f" strokeWidth="2.4" />
            <path d="M4 26 Q32 18 58 20" stroke="#7ce0a5" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          </g>
        </g>

        {/* Subtle glowing rings */}
        <circle cx="290" cy="370" r="215" stroke="#fff3de" strokeWidth="1.5" strokeDasharray="8 14" opacity="0.16" />

        {/* Bottom road strip + rider crossing continuously */}
        <rect x="0" y="690" width="1280" height="70" fill="#2b0c09" opacity="0.55" />
        <line x1="0" y1="726" x2="1280" y2="726" stroke="#fde8cc" strokeWidth="3" strokeDasharray="28 22" opacity="0.45" />
        <g transform="translate(0, 668)">
          <g className="hs-rider-loop">
            <polygon points="78,24 162,4 162,46" fill="#ffe18c" opacity="0.34" />
            <rect x="0" y="6" width="28" height="24" rx="4" fill="#f2b959" stroke="#1b1917" strokeWidth="2.2" />
            <circle cx="42" cy="-2" r="9.5" fill="#fffaf0" stroke="#1b1917" strokeWidth="2" />
            <path d="M34 8 L50 8 L54 24 L32 24 Z" fill="#1e5e39" stroke="#1b1917" strokeWidth="2" />
            <path d="M20 38 L70 38 L78 20" stroke="#fffaf0" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="22" cy="43" r="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.6" />
            <circle cx="68" cy="43" r="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.6" />
          </g>
        </g>
      </svg>
    </PageBackdrop>
  );
}

/**
 * Friendly chef peeking right OVER the top edge of the login/signup form card:
 * - Covers eyes while password field is focused
 * - Thumbs-up + green check on success
 * - Shakes head on error
 */
export function FormPeekChef({ mood }: { mood: HatchMood }) {
  return (
    <div
      aria-hidden="true"
      data-chef-mood={mood}
      className="pointer-events-none relative z-20 -mb-6 flex justify-center"
    >
      <svg viewBox="0 0 180 86" className="h-[72px] w-[150px] drop-shadow-md" fill="none">
        <g transform="translate(90, 56)">
          <g className={mood === 'error' ? 'lk-head-shake' : 'lk-bob'}>
            {/* Chef coat peeking rim */}
            <path d="M-38 30 C-36 14 -20 10 0 10 C20 10 36 14 38 30 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.4" />
            {/* Head */}
            <circle cx="0" cy="-6" r="24" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.4" />
            {/* Puffy toque hat */}
            <path d="M-24 -22 C-34 -28 -32 -48 -14 -48 C-8 -58 8 -58 14 -48 C32 -48 34 -28 24 -22 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
            {/* Cheeks */}
            <ellipse cx="-12" cy="0" rx="4.5" ry="2.5" fill="#e67f6e" opacity="0.5" />
            <ellipse cx="12" cy="0" rx="4.5" ry="2.5" fill="#e67f6e" opacity="0.5" />

            {/* Eyes & mouth */}
            {mood !== 'password' && (
              <g className="lk-blink" style={{ transformOrigin: '0px -8px' }}>
                <circle cx="-8" cy="-8" r="2.8" fill="#1b1917" />
                <circle cx="8" cy="-8" r="2.8" fill="#1b1917" />
              </g>
            )}
            {mood === 'error' ? (
              <path d="M-8 6 Q0 0 8 6" stroke="#b8291e" strokeWidth="2.6" strokeLinecap="round" />
            ) : (
              <path d="M-9 2 Q0 10 9 2" stroke="#1b1917" strokeWidth="2.4" strokeLinecap="round" />
            )}

            {/* Hands covering eyes when password focused */}
            {mood === 'password' && (
              <g>
                <ellipse cx="-10" cy="-8" rx="9.5" ry="7.5" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.2" />
                <ellipse cx="10" cy="-8" rx="9.5" ry="7.5" fill="#f3c59f" stroke="#1b1917" strokeWidth="2.2" />
              </g>
            )}

            {/* Resting hands gripping card edge when idle */}
            {mood === 'idle' && (
              <g>
                <ellipse cx="-32" cy="24" rx="9" ry="6" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
                <ellipse cx="32" cy="24" rx="9" ry="6" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
              </g>
            )}

            {/* Thumbs-up + check badge on success */}
            {mood === 'success' && (
              <g transform="translate(38, -2)">
                <g className="lk-hand-wave">
                  <rect x="-6" y="-4" width="14" height="16" rx="5" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
                  <rect x="-2" y="-16" width="7" height="14" rx="3.5" fill="#f3c59f" stroke="#1b1917" strokeWidth="2" />
                  <circle cx="16" cy="-16" r="9" fill="#1e5e39" stroke="#fffaf0" strokeWidth="1.8" />
                  <path d="M12 -16 L15 -13 L20 -19" stroke="#fffaf0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                </g>
              </g>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}

/**
 * Splash brand & bouncing food trio (Dosa, layer-assembling Burger, steaming Bowl, Samosa).
 */
export function AuthSplashArt({ mood }: { mood: HatchMood }) {
  const statusText =
    mood === 'password'
      ? 'Chef covered his eyes — password stays private and hashed.'
      : mood === 'success'
        ? 'Thumbs up! Opening your kitchen pass…'
        : mood === 'error'
          ? 'Oops — check your details and try again.'
          : 'Safe ordering with diet & allergy checks on every ticket.';

  return (
    <div
      data-auth-mood={mood}
      className="flex flex-col items-center justify-center px-4 pb-3 pt-4 text-center text-white lg:items-start lg:px-8 lg:pb-12 lg:pt-8 lg:text-left"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3 py-1 font-ticket text-[11px] uppercase tracking-widest text-amber-100 backdrop-blur-sm">
        <span className="h-2 w-2 rounded-full bg-emerald-300" />
        <span>Kitchen Pass Auth</span>
      </div>

      <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight drop-shadow-sm sm:text-5xl lg:text-6xl">
        Twiggy Genie
      </h2>
      <p className="mt-1.5 max-w-md text-xs text-amber-50/90 sm:text-base">
        {statusText}
      </p>

      {/* Bouncing drop-in foods + assembling burger layers + rising steam */}
      <div className="mt-3 flex items-end justify-center gap-2 sm:gap-4 lg:mt-8 lg:justify-start">
        {/* Dropping Dosa */}
        <svg viewBox="0 0 110 96" className="auth-drop-1 h-16 w-20 drop-shadow-lg sm:h-24 sm:w-28 lg:h-28 lg:w-32" fill="none">
          <ellipse cx="55" cy="72" rx="44" ry="15" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.8" />
          <path d="M12 62 L84 22 L96 44 L24 76 Z" fill="#e5a238" stroke="#1b1917" strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="34" cy="34" r="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
        </svg>

        {/* Assembling Layer-by-Layer Burger */}
        <svg viewBox="0 0 124 114" className="auth-drop-2 h-20 w-24 drop-shadow-xl sm:h-28 sm:w-32 lg:h-36 lg:w-36" fill="none">
          <g className="burger-l1">
            <rect x="16" y="76" width="92" height="20" rx="10" fill="#d99432" stroke="#1b1917" strokeWidth="3" />
            <rect x="12" y="60" width="100" height="17" rx="8" fill="#63331c" stroke="#1b1917" strokeWidth="2.8" />
          </g>
          <g className="burger-l2">
            <path d="M18 56 H106 L94 69 L80 60 L62 72 L46 60 L28 67 Z" fill="#ffd154" stroke="#1b1917" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M10 52 Q24 44 38 52 T66 52 T94 52 T114 52" stroke="#3aa862" strokeWidth="8" strokeLinecap="round" />
            <rect x="18" y="42" width="88" height="8" rx="4" fill="#d92c24" stroke="#1b1917" strokeWidth="2" />
          </g>
          <g className="burger-l3">
            <path d="M14 44 C14 14 110 14 110 44 Z" fill="#e6a33e" stroke="#1b1917" strokeWidth="3" />
            <ellipse cx="44" cy="26" rx="3.5" ry="2" fill="#fff6e0" transform="rotate(-18 44 26)" />
            <ellipse cx="64" cy="21" rx="3.5" ry="2" fill="#fff6e0" />
            <ellipse cx="82" cy="28" rx="3.5" ry="2" fill="#fff6e0" transform="rotate(20 82 28)" />
          </g>
        </svg>

        {/* Dropping Hot Curry Bowl with Steam */}
        <svg viewBox="0 0 108 98" className="auth-drop-3 h-16 w-20 drop-shadow-lg sm:h-24 sm:w-28 lg:h-28 lg:w-32" fill="none">
          <path className="lk-steam" d="M40 24 Q46 12 40 2" stroke="#fff6e0" strokeWidth="3" strokeLinecap="round" opacity="0.82" />
          <path className="lk-steam lk-delay-1" d="M64 26 Q58 14 64 4" stroke="#fff6e0" strokeWidth="3" strokeLinecap="round" opacity="0.78" />
          <path d="M12 44 C12 74 30 84 54 84 C78 84 96 74 96 44 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.8" />
          <ellipse cx="54" cy="44" rx="42" ry="12" fill="#e07a24" stroke="#1b1917" strokeWidth="2.6" />
          <circle cx="42" cy="43" r="5" fill="#1e5e39" />
          <circle cx="62" cy="40" r="5.5" fill="#fffaf0" />
        </svg>

        {/* Dropping Samosa (tablet/laptop) */}
        <svg viewBox="0 0 80 80" className="auth-drop-4 hidden h-16 w-16 drop-shadow-lg sm:block lg:h-20 lg:w-20" fill="none">
          <polygon points="40,12 72,62 8,62" fill="#d9942a" stroke="#1b1917" strokeWidth="3" strokeLinejoin="round" />
          <path d="M26 52 L54 52" stroke="#8f5829" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      </div>
    </div>
  );
}
