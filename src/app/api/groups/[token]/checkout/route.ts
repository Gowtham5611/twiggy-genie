import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { checkoutGroupOrder } from '@/services/group.service';

const bodySchema = z.object({
  action: z.enum(['preview', 'place']),
  confirmation_id: z.string().trim().min(1).optional(),
  acknowledge_high_value: z.boolean().optional(),
  acknowledge_organiser_conflict: z.boolean().optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const user = await requireRequestUser(request);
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
        'INVALID_CHECKOUT_INPUT',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }
    const result = await checkoutGroupOrder(user, token, parsed.data);
    return Response.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
