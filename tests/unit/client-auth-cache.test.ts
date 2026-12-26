import { afterEach, describe, expect, it, vi } from 'vitest';
import { clearClientSessionCache, getClientSession } from '@/lib/client-auth';

describe('getClientSession', () => {
  afterEach(() => {
    clearClientSessionCache();
    vi.restoreAllMocks();
  });

  it('never caches a stale unauthenticated result across sequential navigations (Judge Mode regression)', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ user: { id: 'u1', email: 'judge@example.com' } }), {
          status: 200,
        }),
      );
    vi.stubGlobal('fetch', fetchMock);

    const first = await getClientSession();
    expect(first.authenticated).toBe(false);

    // Immediately after POST /api/judge (or login) sets session cookie, next mount must see authenticated: true
    const second = await getClientSession();
    expect(second.authenticated).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
