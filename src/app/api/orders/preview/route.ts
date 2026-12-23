import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { previewOrder } from '@/services/order.service';

const bodySchema = z
  .object({
    acknowledge_high_value: z.boolean().optional(),
  })
  .optional();

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    let raw: unknown = {};
    const text = await request.text();
    if (text.trim()) {
      try {
        raw = JSON.parse(text);
      } catch {
        throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
      }
    }
    const parsed = bodySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'INVALID_PREVIEW_INPUT',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }
    const preview = await previewOrder(user, parsed.data ?? {});
    return Response.json(preview);
  } catch (err) {
    return toErrorResponse(err);
  }
}
