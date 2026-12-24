'use client';

/**
 * Ambient 3D-style inline SVG food background (bowl, chilli, noodles, dosa).
 * Strictly transform + opacity only, pointer-events-none behind all content,
 * ultra-low opacity so text contrast never degrades, lighter on mobile,
 * and frozen under prefers-reduced-motion.
 */
export function FoodBackground3D() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Floating Bowl (top-left) */}
      <svg
        viewBox="0 0 80 80"
        className="kp-bg-float-a absolute -left-4 top-24 h-28 w-28 opacity-[0.07] sm:left-6 sm:h-36 sm:w-36 sm:opacity-[0.09]"
        fill="none"
      >
        <ellipse cx="40" cy="40" rx="28" ry="11" fill="#c98521" stroke="#1b1917" strokeWidth="2.5" />
        <path d="M12 40 C12 60 24 68 40 68 C56 68 68 60 68 40" stroke="#1b1917" strokeWidth="2.5" fill="#b8291e" opacity="0.7" />
        <circle cx="32" cy="39" r="3" fill="#1e5e39" />
        <circle cx="46" cy="41" r="2.5" fill="#f7f1e5" />
      </svg>

      {/* Floating Chilli (top-right) */}
      <svg
        viewBox="0 0 80 80"
        className="kp-bg-float-b absolute -right-2 top-36 h-24 w-24 opacity-[0.07] sm:right-12 sm:h-32 sm:w-32 sm:opacity-[0.09]"
        fill="none"
      >
        <path d="M54 18 C50 38 38 56 18 62 C24 52 28 38 38 24 C44 16 50 14 54 18 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="2.5" />
        <path d="M50 16 C54 10 60 10 64 14" stroke="#1e5e39" strokeWidth="3.2" strokeLinecap="round" />
      </svg>

      {/* Floating Noodles (desktop only for lighter mobile rendering) */}
      <svg
        viewBox="0 0 90 90"
        className="kp-bg-float-c absolute bottom-28 left-12 hidden h-36 w-36 opacity-[0.08] sm:block"
        fill="none"
      >
        <path d="M15 44 C15 62 28 72 45 72 C62 72 75 62 75 44 Z" fill="#1b1917" opacity="0.65" />
        <path d="M20 44 Q32 30 45 42 T70 42" stroke="#c98521" strokeWidth="4" strokeLinecap="round" />
        <path d="M24 48 Q38 34 52 46 T72 46" stroke="#b8291e" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M56 14 L34 32 M66 18 L40 36" stroke="#1b1917" strokeWidth="3" strokeLinecap="round" />
      </svg>

      {/* Floating Dosa (bottom-right) */}
      <svg
        viewBox="0 0 90 90"
        className="kp-bg-float-a absolute bottom-24 -right-6 h-28 w-28 opacity-[0.07] sm:bottom-16 sm:right-14 sm:h-40 sm:w-40 sm:opacity-[0.09]"
        fill="none"
      >
        <ellipse cx="45" cy="56" rx="32" ry="12" fill="#1e5e39" opacity="0.4" />
        <path d="M14 54 L68 28 L72 38 L22 62 Z" fill="#c98521" stroke="#1b1917" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="28" cy="34" r="6" fill="#f7f1e5" stroke="#1b1917" strokeWidth="2" />
      </svg>
    </div>
  );
}
