'use client';

import { PageBackdrop } from '@/components/scenes/PageBackdrop';

export type HatchMood = 'idle' | 'password' | 'success' | 'error';

/**
 * Login & Signup warm spiced-crimson app-splash backdrop:
 * - Soft-shaded floating basil leaves, tomato slices, glowing atmosphere rings.
 * - Continuous delivery rider crossing the bottom road with spinning spoked wheels.
 * - Strictly transform + opacity only, pointer-events-none, pauses when tab hidden.
 */
export function AuthHatchScene({ mood }: { mood: HatchMood }) {
  return (
    <PageBackdrop
      scene="auth-splash"
      className="bg-gradient-to-br from-[#b82c21] via-[#8f1c14] to-[#4b0e0a]"
    >
      <div
        className="absolute inset-0 opacity-50"
        style={{
          background:
            'radial-gradient(circle at 18% 22%, rgba(255, 208, 128, 0.34), transparent 46%), radial-gradient(circle at 82% 72%, rgba(255, 118, 72, 0.28), transparent 50%)',
        }}
      />

      <svg
        viewBox="0 0 1280 760"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full"
        data-mood={mood}
        fill="none"
      >
        <defs>
          <linearGradient id="ahBasil" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#46a366" />
            <stop offset="100%" stopColor="#1b5431" />
          </linearGradient>
          <radialGradient id="ahTomato" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ff7369" />
            <stop offset="65%" stopColor="#d92b24" />
            <stop offset="100%" stopColor="#85130f" />
          </radialGradient>
          <filter id="ahShadow" x="-20%" y="-20%" width="140%" height="150%">
            <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#230704" floodOpacity="0.32" />
          </filter>
        </defs>

        {/* Top-left glossy basil leaf */}
        <g transform="translate(74, 92)" filter="url(#ahShadow)">
          <g className="ap-soft-float">
            <path d="M0 32 C12 2 46 0 58 24 C38 44 14 48 0 32 Z" fill="url(#ahBasil)" />
            <path d="M4 30 Q26 22 50 24" stroke="#9be3b7" strokeWidth="1.8" strokeLinecap="round" opacity="0.65" />
          </g>
        </g>

        {/* Top-right juicy tomato slice */}
        <g transform="translate(1124, 96)" className="scene-desktop-only" filter="url(#ahShadow)">
          <g className="ap-soft-float-b">
            <circle cx="34" cy="34" r="29" fill="#b81f1a" />
            <circle cx="34" cy="34" r="22" fill="#f2665c" opacity="0.9" />
            <ellipse cx="26" cy="28" rx="6" ry="3.5" fill="#ffd970" transform="rotate(-25 26 28)" />
            <ellipse cx="42" cy="40" rx="6" ry="3.5" fill="#ffd970" transform="rotate(25 42 40)" />
          </g>
        </g>

        {/* Mid-left cherry tomato */}
        <g transform="translate(52, 500)" filter="url(#ahShadow)">
          <g className="ap-soft-float-c">
            <circle cx="22" cy="22" r="19" fill="url(#ahTomato)" />
            <ellipse cx="15" cy="15" rx="5" ry="3.5" fill="#ffc4bf" opacity="0.7" />
            <path d="M22 3 L18 -5 M22 3 L27 -4" stroke="#2e7d47" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        </g>

        {/* Bottom-right basil leaf */}
        <g transform="translate(1148, 520)" className="hidden sm:block" filter="url(#ahShadow)">
          <g className="ap-soft-float">
            <path d="M0 28 C18 -2 54 -4 66 22 C44 46 16 50 0 28 Z" fill="url(#ahBasil)" />
            <path d="M4 26 Q32 18 58 20" stroke="#9be3b7" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          </g>
        </g>

        {/* Soft ambient orbit rings */}
        <circle cx="290" cy="370" r="218" stroke="#fff3de" strokeWidth="1.5" strokeDasharray="8 14" opacity="0.16" />
        <circle cx="290" cy="370" r="290" stroke="#fff3de" strokeWidth="1" strokeDasharray="4 18" opacity="0.1" />

        {/* Bottom dark avenue + scooter rider with spinning spoked wheels */}
        <rect x="0" y="690" width="1280" height="70" fill="#210906" opacity="0.58" />
        <line x1="0" y1="726" x2="1280" y2="726" stroke="#fde8cc" strokeWidth="3" strokeDasharray="28 22" opacity="0.4" />
        <g transform="translate(0, 668)">
          <g className="hs-rider-loop">
            <polygon points="78,24 166,2 166,46" fill="#ffe18c" opacity="0.34" />
            <g className="ap-rider-bounce">
              <rect x="0" y="6" width="28" height="24" rx="4" fill="#f2b959" />
              <circle cx="42" cy="-2" r="9.5" fill="#fffaf0" />
              <path d="M44 -4 L51 -3 L50 2 L44 2 Z" fill="#231c18" />
              <path d="M34 8 L50 8 L54 24 L32 24 Z" fill="#1e5e39" />
              <path d="M20 34 L68 34 L76 18" stroke="#fffaf0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <g transform="translate(22, 42)">
              <g className="ap-wheel">
                <circle r="10" fill="#1b1715" />
                <circle r="5.2" fill="#f7f1e5" />
                <line x1="-5.2" y1="0" x2="5.2" y2="0" stroke="#524b42" strokeWidth="1.4" />
              </g>
            </g>
            <g transform="translate(68, 42)">
              <g className="ap-wheel">
                <circle r="10" fill="#1b1715" />
                <circle r="5.2" fill="#f7f1e5" />
                <line x1="-5.2" y1="0" x2="5.2" y2="0" stroke="#524b42" strokeWidth="1.4" />
              </g>
            </g>
          </g>
        </g>
      </svg>
    </PageBackdrop>
  );
}

/**
 * Soft-shaded friendly chef peeking OVER the top edge of the login/signup card:
 * - Covers eyes gently while password field is focused
 * - Thumbs-up + green check on success
 * - Shakes head gently on error
 */
export function FormPeekChef({ mood }: { mood: HatchMood }) {
  return (
    <div
      aria-hidden="true"
      data-chef-mood={mood}
      className="pointer-events-none relative z-20 -mb-6 flex justify-center"
    >
      <svg viewBox="0 0 180 88" className="h-[74px] w-[154px] drop-shadow-md" fill="none">
        <defs>
          <linearGradient id="pcSkin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3c6a0" />
            <stop offset="70%" stopColor="#d99c72" />
            <stop offset="100%" stopColor="#bd8057" />
          </linearGradient>
          <linearGradient id="pcCoat" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#fffdf9" />
            <stop offset="100%" stopColor="#e5dac8" />
          </linearGradient>
        </defs>
        <g transform="translate(90, 58)">
          <g className={mood === 'error' ? 'lk-head-shake' : 'ap-breathe-a'}>
            {/* Double-breasted coat rim + crimson neckerchief */}
            <path d="M-38 30 C-36 14 -20 10 0 10 C20 10 36 14 38 30 Z" fill="url(#pcCoat)" />
            <path d="M-12 10 L0 22 L12 10 Z" fill="#b8291e" />

            {/* Ears & head */}
            <circle cx="-24" cy="-6" r="6" fill="#d99c72" />
            <circle cx="24" cy="-6" r="6" fill="#d99c72" />
            <ellipse cx="0" cy="-6" rx="24" ry="25" fill="url(#pcSkin)" />
            {/* Side hair */}
            <path d="M-23 -16 C-21 -30 -8 -30 -4 -24 L-20 -10 Z" fill="#3a281f" />
            <path d="M23 -16 C21 -30 8 -30 4 -24 L20 -10 Z" fill="#3a281f" />

            {/* Pleated toque hat */}
            <path d="M-24 -22 C-34 -28 -32 -48 -14 -48 C-8 -58 8 -58 14 -48 C32 -48 34 -28 24 -22 Z" fill="url(#pcCoat)" />
            <path d="M-10 -44 L-10 -24 M0 -48 L0 -24 M10 -44 L10 -24" stroke="#dfd3be" strokeWidth="1.5" opacity="0.85" />
            <rect x="-24" y="-26" width="48" height="9" rx="3.5" fill="#ede4d5" />

            {/* Cheeks */}
            <ellipse cx="-12" cy="1" rx="4.5" ry="2.6" fill="#db6e5d" opacity="0.38" />
            <ellipse cx="12" cy="1" rx="4.5" ry="2.6" fill="#db6e5d" opacity="0.38" />

            {/* Eyes & mouth */}
            {mood !== 'password' && (
              <g className="lk-blink" style={{ transformOrigin: '0px -8px' }}>
                <ellipse cx="-8" cy="-8" rx="2.8" ry="3.2" fill="#231c18" />
                <ellipse cx="8" cy="-8" rx="2.8" ry="3.2" fill="#231c18" />
                <circle cx="-7.2" cy="-9" r="1" fill="#fff" />
                <circle cx="8.8" cy="-9" r="1" fill="#fff" />
              </g>
            )}
            {mood === 'error' ? (
              <path d="M-8 7 Q0 1 8 7" stroke="#b8291e" strokeWidth="2.4" strokeLinecap="round" />
            ) : (
              <path d="M-8 2 Q0 10 8 2" stroke="#854b32" strokeWidth="2.2" strokeLinecap="round" />
            )}

            {/* Hands covering eyes cleanly on password focus */}
            {mood === 'password' && (
              <g>
                <ellipse cx="-10" cy="-8" rx="10" ry="7.5" fill="url(#pcSkin)" />
                <ellipse cx="10" cy="-8" rx="10" ry="7.5" fill="url(#pcSkin)" />
                <path d="M-16 -12 L-16 -4 M-10 -13 L-10 -4 M-4 -12 L-4 -4" stroke="#b3754d" strokeWidth="1.2" opacity="0.6" />
                <path d="M4 -12 L4 -4 M10 -13 L10 -4 M16 -12 L16 -4" stroke="#b3754d" strokeWidth="1.2" opacity="0.6" />
              </g>
            )}

            {/* Hands resting on card edge when idle */}
            {mood === 'idle' && (
              <g>
                <ellipse cx="-32" cy="24" rx="9" ry="6" fill="url(#pcSkin)" />
                <ellipse cx="32" cy="24" rx="9" ry="6" fill="url(#pcSkin)" />
              </g>
            )}

            {/* Thumbs-up badge on success */}
            {mood === 'success' && (
              <g transform="translate(38, -2)">
                <g className="lk-hand-wave">
                  <rect x="-6" y="-4" width="14" height="16" rx="5" fill="url(#pcSkin)" />
                  <rect x="-2" y="-16" width="7" height="14" rx="3.5" fill="url(#pcSkin)" />
                  <circle cx="16" cy="-16" r="9.5" fill="#1e5e39" />
                  <path d="M12 -16 L15 -13 L20 -19" stroke="#fffaf0" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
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
 * Splash brand & soft-shaded bouncing food trio (Dosa, layer-assembling Burger, steaming Bowl, Samosa).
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

      {/* Soft-shaded drop-in foods + assembling burger layers */}
      <div className="mt-3 flex items-end justify-center gap-2 sm:gap-4 lg:mt-8 lg:justify-start">
        <svg viewBox="0 0 110 96" className="auth-drop-1 h-16 w-20 drop-shadow-xl sm:h-24 sm:w-28 lg:h-28 lg:w-32" fill="none">
          <defs>
            <linearGradient id="asDosa" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#f5c462" />
              <stop offset="70%" stopColor="#c97e21" />
              <stop offset="100%" stopColor="#8e5110" />
            </linearGradient>
          </defs>
          <ellipse cx="55" cy="72" rx="44" ry="15" fill="#1f5e39" />
          <path d="M12 62 L84 22 L96 44 L24 76 Z" fill="url(#asDosa)" />
          <circle cx="34" cy="34" r="10" fill="#fffaf0" />
          <circle cx="52" cy="28" r="6" fill="#d94436" />
        </svg>

        <svg viewBox="0 0 124 114" className="auth-drop-2 h-20 w-24 drop-shadow-xl sm:h-28 sm:w-32 lg:h-36 lg:w-36" fill="none">
          <defs>
            <linearGradient id="asBun" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f2b852" />
              <stop offset="100%" stopColor="#b87119" />
            </linearGradient>
          </defs>
          <g className="burger-l1">
            <rect x="16" y="76" width="92" height="20" rx="10" fill="#c98424" />
            <rect x="12" y="60" width="100" height="17" rx="8" fill="#592c17" />
          </g>
          <g className="burger-l2">
            <path d="M18 56 H106 L94 69 L80 60 L62 72 L46 60 L28 67 Z" fill="#ffd154" />
            <path d="M10 52 Q24 44 38 52 T66 52 T94 52 T114 52" stroke="#3aa862" strokeWidth="8" strokeLinecap="round" />
            <rect x="18" y="42" width="88" height="8" rx="4" fill="#d92c24" />
          </g>
          <g className="burger-l3">
            <path d="M14 44 C14 14 110 14 110 44 Z" fill="url(#asBun)" />
            <ellipse cx="44" cy="26" rx="3.5" ry="2" fill="#fff6e0" transform="rotate(-18 44 26)" />
            <ellipse cx="64" cy="21" rx="3.5" ry="2" fill="#fff6e0" />
            <ellipse cx="82" cy="28" rx="3.5" ry="2" fill="#fff6e0" transform="rotate(20 82 28)" />
          </g>
        </svg>

        <svg viewBox="0 0 108 98" className="auth-drop-3 h-16 w-20 drop-shadow-xl sm:h-24 sm:w-28 lg:h-28 lg:w-32" fill="none">
          <path className="ap-steam-curl" d="M40 24 Q48 10 40 -4" stroke="#fff6e0" strokeWidth="3.5" strokeLinecap="round" opacity="0.72" />
          <path className="ap-steam-curl-b" d="M64 26 Q56 12 64 -2" stroke="#fff6e0" strokeWidth="3.2" strokeLinecap="round" opacity="0.68" />
          <path d="M12 44 C12 74 30 84 54 84 C78 84 96 74 96 44 Z" fill="#fffaf0" />
          <ellipse cx="54" cy="44" rx="42" ry="12" fill="#e07a24" />
          <circle cx="42" cy="43" r="5" fill="#1e5e39" />
          <circle cx="62" cy="40" r="5.5" fill="#fffaf0" />
        </svg>

        <svg viewBox="0 0 80 80" className="auth-drop-4 hidden h-16 w-16 drop-shadow-xl sm:block lg:h-20 lg:w-20" fill="none">
          <polygon points="40,12 72,62 8,62" fill="#d9942a" />
          <polygon points="40,12 72,62 42,62" fill="#9c6114" opacity="0.24" />
        </svg>
      </div>
    </div>
  );
}
