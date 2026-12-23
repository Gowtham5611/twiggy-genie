import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { DIET_VALUES } from '@/services/auth.service';
import { MAX_ITEM_QUANTITY } from '@/services/cart.service';
import { addGuestGroupItem } from '@/services/group.service';

const bodySchema = z.object({
  guest_name: z.string().trim().min(1).max(60),
  diet: z.enum(DIET_VALUES),
  allergens: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  dish_id: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(MAX_ITEM_QUANTITY).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'INVALID_GUEST_ITEM',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }
    const group = await addGuestGroupItem(token, parsed.data);
    return Response.json({ group }, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
