import { toErrorResponse } from '@/lib/errors';
import { getPublicRestaurantMenu } from '@/services/catalog.service';

export const dynamic = 'force-dynamic';

const PUBLIC_CACHE_CONTROL = 'public, s-maxage=60, stale-while-revalidate=300';

/**
 * Truly public restaurant & menu endpoint: NEVER reads Authorization, Cookie,
 * user profile, allergens, diet, cart, orders, or chat. Safe for short-TTL edge caching.
 */
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const result = await getPublicRestaurantMenu(id);
    return Response.json(result, {
      headers: {
        'Cache-Control': PUBLIC_CACHE_CONTROL,
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
