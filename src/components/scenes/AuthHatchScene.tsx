'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

export type HatchMood = 'idle' | 'password' | 'success' | 'error';

/**
 * Login & Signup full-screen app-splash backdrop:
 * - Warm red gradient (deeper spiced crimson in dark mode).
 * - Floating original SVG basil leaves and cherry tomatoes.
 * - Strictly transform + opacity only, pointer-events-none, pauses when tab hidden.
 */
export function AuthHatchScene({ mood }: { mood: HatchMood }) {
  return (
    <PageBackdrop
      scene="auth-splash"
      className="bg-gradient-to-br from-[#c93024] via-[#a62219] to-[#68120d]"
    >
      {/* Subtle radial glow pools */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 22% 28%, rgba(255, 200, 110, 0.35), transparent 46%), radial-gradient(circle at 78% 72%, rgba(255, 110, 75, 0.3), transparent 50%)',
        }}
      />

      {/* Floating Original SVG Basil Leaves & Tomatoes */}
      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        data-mood={mood}
        fill="none"
      >
        {/* Top-left floating basil leaf */}
        <g transform="translate(80, 90)">
          <g className="splash-float-a">
            <path d="M0 32 C12 2 46 0 58 24 C38 44 14 48 0 32 Z" fill="#2e7d47" stroke="#163c22" strokeWidth="2.4" />
            <path d="M4 30 Q26 22 50 24" stroke="#6fd199" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          </g>
        </g>

        {/* Top-right tomato slice */}
        <g transform="translate(1110, 110)" className="scene-desktop-only">
          <g className="splash-float-b">
            <circle cx="34" cy="34" r="28" fill="#e53935" stroke="#5f1210" strokeWidth="3" />
            <circle cx="34" cy="34" r="20" fill="#ff7369" opacity="0.85" />
            <ellipse cx="26" cy="28" rx="6" ry="3.5" fill="#ffd166" transform="rotate(-25 26 28)" />
            <ellipse cx="42" cy="40" rx="6" ry="3.5" fill="#ffd166" transform="rotate(25 42 40)" />
            <ellipse cx="42" cy="26" rx="5" ry="3" fill="#ffd166" transform="rotate(35 42 26)" />
          </g>
        </g>

        {/* Mid-left cherry tomato */}
        <g transform="translate(56, 520)">
          <g className="splash-float-c">
            <circle cx="24" cy="24" r="20" fill="#d92c24" stroke="#5b120f" strokeWidth="2.5" />
            <circle cx="17" cy="17" r="5" fill="#ffafa8" opacity="0.7" />
            <path d="M24 4 L20 -6 M24 4 L29 -5 M24 4 L24 -8" stroke="#2e7d47" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </g>

        {/* Bottom-right floating leaf */}
        <g transform="translate(1140, 560)" className="hidden sm:block">
          <g className="splash-float-a">
            <path d="M0 28 C18 -2 54 -4 66 22 C44 46 16 50 0 28 Z" fill="#286e3e" stroke="#14361f" strokeWidth="2.4" />
            <path d="M4 26 Q32 18 58 20" stroke="#7ce0a5" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          </g>
        </g>

        {/* Subtle glowing ring accents */}
        <circle cx="290" cy="390" r="210" stroke="#fff3de" strokeWidth="1.5" strokeDasharray="8 14" opacity="0.16" />
        <circle cx="980" cy="220" r="150" stroke="#ffe1a8" strokeWidth="1.2" opacity="0.14" className="hidden sm:block" />
      </svg>
    </PageBackdrop>
  );
}

/**
 * Splash brand & stacked food illustration panel (Burger, Dosa, and Bowl rising in).
 * Left side on laptop; compact top banner on mobile right above the bottom-sheet form.
 */
export function AuthSplashArt({ mood }: { mood: HatchMood }) {
  const statusText =
    mood === 'password'
      ? 'Password stays private and hashed.'
      : mood === 'success'
        ? 'Welcome in! Opening your kitchen pass…'
        : mood === 'error'
          ? 'Please check your details and try again.'
          : 'Safe ordering with diet & allergy checks on every ticket.';

  return (
    <div
      data-auth-mood={mood}
      className={`flex flex-col items-center justify-center px-4 pb-6 pt-6 text-center text-white lg:items-start lg:px-8 lg:pb-12 lg:pt-12 lg:text-left ${
        mood === 'error' ? 'lk-head-shake' : ''
      }`}
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/12 px-3.5 py-1 font-ticket text-xs uppercase tracking-widest text-amber-100 backdrop-blur-sm">
        <span className="h-2 w-2 rounded-full bg-emerald-300" />
        <span>Kitchen Pass Auth</span>
      </div>

      <h2 className="mt-3 font-display text-4xl font-extrabold tracking-tight drop-shadow-sm sm:text-5xl lg:text-6xl">
        Twiggy Genie
      </h2>
      <p className="mt-2 max-w-md text-sm text-amber-50/90 sm:text-base">
        {statusText}
      </p>

      {/* Stacked Original SVG Food Trio: Dosa, Burger & Bowl rising in */}
      <div className="mt-5 flex items-end justify-center gap-3 sm:gap-5 lg:mt-8 lg:justify-start">
        {/* Rising Dosa */}
        <svg viewBox="0 0 110 96" className="splash-rise-1 h-20 w-24 drop-shadow-lg sm:h-24 sm:w-28 lg:h-28 lg:w-32" fill="none">
          <ellipse cx="55" cy="72" rx="44" ry="15" fill="#1e5e39" stroke="#1b1917" strokeWidth="2.8" />
          <path d="M12 62 L84 22 L96 44 L24 76 Z" fill="#e5a238" stroke="#1b1917" strokeWidth="2.8" strokeLinejoin="round" />
          <circle cx="34" cy="34" r="10" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.2" />
          <circle cx="52" cy="24" r="8" fill="#c94335" stroke="#1b1917" strokeWidth="2" />
        </svg>

        {/* Rising Burger (centerpiece) */}
        <svg viewBox="0 0 124 114" className="splash-rise-2 h-24 w-28 drop-shadow-xl sm:h-28 sm:w-32 lg:h-36 lg:w-36" fill="none">
          {/* Bottom bun */}
          <rect x="16" y="76" width="92" height="20" rx="10" fill="#d99432" stroke="#1b1917" strokeWidth="3" />
          {/* Patty */}
          <rect x="12" y="60" width="100" height="17" rx="8" fill="#63331c" stroke="#1b1917" strokeWidth="2.8" />
          {/* Melted cheese */}
          <path d="M18 56 H106 L94 69 L80 60 L62 72 L46 60 L28 67 Z" fill="#ffd154" stroke="#1b1917" strokeWidth="2.2" strokeLinejoin="round" />
          {/* Crisp lettuce */}
          <path d="M10 52 Q24 44 38 52 T66 52 T94 52 T114 52" stroke="#3aa862" strokeWidth="8" strokeLinecap="round" />
          {/* Tomato layer */}
          <rect x="18" y="42" width="88" height="8" rx="4" fill="#d92c24" stroke="#1b1917" strokeWidth="2" />
          {/* Sesame top bun */}
          <path d="M14 44 C14 14 110 14 110 44 Z" fill="#e6a33e" stroke="#1b1917" strokeWidth="3" />
          <ellipse cx="44" cy="26" rx="3.5" ry="2" fill="#fff6e0" transform="rotate(-18 44 26)" />
          <ellipse cx="64" cy="21" rx="3.5" ry="2" fill="#fff6e0" />
          <ellipse cx="82" cy="28" rx="3.5" ry="2" fill="#fff6e0" transform="rotate(20 82 28)" />
        </svg>

        {/* Rising Hot Curry Bowl */}
        <svg viewBox="0 0 108 98" className="splash-rise-3 h-20 w-24 drop-shadow-lg sm:h-24 sm:w-28 lg:h-28 lg:w-32" fill="none">
          <path className="lk-steam" d="M40 24 Q46 12 40 2" stroke="#fff6e0" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          <path className="lk-steam lk-delay-1" d="M64 26 Q58 14 64 4" stroke="#fff6e0" strokeWidth="3" strokeLinecap="round" opacity="0.75" />
          <path d="M12 44 C12 74 30 84 54 84 C78 84 96 74 96 44 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="2.8" />
          <ellipse cx="54" cy="44" rx="42" ry="12" fill="#e07a24" stroke="#1b1917" strokeWidth="2.6" />
          <circle cx="42" cy="43" r="5" fill="#1e5e39" />
          <circle cx="62" cy="40" r="5.5" fill="#fffaf0" />
          <circle cx="72" cy="46" r="4" fill="#b8291e" />
        </svg>
      </div>
    </div>
  );
}
