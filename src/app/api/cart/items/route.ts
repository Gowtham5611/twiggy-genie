import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { MAX_ITEM_QUANTITY, addToCart } from '@/services/cart.service';

const bodySchema = z.object({
  dish_id: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY).optional(),
  swap_dish_id: z.string().trim().min(1).optional(),
  replace_cart: z.boolean().optional(),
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
        'INVALID_CART_INPUT',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }
    const cart = await addToCart(user, parsed.data);
    return Response.json({ cart }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
