import { config } from 'dotenv';
import { inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { GET as getRestaurantsRoute } from '@/app/api/restaurants/route';
import { getDb } from '@/db';
import { users } from '@/db/schema';
import { createEvalUserAndToken, revokeRawToken } from '@/services/auth.service';
import { updateUserProfile } from '@/services/auth.service';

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

describe('Part A #1: Commerce API filters, ETA, closed restaurants, and address change', () => {
  it('enforces min_rating and max_eta_minutes, excludes closed restaurants, and updates ETA on address change', async () => {
    const { user, token } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    createdUserIds.push(user.id);
    createdTokens.push(token);

    // 1. min_rating + max_eta_minutes + open_only
    const res = await getRestaurantsRoute(
      new Request(
        'http://localhost:3000/api/restaurants?city=Bengaluru&min_rating=4.0&max_eta_minutes=35&open_only=true&limit=20',
        { headers: { Authorization: `Bearer ${token}` } },
      ),
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.restaurants.length).toBeGreaterThan(0);
    for (const r of json.restaurants) {
      expect(r.rating).toBeGreaterThanOrEqual(4.0);
      expect(r.eta_minutes).toBeLessThanOrEqual(35);
      expect(r.is_open).toBe(true);
      expect(r.id).not.toBe('R013'); // closed restaurant excluded
    }

    // 2. Compare ETA before and after changing delivery address
    const before = await (
      await getRestaurantsRoute(
        new Request('http://localhost:3000/api/restaurants?city=Bengaluru&open_only=true&limit=20', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      )
    ).json();
    const beforeById = new Map<string, number>(
      before.restaurants.map((r: { id: string; eta_minutes: number }) => [r.id, r.eta_minutes]),
    );

    await updateUserProfile(user.id, { address: 'Electronic City Phase 1, Bengaluru' });
    const after = await (
      await getRestaurantsRoute(
        new Request('http://localhost:3000/api/restaurants?city=Bengaluru&open_only=true&limit=20', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      )
    ).json();

    let changedCount = 0;
    for (const r of after.restaurants as Array<{ id: string; eta_minutes: number }>) {
      const prev = beforeById.get(r.id);
      if (prev !== undefined && prev !== r.eta_minutes) changedCount++;
    }
    expect(changedCount).toBeGreaterThan(0);
  });
});
