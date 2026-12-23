import { toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { getYourUsualSuggestions } from '@/services/memory.service';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const url = new URL(request.url);
    const includeBlocked = url.searchParams.get('include_blocked') === 'true';
    const usuals = await getYourUsualSuggestions(user, { includeBlocked, limit: 6 });
    return Response.json({ usuals });
  } catch (err) {
    return toErrorResponse(err);
  }
}
