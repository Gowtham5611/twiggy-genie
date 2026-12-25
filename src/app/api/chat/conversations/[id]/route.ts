import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { deleteUserConversation, renameUserConversation } from '@/services/restrictions.service';

export const dynamic = 'force-dynamic';

const renameSchema = z.object({
  title: z.string().trim().min(1).max(80),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) {
      throw new AppError('INVALID_CONVERSATION_ID', 'Invalid conversation ID.', 400);
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = renameSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError('INVALID_TITLE', 'Title must be 1-80 characters.', 400);
    }
    const updated = await renameUserConversation(user.id, id, parsed.data.title);
    return Response.json({
      conversation: {
        id: updated.id,
        title: updated.title,
        updated_at: updated.updatedAt.toISOString(),
        created_at: updated.createdAt.toISOString(),
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await context.params;
    if (!z.string().uuid().safeParse(id).success) {
      throw new AppError('INVALID_CONVERSATION_ID', 'Invalid conversation ID.', 400);
    }
    await deleteUserConversation(user.id, id);
    return Response.json({ deleted: true, id });
  } catch (err) {
    return toErrorResponse(err);
  }
}
