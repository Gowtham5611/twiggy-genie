import { toErrorResponse } from '@/lib/errors';
import { getPublicGroupByToken } from '@/services/group.service';

export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  context: { params: Promise<{ token: string }> },
) {
  try {
    const { token } = await context.params;
    const group = await getPublicGroupByToken(token);
    return Response.json({ group });
  } catch (err) {
    return toErrorResponse(err);
  }
}
