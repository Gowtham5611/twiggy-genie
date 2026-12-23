import { neon, Pool } from '@neondatabase/serverless';
import { drizzle as drizzleHttp } from 'drizzle-orm/neon-http';
import { drizzle as drizzleServerless } from 'drizzle-orm/neon-serverless';
import * as schema from '@/db/schema';

type DbInstance = ReturnType<typeof drizzleHttp<typeof schema>>;
export type DbTx = Parameters<
  Parameters<ReturnType<typeof drizzleServerless<typeof schema>>['transaction']>[0]
>[0];

let cachedDb: DbInstance | null = null;

/**
 * Lazily initializes the Drizzle Neon HTTP client for stateless reads/writes.
 */
export function getDb(): DbInstance {
  if (cachedDb) return cachedDb;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }
  const sql = neon(url);
  cachedDb = drizzleHttp(sql, { schema });
  return cachedDb;
}

/**
 * Runs a real interactive PostgreSQL transaction via Neon's WebSocket Pool.
 * drizzle-orm/neon-http does NOT support interactive transactions, so atomic
 * multi-step operations (like place_order) use this helper.
 * Each invocation closes its Pool in finally so serverless invocations never
 * leak open WebSocket handles.
 */
export async function withTransaction<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  const txDb = drizzleServerless(pool, { schema });
  try {
    return await txDb.transaction(async (tx) => fn(tx));
  } finally {
    await pool.end();
  }
}
