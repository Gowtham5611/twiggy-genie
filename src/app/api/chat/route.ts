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
  mode: z.enum(['auto', 'quick']).optional(),
  dish_id: z.string().trim().regex(/^D\d{3,4}$/i).optional(),
  replace_cart: z.boolean().optional(),
  client_request_id: z.string().trim().min(6).max(80).optional(),
});

// Lightweight per-instance idempotency map so double-clicks or retries cannot
// duplicate cart mutations or orders inside the same warm serverless instance.
const seenRequestIds = new Map<string, number>();
const REQUEST_DEDUP_TTL_MS = 2 * 60 * 1000;

function registerClientRequestId(userId: string, reqId?: string): boolean {
  if (!reqId) return true;
  const now = Date.now();
  if (seenRequestIds.size > 5000) {
    for (const [k, exp] of seenRequestIds) {
      if (exp <= now) seenRequestIds.delete(k);
    }
  }
  const key = `${userId}:${reqId}`;
  const exp = seenRequestIds.get(key);
  if (exp && exp > now) return false;
  seenRequestIds.set(key, now + REQUEST_DEDUP_TTL_MS);
  return true;
}

async function getRawRequestToken(request: Request): Promise<string | null> {
  const bearer = extractBearerToken(request.headers.get('authorization'));
  if (bearer) return bearer;
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
}

function getMcpEndpointUrl(request: Request): string {
  const reqOrigin = new URL(request.url).origin;
  const hostname = new URL(request.url).hostname;
  // Always call the same origin on localhost/preview deploys so self-calls never stall across hosts.
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.vercel.app')) {
    return `${reqOrigin}/mcp`;
  }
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

    if (!registerClientRequestId(user.id, parsed.data.client_request_id)) {
      throw new AppError(
        'DUPLICATE_REQUEST',
        'That message is already being processed. Check your ticket before retrying.',
        409,
      );
    }

    const mcpUrl = getMcpEndpointUrl(request);
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        let errorEmitted = false;
        const send = (obj: unknown) => {
          if (obj && typeof obj === 'object' && (obj as { type?: string }).type === 'error') {
            errorEmitted = true;
          }
          controller.enqueue(encoder.encode(`${JSON.stringify(obj)}\n`));
        };
        // Immediately flush a live status chunk so the UI never hangs blind.
        send({ type: 'status', label: 'Connecting to MCP…' });
        try {
          await runGenieTurn({
            user,
            bearerToken,
            mcpUrl,
            message: parsed.data.message,
            conversationId: parsed.data.conversation_id ?? null,
            inputSource: parsed.data.source ?? 'text',
            mode: parsed.data.mode ?? 'auto',
            selectedDishId: parsed.data.dish_id ? parsed.data.dish_id.toUpperCase() : null,
            replaceCart: parsed.data.replace_cart === true,
            onEvent: send,
          });
        } catch (err) {
          if (!errorEmitted) {
            const code = err instanceof AppError ? err.code : 'AGENT_ERROR';
            const message =
              err instanceof AppError
                ? err.message
                : 'Genie encountered an error. Please try again.';
            send({ type: 'error', code, message, cart_mutated: false });
          }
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
