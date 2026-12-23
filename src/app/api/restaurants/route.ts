import { z } from 'zod';
import { DEFAULT_CITY_COORDS } from '@/lib/cities';
import { toErrorResponse } from '@/lib/errors';
import { verifyRequestUser } from '@/services/auth.service';
import { searchRestaurants } from '@/services/catalog.service';

export const dynamic = 'force-dynamic';

const querySchema = z.object({
  city: z.string().trim().optional(),
  cuisine: z.string().trim().optional(),
  query: z.string().trim().optional(),
  veg_only: z.enum(['true', 'false']).optional(),
  jain_only: z.enum(['true', 'false']).optional(),
  open_only: z.enum(['true', 'false']).optional(),
  max_price: z.coerce.number().int().positive().optional(),
  max_eta_minutes: z.coerce.number().int().positive().optional(),
  min_rating: z.coerce.number().min(0).max(5).optional(),
  max_spice: z.coerce.number().int().min(0).max(5).optional(),
  min_spice: z.coerce.number().int().min(0).max(5).optional(),
  limit: z.coerce.number().int().min(1).max(30).optional(),
  cursor: z.coerce.number().int().min(0).optional(),
});

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const raw = Object.fromEntries(url.searchParams.entries());
    const parsed = querySchema.safeParse(raw);
    if (!parsed.success) {
      return Response.json(
        {
          code: 'INVALID_QUERY',
          message: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
          safe_alternatives: [],
        },
        { status: 400 },
      );
    }

    const user = await verifyRequestUser(request);
    const effectiveUser = user ?? {
      city: parsed.data.city ?? 'Bengaluru',
      lat: DEFAULT_CITY_COORDS.Bengaluru.lat,
      lng: DEFAULT_CITY_COORDS.Bengaluru.lng,
      diet: 'nonveg' as const,
      allergens: [],
      defaultBudget: null,
    };

    const result = await searchRestaurants(effectiveUser, {
      city: parsed.data.city,
      cuisine: parsed.data.cuisine,
      query: parsed.data.query,
      veg_only: parsed.data.veg_only === 'true',
      jain_only: parsed.data.jain_only === 'true',
      open_only: parsed.data.open_only === 'false' ? false : true,
      max_price: parsed.data.max_price,
      max_eta_minutes: parsed.data.max_eta_minutes,
      min_rating: parsed.data.min_rating,
      max_spice: parsed.data.max_spice,
      min_spice: parsed.data.min_spice,
      limit: parsed.data.limit,
      cursor: parsed.data.cursor,
    });

    return Response.json(result, {
      headers: {
        'Cache-Control': 'private, no-store',
        Vary: 'Authorization, Cookie',
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
