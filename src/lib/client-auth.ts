'use client';

let inflight: Promise<{ authenticated: boolean; user: Record<string, unknown> | null }> | null =
  null;
let cachedAt = 0;
let cachedVal: { authenticated: boolean; user: Record<string, unknown> | null } | null = null;

/**
 * Shared client-side session check so pages never fire unauthenticated calls to
 * /api/cart, /api/orders, /api/groups, /api/orders/usual, or /api/chat.
 * Server-side 401 enforcement on every protected endpoint remains unchanged.
 */
export async function getClientSession(force = false): Promise<{
  authenticated: boolean;
  user: Record<string, unknown> | null;
}> {
  if (!force && cachedVal && Date.now() - cachedAt < 2000) {
    return cachedVal;
  }
  if (!force && inflight) return inflight;

  inflight = fetch('/api/auth/me', { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) return { authenticated: false, user: null };
      const json = await res.json();
      return {
        authenticated: Boolean(json?.user),
        user: (json?.user ?? null) as Record<string, unknown> | null,
      };
    })
    .catch(() => ({ authenticated: false, user: null }))
    .then((result) => {
      if (result.authenticated) {
        cachedVal = result;
        cachedAt = Date.now();
      } else {
        cachedVal = null;
        cachedAt = 0;
      }
      inflight = null;
      return result;
    });

  return inflight;
}

export function clearClientSessionCache() {
  cachedVal = null;
  cachedAt = 0;
  inflight = null;
}
