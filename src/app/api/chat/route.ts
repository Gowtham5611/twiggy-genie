import { cookies } from 'next/headers';
import { z } from 'zod';
import { runGenieTurn } from '@/agent/genie';
import { SESSION_COOKIE_NAME, extractBearerToken } from '@/lib/auth';
import { AppError, toErrorResponse } from '@/lib/errors';
import { checkRateLimit, rateLimitResponse } from '@/lib/rate-limit';
import { requireRequestUser } from '@/services/auth.service';
import { viewCart } from '@/services/cart.service';
import {
  buildSafetyProfile,
  getConversationMessages,
  getConversationRestrictions,
  listUserConversations,
} from '@/services/restrictions.service';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const chatBodySchema = z.object({
  message: z.string().trim().min(1).max(2000),
  conversation_id: z.string().uuid().nullable().optional(),
  source: z.enum(['text', 'voice']).optional(),
});

async function getRawRequestToken(request: Request): Promise<string | null> {
  const bearer = extractBearerToken(request.headers.get('authorization'));
  if (bearer) return bearer;
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

function getMcpEndpointUrl(request: Request): string {
  const reqOrigin = new URL(request.url).origin;
  // In local dev use the incoming request origin; in production prefer NEXT_PUBLIC_APP_URL if valid.
  if (process.env.NODE_ENV === 'production' && process.env.NEXT_PUBLIC_APP_URL) {
    return `${process.env.NEXT_PUBLIC_APP_URL.replace(/\/+$/, '')}/mcp`;
  }
  return `${reqOrigin}/mcp`;
}

export async function GET(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const url = new URL(request.url);
    const conversationId = url.searchParams.get('conversation_id');
    const conversations = await listUserConversations(user.id);
    const activeId = conversationId ?? conversations[0]?.id ?? null;

    if (!activeId) {
      const cart = await viewCart(user);
      return Response.json({
        conversations,
        active_conversation_id: null,
        messages: [],
        restrictions: null,
        cart,
      });
    }

    const [msgs, restrictions] = await Promise.all([
      getConversationMessages(user.id, activeId),
      getConversationRestrictions(activeId),
    ]);
    const cart = await viewCart(user, buildSafetyProfile(user, restrictions));

    return Response.json({
      conversations,
      active_conversation_id: activeId,
      messages: msgs.map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        tool_trace: m.toolTrace,
        created_at: m.createdAt.toISOString(),
      })),
      restrictions,
      cart,
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser(request);
    const rl = checkRateLimit(`chat:${user.id}`, 20, 60_000);
    if (!rl.allowed) {
      return rateLimitResponse(
        rl,
        'Too many Genie chat messages. Please wait a moment — browsing and cart still work.',
      );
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
    const parsed = chatBodySchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'INVALID_CHAT_INPUT',
        parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        400,
      );
    }

    const mcpUrl = getMcpEndpointUrl(request);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const send = (obj: unknown) => {
          controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
        };
        try {
          await runGenieTurn({
            user,
            bearerToken,
            mcpUrl,
            message: parsed.data.message,
            conversationId: parsed.data.conversation_id ?? null,
            inputSource: parsed.data.source ?? 'text',
            onEvent: send,
          });
        } catch (err) {
          const code = err instanceof AppError ? err.code : 'AGENT_ERROR';
          const message =
            err instanceof AppError
              ? err.message
              : 'Genie encountered an error. Please try again.';
          send({ type: 'error', code, message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'application/x-ndjson; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
