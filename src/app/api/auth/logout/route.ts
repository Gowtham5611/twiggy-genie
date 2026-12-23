import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME, extractBearerToken } from '@/lib/auth';
import { toErrorResponse } from '@/lib/errors';
import { revokeRawToken } from '@/services/auth.service';

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies();
    const bearer = extractBearerToken(request.headers.get('authorization'));
    const session = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
    await revokeRawToken(bearer ?? session);
    cookieStore.delete(SESSION_COOKIE_NAME);
    return Response.json({ ok: true });
  } catch (err) {
    return toErrorResponse(err);
  }
}
