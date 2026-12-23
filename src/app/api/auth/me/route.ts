import { AppError, toErrorResponse } from '@/lib/errors';
import { requireRequestUser, toPublicUser, updateUserProfile } from '@/services/auth.service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    return Response.json({ user: toPublicUser(user) });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireRequestUser(request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const updated = await updateUserProfile(user.id, body);
    return Response.json({ user: updated });
  } catch (err) {
    return toErrorResponse(err);
  }
}
