import { toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { trackOrder } from '@/services/order.service';

export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await context.params;
    const order = await trackOrder(user.id, id);
    return Response.json({ order });
  } catch (err) {
    return toErrorResponse(err);
  }
}
