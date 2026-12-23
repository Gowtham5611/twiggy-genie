import { count } from 'drizzle-orm';
import { getDb } from '@/db';
import { dishes, restaurants } from '@/db/schema';

export const dynamic = 'force-dynamic';

export async function GET() {
  const startedAt = Date.now();
  try {
    const db = getDb();
    const [rCount] = await db.select({ total: count() }).from(restaurants);
    const [dCount] = await db.select({ total: count() }).from(dishes);
    return Response.json({
      ok: true,
      service: 'twiggy-genie',
      db: 'connected',
      counts: {
        restaurants: Number(rCount?.total ?? 0),
        dishes: Number(dCount?.total ?? 0),
      },
      latency_ms: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[health-check]', err instanceof Error ? err.message : 'Unknown DB error');
    return Response.json(
      {
        ok: false,
        service: 'twiggy-genie',
        db: 'disconnected',
        latency_ms: Date.now() - startedAt,
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
