import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { createGroupOrder, listOrganiserGroups } from '@/services/group.service';

export const dynamic = 'force-dynamic';

const createSchema = z.object({
  restaurant_id: z.string().trim().min(1),
  title: z.string().trim().min(1).max(80).optional(),
  expires_minutes: z.number().int().min(10).max(720).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const groups = await listOrganiserGroups(user.id);
    return Response.json({ groups });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = createSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'INVALID_GROUP_INPUT',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }
    const created = await createGroupOrder(user, parsed.data);
    return Response.json(created, { status: 201 });
  } catch (err) {
    return toErrorResponse(err);
  }
}
