import { toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { viewCart } from '@/services/cart.service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const cart = await viewCart(user);
    return Response.json(
      { cart },
      { headers: { 'Cache-Control': 'private, no-store' } },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
