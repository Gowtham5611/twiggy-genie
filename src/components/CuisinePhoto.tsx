'use client';

import { useState } from 'react';
import { AVAILABLE_CUISINE_PHOTOS, cuisineSlug } from '@/lib/media-manifest';

const CUISINE_GRADIENT: Record<string, string> = {
  'south-indian': 'from-[#2a4a33] via-[#3c5e3a] to-[#7a5a26]',
  'north-indian': 'from-[#5c2519] via-[#8c351e] to-[#b56724]',
  chinese: 'from-[#3a1f1d] via-[#73231f] to-[#a84f22]',
  biryani: 'from-[#4d2f18] via-[#804a1e] to-[#c07f2a]',
  'street-food': 'from-[#4a2b1d] via-[#7a3c22] to-[#ad6c2a]',
  desserts: 'from-[#4a2630] via-[#753543] to-[#b06d5c]',
  healthy: 'from-[#1f4232] via-[#2f6348] to-[#688f59]',
  seafood: 'from-[#1b3648] via-[#24536a] to-[#3f7c8a]',
};

/**
 * Editorial photo frame for cuisine tiles and restaurant cards.
 * Uses real photo from `public/media/explore-<slug>.jpg` once enabled in
 * `src/lib/media-manifest.ts`; otherwise renders a clean rich culinary gradient.
 * Never renders cartoon illustrations.
 */
export function CuisinePhoto({
  cuisine,
  label,
  showIllustrative = false,
  className = 'h-36 w-full',
  children,
}: {
  cuisine: string;
  label?: string;
  showIllustrative?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  const slug = cuisineSlug(cuisine);
  const grad = CUISINE_GRADIENT[slug] ?? 'from-[#332722] via-[#593a2a] to-[#875a35]';
  const [failed, setFailed] = useState(false);
  const hasPhoto = Boolean(AVAILABLE_CUISINE_PHOTOS[slug]) && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${grad} ${className}`}
    >
      {hasPhoto ? (
        <img
          src={`/media/explore-${slug}.jpg`}
          alt={label ?? cuisine}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40"
          style={{
            background:
              'radial-gradient(circle at 22% 28%, rgba(255,220,170,0.38), transparent 55%), radial-gradient(circle at 82% 76%, rgba(0,0,0,0.4), transparent 60%)',
          }}
        />
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/15 to-transparent"
      />

      {showIllustrative && (
        <span className="absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium tracking-wide text-white/90 backdrop-blur-sm">
          Illustrative photo
        </span>
      )}

      {children}
    </div>
  );
}
