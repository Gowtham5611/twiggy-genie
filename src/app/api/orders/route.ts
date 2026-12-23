import { toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { listOrders } from '@/services/order.service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const orders = await listOrders(user.id);
    return Response.json({ orders });
  } catch (err) {
    return toErrorResponse(err);
  }
}
