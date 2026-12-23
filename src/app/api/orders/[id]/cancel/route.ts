import { toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { cancelOrder } from '@/services/order.service';

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await context.params;
    const order = await cancelOrder(user.id, id);
    return Response.json({ order });
  } catch (err) {
    return toErrorResponse(err);
  }
}
