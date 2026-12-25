import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { getOrCreateConversation, listUserConversations } from '@/services/restrictions.service';

export const dynamic = 'force-dynamic';

const createConvSchema = z.object({
  title: z.string().trim().min(1).max(80).optional(),
});

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const list = await listUserConversations(user.id);
    return Response.json({
      conversations: list.map((c) => ({
        id: c.id,
        title: c.title,
        updated_at: c.updatedAt.toISOString(),
        created_at: c.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    let body: unknown = {};
    try {
      const txt = await request.text();
      if (txt.trim()) body = JSON.parse(txt);
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = createConvSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError('INVALID_INPUT', 'Title must be 1-80 characters.', 400);
    }
    const conv = await getOrCreateConversation(user.id, null, parsed.data.title ?? 'New Kitchen Ticket');
    return Response.json(
      {
        conversation: {
          id: conv.id,
          title: conv.title,
          updated_at: conv.updatedAt.toISOString(),
          created_at: conv.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return toErrorResponse(err);
  }
}
