import { z } from 'zod';
import { DEFAULT_CITY_COORDS } from '@/lib/cities';
import { toErrorResponse } from '@/lib/errors';
import { verifyRequestUser } from '@/services/auth.service';
import { getRestaurantMenu } from '@/services/catalog.service';

export const dynamic = 'force-dynamic';

const menuQuerySchema = z.object({
  query: z.string().trim().optional(),
  veg_only: z.enum(['true', 'false']).optional(),
  jain_only: z.enum(['true', 'false']).optional(),
  safe_only: z.enum(['true', 'false']).optional(),
  max_price: z.coerce.number().int().positive().optional(),
  max_spice: z.coerce.number().int().min(0).max(5).optional(),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const parsed = menuQuerySchema.safeParse(Object.fromEntries(url.searchParams.entries()));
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
      city: 'Bengaluru',
      lat: DEFAULT_CITY_COORDS.Bengaluru.lat,
      lng: DEFAULT_CITY_COORDS.Bengaluru.lng,
      diet: 'nonveg' as const,
      allergens: [],
      defaultBudget: null,
    };

    const result = await getRestaurantMenu(id, effectiveUser, {
      query: parsed.data.query,
      veg_only: parsed.data.veg_only === 'true',
      jain_only: parsed.data.jain_only === 'true',
      safe_only: parsed.data.safe_only === 'true',
      max_price: parsed.data.max_price,
      max_spice: parsed.data.max_spice,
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
