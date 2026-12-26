'use client';

import { AVAILABLE_CUISINE_PHOTOS, cuisineSlug } from '@/lib/media-manifest';

interface DishArtProps {
  name: string;
  cuisine?: string;
  size?: 'sm' | 'md';
  blocked?: boolean;
}

const KIND_GRADIENT: Record<string, string> = {
  'south-indian': 'from-[#2a4a33] via-[#3c5e3a] to-[#7a5a26]',
  'north-indian': 'from-[#5c2519] via-[#8c351e] to-[#b56724]',
  chinese: 'from-[#3a1f1d] via-[#73231f] to-[#a84f22]',
  biryani: 'from-[#4d2f18] via-[#804a1e] to-[#c07f2a]',
  'street-food': 'from-[#4a2b1d] via-[#7a3c22] to-[#ad6c2a]',
  desserts: 'from-[#4a2630] via-[#753543] to-[#b06d5c]',
  healthy: 'from-[#1f4232] via-[#2f6348] to-[#688f59]',
  seafood: 'from-[#1b3648] via-[#24536a] to-[#3f7c8a]',
};

function classifySlug(name: string, cuisine?: string): string {
  if (cuisine) {
    const cSlug = cuisineSlug(cuisine);
    if (cSlug in KIND_GRADIENT) return cSlug;
  }
  const s = `${name} ${cuisine ?? ''}`.toLowerCase();
  if (/dosa|idli|uttapam|vada|south indian/.test(s)) return 'south-indian';
  if (/biryani|pulao|rice/.test(s)) return 'biryani';
  if (/noodle|hakka|manchurian|chinese|schezwan|fried rice/.test(s)) return 'chinese';
  if (/puri|chaat|bhel|dabeli|vada pav|street food/.test(s)) return 'street-food';
  if (/jamun|brownie|cake|custard|kulfi|halwa|rasmalai|chikki|dessert|sweet/.test(s)) return 'desserts';
  if (/prawn|fish|shrimp|crab|seafood|lobster/.test(s)) return 'seafood';
  if (/salad|bowl|healthy|soup|upma/.test(s)) return 'healthy';
  return 'north-indian';
}

function monogram(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return `${words[0]?.[0] ?? 'T'}${words[1]?.[0] ?? 'G'}`.toUpperCase();
  return (words[0] ?? 'TG').slice(0, 2).toUpperCase();
}

export function DishArt({ name, cuisine, size = 'sm', blocked = false }: DishArtProps) {
  const slug = classifySlug(name, cuisine);
  const dim = size === 'md' ? 'h-14 w-14 text-sm' : 'h-11 w-11 text-xs';
  const grad = KIND_GRADIENT[slug] ?? 'from-[#332722] via-[#593a2a] to-[#875a35]';
  const hasPhoto = Boolean(AVAILABLE_CUISINE_PHOTOS[slug]);

  return (
    <div
      aria-hidden="true"
      className={`relative flex ${dim} shrink-0 items-center justify-center overflow-hidden rounded-lg border border-black/15 bg-gradient-to-br ${grad} font-display font-bold tracking-wide text-white shadow-inner ${
        blocked ? 'opacity-55 grayscale' : ''
      }`}
    >
      {hasPhoto ? (
        <img
          src={`/media/explore-${slug}.jpg`}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover"
        />
      ) : (
        <>
          <span
            className="absolute inset-0 opacity-45"
            style={{
              background:
                'radial-gradient(circle at 25% 22%, rgba(255,225,180,0.4), transparent 58%)',
            }}
          />
          <span className="relative drop-shadow-sm">{monogram(name)}</span>
        </>
      )}
    </div>
  );
}
