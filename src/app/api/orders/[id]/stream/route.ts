import { toErrorResponse } from '@/lib/errors';
import { requireRequestUser } from '@/services/auth.service';
import { trackOrder } from '@/services/order.service';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Server-Sent Events stream pushing deterministic timestamp-derived order
 * status updates every 2 seconds until DELIVERED/CANCELLED or client disconnect.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const user = await requireRequestUser(request);
    const { id } = await context.params;
    // Validate ownership before opening SSE stream
    const initial = await trackOrder(user.id, id);

    const encoder = new TextEncoder();
    let timer: ReturnType<typeof setInterval> | null = null;
    let lastStatus = initial.status;
    let ticks = 0;

    const stream = new ReadableStream({
      start(controller) {
        const send = (payload: unknown) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        };
        send({ order: initial });

        if (initial.status === 'DELIVERED' || initial.status === 'CANCELLED') {
          controller.close();
          return;
        }

        timer = setInterval(async () => {
          ticks += 1;
          try {
            const current = await trackOrder(user.id, id);
            if (current.status !== lastStatus || ticks % 5 === 0) {
              lastStatus = current.status;
              send({ order: current });
            }
            if (
              current.status === 'DELIVERED' ||
              current.status === 'CANCELLED' ||
              ticks >= 26
            ) {
              if (timer) clearInterval(timer);
              controller.close();
            }
          } catch {
            if (timer) clearInterval(timer);
            controller.close();
          }
        }, 2000);

        request.signal.addEventListener('abort', () => {
          if (timer) clearInterval(timer);
          try {
            controller.close();
          } catch {}
        });
      },
      cancel() {
        if (timer) clearInterval(timer);
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
      },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
