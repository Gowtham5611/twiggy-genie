import { cookies } from 'next/headers';
import { SESSION_COOKIE_NAME } from '@/lib/auth';
import { AppError, toErrorResponse } from '@/lib/errors';
import { checkRateLimit, getClientIp, rateLimitResponse } from '@/lib/rate-limit';
import { loginUser } from '@/services/auth.service';

export async function POST(request: Request) {
  try {
    const rl = checkRateLimit(`login:${getClientIp(request)}`, 20, 60_000);
    if (!rl.allowed) {
      return rateLimitResponse(rl, 'Too many login attempts. Please wait a minute and try again.');
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const { user, token, expiresAt } = await loginUser(body);
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      expires: expiresAt,
    });
    return Response.json({ user });
  } catch (err) {
    return toErrorResponse(err);
  }
}
