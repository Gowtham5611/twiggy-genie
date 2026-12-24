import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME, SESSION_TTL_HOURS } from '@/lib/auth';
import { toErrorResponse } from '@/lib/errors';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { signupUser } from '@/services/auth.service';

export const dynamic = 'force-dynamic';

/**
 * One-click Judge Mode: creates a fresh, isolated demo account (rate limited per IP),
 * sets its HttpOnly session cookie, and sends the judge to the guided Genie flow.
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`judge_demo:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        {
          code: 'RATE_LIMITED',
          message: `Too many demo accounts created. Please wait ${rl.retryAfterSeconds}s.`,
          safe_alternatives: [],
        },
        { status: 429, headers: { 'Cache-Control': 'private, no-store' } },
      );
    }

    const suffix = randomUUID().slice(0, 8);
    const { user, token } = await signupUser({
      email: `judge-${suffix}@judge.twiggy.local`,
      password: `Judge_${randomUUID()}`,
      name: `Judge Demo (${suffix})`,
      address: 'Indiranagar 100 Feet Road, Bengaluru',
      city: 'Bengaluru',
      diet: 'veg',
      allergens: ['peanut'],
      default_budget: 500,
    });

    const response = NextResponse.json(
      { ok: true, user, redirect: '/genie?judge=1' },
      { status: 201, headers: { 'Cache-Control': 'private, no-store' } },
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: SESSION_TTL_HOURS * 60 * 60,
    });
    return response;
  } catch (err) {
    return toErrorResponse(err);
  }
}
