import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { MAX_ITEM_QUANTITY, removeCartItem, updateCartItemQuantity } from '@/services/cart.service';

const patchSchema = z.object({
  quantity: z.number().int().min(0).max(MAX_ITEM_QUANTITY),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { itemId } = await context.params;
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = patchSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'INVALID_QUANTITY',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }
    const cart = await updateCartItemQuantity(user, itemId, parsed.data.quantity);
    return Response.json({ cart });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ itemId: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { itemId } = await context.params;
    const cart = await removeCartItem(user, itemId);
    return Response.json({ cart });
  } catch (err) {
    return toErrorResponse(err);
  }
}
