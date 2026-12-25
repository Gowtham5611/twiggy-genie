import { config } from 'dotenv';
import { inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import {
  DELETE as deleteAvatarRoute,
  GET as getAvatarRoute,
  POST as postAvatarRoute,
} from '@/app/api/auth/avatar/route';
import { GET as getMeRoute } from '@/app/api/auth/me/route';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];
const createdTokens: string[] = [];

afterAll(async () => {
  for (const t of createdTokens) {
    await revokeRawToken(t).catch(() => {});
  }
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

// Valid 1x1 PNG bytes
const TINY_PNG_BYTES = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

describe('Part C: Avatar API owner isolation and magic-byte security', () => {
  it('blocks unauthenticated access, enforces owner-only reads, strips raw data from /me, and rejects SVG spoofing', async () => {
    const userA = await createEvalUserAndToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    const userB = await createEvalUserAndToken({
      diet: 'nonveg',
      allergens: [],
      city: 'Mumbai',
    });
    createdUserIds.push(userA.user.id, userB.user.id);
    createdTokens.push(userA.token, userB.token);

    // 1. Invalid / revoked bearer token returns 401
    const unauthRes = await getAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        headers: { Authorization: 'Bearer invalid-token-should-401' },
      }),
    );
    expect(unauthRes.status).toBe(401);

    // 2. Spoofed SVG masquerading as image/png is rejected
    const svgB64 = Buffer.from('<svg onload="alert(1)"></svg>').toString('base64');
    const spoofRes = await postAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${userA.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data_url: `data:image/png;base64,${svgB64}` }),
      }),
    );
    expect(spoofRes.status).toBeGreaterThanOrEqual(400);

    // 3. User A uploads valid 1x1 PNG
    const pngDataUrl = `data:image/png;base64,${TINY_PNG_BYTES.toString('base64')}`;
    const uploadRes = await postAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${userA.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data_url: pngDataUrl }),
      }),
    );
    expect(uploadRes.status).toBe(200);
    expect(uploadRes.headers.get('cache-control')).toBe('private, no-store');
    expect(uploadRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await uploadRes.json()).toMatchObject({ has_avatar_upload: true });

    // 4. User A can read own avatar with strict private headers
    const getARes = await getAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        headers: { Authorization: `Bearer ${userA.token}` },
      }),
    );
    expect(getARes.status).toBe(200);
    expect(getARes.headers.get('content-type')).toBe('image/png');
    expect(getARes.headers.get('cache-control')).toBe('private, no-store');
    expect(getARes.headers.get('x-content-type-options')).toBe('nosniff');
    const returnedBytes = Buffer.from(await getARes.arrayBuffer());
    expect(returnedBytes.equals(TINY_PNG_BYTES)).toBe(true);

    // 5. User B CANNOT see User A's uploaded avatar
    const getBRes = await getAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        headers: { Authorization: `Bearer ${userB.token}` },
      }),
    );
    expect(getBRes.status).toBe(404);

    // 6. /api/auth/me exposes has_avatar_upload boolean, never raw base64/dataUrl
    const meRes = await getMeRoute(
      new Request('http://localhost:3000/api/auth/me', {
        headers: { Authorization: `Bearer ${userA.token}` },
      }),
    );
    expect(meRes.status).toBe(200);
    const meText = await meRes.text();
    expect(meText).toContain('"has_avatar_upload":true');
    expect(meText).not.toContain('data:image/png;base64');
    expect(meText).not.toContain('avatarDataUrl');

    // 7. Switching to preset clears upload
    const presetRes = await postAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${userA.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ preset: 'dosa' }),
      }),
    );
    expect(presetRes.status).toBe(200);
    expect(await presetRes.json()).toEqual({
      avatar_preset: 'dosa',
      has_avatar_upload: false,
    });

    // 8. DELETE resets to chef preset
    const delRes = await deleteAvatarRoute(
      new Request('http://localhost:3000/api/auth/avatar', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${userA.token}` },
      }),
    );
    expect(delRes.status).toBe(200);
    expect(await delRes.json()).toEqual({
      avatar_preset: 'chef',
      has_avatar_upload: false,
    });
  });
});
