'use client';

interface DishArtProps {
  name: string;
  cuisine?: string;
  size?: 'sm' | 'md';
  blocked?: boolean;
}

function classify(name: string, cuisine?: string): 'dosa' | 'biryani' | 'noodles' | 'chaat' | 'dessert' | 'seafood' | 'healthy' | 'curry' {
  const s = `${name} ${cuisine ?? ''}`.toLowerCase();
  if (/dosa|idli|uttapam|vada|south indian/.test(s)) return 'dosa';
  if (/biryani|pulao|rice/.test(s)) return 'biryani';
  if (/noodle|hakka|manchurian|chinese|schezwan|fried rice/.test(s)) return 'noodles';
  if (/puri|chaat|bhel|dabeli|vada pav|street food/.test(s)) return 'chaat';
  if (/jamun|brownie|cake|custard|kulfi|halwa|rasmalai|chikki|dessert|sweet/.test(s)) return 'dessert';
  if (/prawn|fish|shrimp|crab|seafood|lobster/.test(s)) return 'seafood';
  if (/salad|bowl|healthy|soup|upma/.test(s)) return 'healthy';
  return 'curry';
}

export function DishArt({ name, cuisine, size = 'sm', blocked = false }: DishArtProps) {
  const kind = classify(name, cuisine);
  const dim = size === 'md' ? 'h-14 w-14' : 'h-11 w-11';
  const bg =
    kind === 'dosa'
      ? '#f3e2be'
      : kind === 'biryani'
        ? '#f6d7a7'
        : kind === 'noodles'
          ? '#f2d0c4'
          : kind === 'chaat'
            ? '#d9ebd9'
            : kind === 'dessert'
              ? '#f5d9df'
              : kind === 'seafood'
                ? '#d7e7ef'
                : kind === 'healthy'
                  ? '#d6ebd8'
                  : '#f2dac1';

  return (
    <div
      aria-hidden="true"
      className={`flex ${dim} shrink-0 items-center justify-center rounded-lg border border-[var(--border)] ${
        blocked ? 'grayscale opacity-60' : ''
      }`}
      style={{ backgroundColor: bg }}
    >
      <svg viewBox="0 0 48 48" className="h-8 w-8" fill="none">
        {kind === 'dosa' && (
          <>
            <ellipse cx="24" cy="31" rx="18" ry="8" fill="#1e5e39" opacity="0.22" />
            <path d="M8 29 L37 15 L39 21 L12 34 Z" fill="#c98521" stroke="#1b1917" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="15" cy="19" r="3.2" fill="#f7f1e5" stroke="#1b1917" strokeWidth="1.5" />
            <circle cx="24" cy="16" r="2.8" fill="#b8291e" stroke="#1b1917" strokeWidth="1.4" />
          </>
        )}
        {kind === 'biryani' && (
          <>
            <path d="M9 24 C9 34 15 38 24 38 C33 38 39 34 39 24 Z" fill="#b8291e" stroke="#1b1917" strokeWidth="1.8" />
            <ellipse cx="24" cy="24" rx="15" ry="5" fill="#f2b84b" stroke="#1b1917" strokeWidth="1.8" />
            <path d="M18 16 Q19 12 18 9 M24 15 Q25 11 24 8 M30 16 Q31 12 30 9" stroke="#1b1917" strokeWidth="1.6" strokeLinecap="round" opacity="0.55" />
            <circle cx="21" cy="23" r="1.4" fill="#1e5e39" />
            <circle cx="28" cy="24" r="1.4" fill="#b8291e" />
          </>
        )}
        {kind === 'noodles' && (
          <>
            <path d="M10 24 C10 34 16 38 24 38 C32 38 38 34 38 24 Z" fill="#1b1917" stroke="#1b1917" strokeWidth="1.5" />
            <path d="M13 24 Q18 18 24 23 T35 23" stroke="#f0b34f" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M15 26 Q21 21 27 25 T34 25" stroke="#f7f1e5" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M29 10 L17 20 M34 12 L20 21" stroke="#b8291e" strokeWidth="2" strokeLinecap="round" />
          </>
        )}
        {kind === 'chaat' && (
          <>
            <circle cx="17" cy="25" r="7.5" fill="#d99a3e" stroke="#1b1917" strokeWidth="1.7" />
            <circle cx="30" cy="24" r="7.5" fill="#d99a3e" stroke="#1b1917" strokeWidth="1.7" />
            <circle cx="24" cy="31" r="7" fill="#c98521" stroke="#1b1917" strokeWidth="1.7" />
            <circle cx="17" cy="24" r="2.2" fill="#1e5e39" />
            <circle cx="30" cy="23" r="2.2" fill="#b8291e" />
          </>
        )}
        {kind === 'dessert' && (
          <>
            <ellipse cx="24" cy="33" rx="15" ry="5" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.6" />
            <circle cx="19" cy="26" r="6" fill="#6b341c" stroke="#1b1917" strokeWidth="1.6" />
            <circle cx="29" cy="26" r="6" fill="#7c3d22" stroke="#1b1917" strokeWidth="1.6" />
            <circle cx="24" cy="20" r="6" fill="#8b4728" stroke="#1b1917" strokeWidth="1.6" />
            <circle cx="24" cy="14" r="1.8" fill="#1e5e39" />
          </>
        )}
        {kind === 'seafood' && (
          <>
            <path d="M13 28 C12 18 24 12 33 17 C36 19 36 24 31 25 C27 25 25 22 21 24 C18 26 19 31 25 32" stroke="#b8291e" strokeWidth="4.5" strokeLinecap="round" fill="none" />
            <circle cx="31" cy="18" r="1.4" fill="#1b1917" />
            <path d="M11 33 L37 33" stroke="#1b1917" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
          </>
        )}
        {kind === 'healthy' && (
          <>
            <path d="M9 24 C9 34 15 38 24 38 C33 38 39 34 39 24 Z" fill="#fffaf0" stroke="#1b1917" strokeWidth="1.8" />
            <circle cx="18" cy="22" r="5" fill="#1e5e39" stroke="#1b1917" strokeWidth="1.4" />
            <circle cx="28" cy="21" r="5" fill="#63c18c" stroke="#1b1917" strokeWidth="1.4" />
            <circle cx="24" cy="18" r="3" fill="#b8291e" stroke="#1b1917" strokeWidth="1.2" />
          </>
        )}
        {kind === 'curry' && (
          <>
            <path d="M10 23 C10 34 16 38 24 38 C32 38 38 34 38 23 Z" fill="#c98521" stroke="#1b1917" strokeWidth="1.8" />
            <ellipse cx="24" cy="23" rx="14" ry="4.5" fill="#b8291e" stroke="#1b1917" strokeWidth="1.8" />
            <path d="M21 22 Q24 20 27 22" stroke="#f7f1e5" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="19" cy="23" r="1.6" fill="#1e5e39" />
          </>
        )}
      </svg>
    </div>
  );
}
