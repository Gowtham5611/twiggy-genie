import { z } from 'zod';
import { toErrorResponse } from '@/lib/errors';
import { listPublicRestaurants } from '@/services/catalog.service';

export const dynamic = 'force-dynamic';

const PUBLIC_CACHE_CONTROL = 'public, s-maxage=60, stale-while-revalidate=300';

const querySchema = z.object({
  city: z.string().trim().optional(),
  cuisine: z.string().trim().optional(),
  query: z.string().trim().optional(),
  veg_only: z.enum(['true', 'false']).optional(),
  jain_only: z.enum(['true', 'false']).optional(),
  open_only: z.enum(['true', 'false']).optional(),
  max_price: z.coerce.number().int().positive().optional(),
  min_rating: z.coerce.number().min(0).max(5).optional(),
  max_spice: z.coerce.number().int().min(0).max(5).optional(),
  min_spice: z.coerce.number().int().min(0).max(5).optional(),
  limit: z.coerce.number().int().min(1).max(30).optional(),
  cursor: z.coerce.number().int().min(0).optional(),
});

/**
 * Truly public catalog endpoint: NEVER reads Authorization, Cookie, user profile,
 * allergens, diet, cart, orders, or chat. Safe for short-TTL edge caching.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
    if (!parsed.success) {
      return Response.json(
        {
          code: 'INVALID_QUERY',
          message: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
          safe_alternatives: [],
        },
        { status: 400, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const result = await listPublicRestaurants({
      city: parsed.data.city,
      cuisine: parsed.data.cuisine,
      query: parsed.data.query,
      veg_only: parsed.data.veg_only === 'true',
      jain_only: parsed.data.jain_only === 'true',
      open_only: parsed.data.open_only === 'false' ? false : true,
      max_price: parsed.data.max_price,
      min_rating: parsed.data.min_rating,
      max_spice: parsed.data.max_spice,
      min_spice: parsed.data.min_spice,
      limit: parsed.data.limit,
      cursor: parsed.data.cursor,
    });

    return Response.json(result, {
      headers: {
        'Cache-Control': PUBLIC_CACHE_CONTROL,
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
