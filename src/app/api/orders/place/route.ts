import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { placeOrder } from '@/services/order.service';

const bodySchema = z.object({
  confirmation_id: z.string().trim().min(1),
});

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'CONFIRMATION_REQUIRED',
        'A valid confirmation_id from preview_order is required.',
        400,
      );
    }
    const order = await placeOrder(user, parsed.data.confirmation_id);
    return Response.json({ order }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
