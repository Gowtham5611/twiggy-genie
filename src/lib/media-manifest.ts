/**
 * Explicit registry of verified free-licence media files placed inside `public/media/`.
 * Flip a flag to `true` after placing the corresponding file(s) and recording
 * source URL + licence in `docs/MEDIA_CREDITS.md`.
 *
 * Keeping missing slots `false` guarantees clean gradient fallbacks and ZERO
 * console 404 errors or wasted bytes.
 */
export type VideoMediaName = 'home' | 'auth' | 'genie' | 'orders' | 'group';

export const AVAILABLE_VIDEOS: Record<
  VideoMediaName,
  { webm: boolean; mp4: boolean; poster: boolean }
> = {
  home: { webm: false, mp4: false, poster: false },
  auth: { webm: false, mp4: false, poster: false },
  genie: { webm: false, mp4: false, poster: false },
  orders: { webm: false, mp4: false, poster: false },
  group: { webm: false, mp4: false, poster: false },
};

export const AVAILABLE_CUISINE_PHOTOS: Record<string, boolean> = {
  'south-indian': false,
  'north-indian': false,
  chinese: false,
  biryani: false,
  'street-food': false,
  desserts: false,
  healthy: false,
  seafood: false,
};

export function cuisineSlug(cuisine: string): string {
  return cuisine
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
