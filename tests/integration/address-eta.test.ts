import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { restaurants, users } from '@/db/schema';
import { calculateEtaMinutes } from '@/lib/cities';
import { createEvalUserAndToken, updateUserProfile } from '@/services/auth.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('P1.5: Changing delivery address updates coordinates and ETA', () => {
  it('changes user lat/lng and ETA for a restaurant when address changes within the same city', async () => {
    const db = getDb();
    const { user } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: [],
      city: 'Bengaluru',
    });
    createdUserIds.push(user.id);

    const [rest] = await db
      .select()
      .from(restaurants)
      .where(eq(restaurants.city, 'Bengaluru'))
      .limit(1);
    expect(rest).toBeDefined();

    await updateUserProfile(user.id, { address: 'Indiranagar 100 Feet Road, Bengaluru' });
    const [u1] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    const eta1 = calculateEtaMinutes(20, rest!.lat, rest!.lng, u1!.lat, u1!.lng).eta_minutes;

    await updateUserProfile(user.id, { address: 'Electronic City Phase 1, Bengaluru' });
    const [u2] = await db.select().from(users).where(eq(users.id, user.id)).limit(1);
    const eta2 = calculateEtaMinutes(20, rest!.lat, rest!.lng, u2!.lat, u2!.lng).eta_minutes;

    expect(u1!.lat !== u2!.lat || u1!.lng !== u2!.lng).toBe(true);
    expect(eta1).not.toBe(eta2);
  }, 20_000);
});
