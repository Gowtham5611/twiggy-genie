import { cookies } from 'next/headers';
import { z } from 'zod';
import { approvePendingPreview } from '@/agent/genie';
import { SESSION_COOKIE_NAME, extractBearerToken } from '@/lib/auth';
import { AppError, toErrorResponse } from '@/lib/errors';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { requireRequestUser } from '@/services/auth.service';

export const dynamic = 'force-dynamic';

const approveBodySchema = z.object({
  conversation_id: z.string().uuid(),
  confirmation_id: z.string().trim().min(1).nullable().optional(),
  acknowledge_high_value: z.boolean().optional(),
});

async function getRawRequestToken(request: Request): Promise<string | null> {
  const bearer = extractBearerToken(request.headers.get('authorization'));
  if (bearer) return bearer;
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

function getMcpEndpointUrl(request: Request): string {
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_APP_URL) {
    return `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')}/mcp`;
  }
  return `${new URL(request.url).origin}/mcp`;
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const rl = checkRateLimit(`approve:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return rateLimitResponse(rl, 'Too many approval requests. Please wait a few seconds.');
    }
    const bearerToken = await getRawRequestToken(request);
    if (!bearerToken) {
      throw new AppError('UNAUTHORIZED', 'Valid session or bearer token required.', 401);
    }

    let raw: unknown;
    try {
      raw = await request.json();
    } catch {
      throw new AppError('INVALID_JSON', 'Request body must be valid JSON.', 400);
    }
    const parsed = approveBodySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'INVALID_APPROVE_INPUT',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }

    const result = await approvePendingPreview({
      user,
      bearerToken,
      mcpUrl: getMcpEndpointUrl(request),
      conversationId: parsed.data.conversation_id,
      confirmationId: parsed.data.confirmation_id ?? null,
      acknowledgeHighValue: parsed.data.acknowledge_high_value,
    });

    return Response.json(result);
  } catch (err) {
    return toErrorResponse(err);
  }
}
