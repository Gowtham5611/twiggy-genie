import { config } from 'dotenv';
import { eq, inArray } from 'drizzle-orm';
import { afterAll, describe, expect, it } from 'vitest';
import { getDb } from '@/db';
import { dishes, groupOrders, restaurants, users } from '@/db/schema';
import { hashToken } from '@/lib/auth';
import { createEvalUserAndToken } from '@/services/auth.service';
import {
  addGuestGroupItem,
  checkoutGroupOrder,
  createGroupOrder,
  getPublicGroupByToken,
} from '@/services/group.service';

config({ path: '.env.local' });

const createdUserIds: string[] = [];

afterAll(async () => {
  if (createdUserIds.length > 0) {
    await getDb().delete(users).where(inArray(users.id, createdUserIds));
  }
});

describe('Bonus 4: Group orders (per-guest safety, organiser-only approval, no token leak)', () => {
  it('enforces each friend allergy independently, leaks zero organiser data, blocks non-organiser checkout, and checks out cleanly', async () => {
    const db = getDb();
    const { user: orgPublic, token: orgToken } = await createEvalUserAndToken({
      diet: 'veg',
      allergens: ['peanut'],
      city: 'Bengaluru',
    });
    const { user: guestPublic } = await createEvalUserAndToken({
      diet: 'nonveg',
      allergens: [],
      city: 'Bengaluru',
    });
    createdUserIds.push(orgPublic.id, guestPublic.id);

    const [orgRow] = await db.select().from(users).where(eq(users.id, orgPublic.id)).limit(1);
    const [otherRow] = await db.select().from(users).where(eq(users.id, guestPublic.id)).limit(1);
    if (!orgRow || !otherRow) throw new Error('Test users missing');

    // Find an open restaurant with BOTH a peanut dish and a safe veg dish
    const openRests = await db.select().from(restaurants).where(eq(restaurants.isOpen, true));
    let targetRestId = '';
    let peanutDishId = '';
    let safeVegDishId = '';
    for (const r of openRests) {
      const ds = await db.select().from(dishes).where(eq(dishes.restaurantId, r.id));
      const pDish = ds.find((d) => d.allergens?.includes('peanut'));
      const sDish = ds.find((d) => d.vegType === 'veg' && (d.allergens?.length ?? 0) === 0);
      if (pDish && sDish) {
        targetRestId = r.id;
        peanutDishId = pDish.id;
        safeVegDishId = sDish.id;
        break;
      }
    }
    expect(targetRestId).toBeTruthy();

    // Organiser creates group order
    const created = await createGroupOrder(orgRow, {
      restaurant_id: targetRestId,
      title: 'Team Lunch',
    });
    expect(created.share_token).toMatch(/^grp_/);

    // Public GET must NOT leak organiser id, email, address, or bearer/share token!
    const pub = await getPublicGroupByToken(created.share_token);
    const rawJson = JSON.stringify(pub);
    expect(rawJson).not.toContain(orgRow.email);
    expect(rawJson).not.toContain(orgRow.address);
    expect(rawJson).not.toContain(orgRow.id);
    expect(rawJson).not.toContain(orgToken);
    expect(rawJson).not.toContain(created.share_token);
    expect(rawJson).not.toContain(hashToken(created.share_token));

    // Friend A (peanut allergy) BLOCKED from peanut dish
    await expect(
      addGuestGroupItem(created.share_token, {
        guest_name: 'Asha',
        diet: 'veg',
        allergens: ['peanut'],
        dish_id: peanutDishId,
      }),
    ).rejects.toMatchObject({ code: 'ALLERGEN_VIOLATION' });

    // Friend A CAN add safe veg dish
    await addGuestGroupItem(created.share_token, {
      guest_name: 'Asha',
      diet: 'veg',
      allergens: ['peanut'],
      dish_id: safeVegDishId,
    });

    // Friend B (no peanut allergy) CAN add peanut dish — Friend A's allergy does not block Friend B
    await addGuestGroupItem(created.share_token, {
      guest_name: 'Vikram',
      diet: 'nonveg',
      allergens: [],
      dish_id: peanutDishId,
    });

    // Non-organiser CANNOT preview or place the group order!
    await expect(
      checkoutGroupOrder(otherRow, created.share_token, { action: 'preview' }),
    ).rejects.toMatchObject({ code: 'FORBIDDEN' });

    // Organiser (veg + peanut allergy) previews WITHOUT acknowledging friend Vikram's peanut conflict -> MUST warn!
    const conflictPreview = await checkoutGroupOrder(orgRow, created.share_token, {
      action: 'preview',
    });
    expect(conflictPreview.requires_organiser_conflict_ack).toBe(true);
    expect(conflictPreview.organiser_conflicts?.length).toBeGreaterThan(0);
    expect(conflictPreview.preview).toBeNull();

    // Organiser CANNOT place without acknowledging the conflict either
    await expect(
      checkoutGroupOrder(orgRow, created.share_token, {
        action: 'place',
        confirmation_id: 'cfm_fake',
      }),
    ).resolves.toMatchObject({ requires_organiser_conflict_ack: true });

    // Once organiser explicitly acknowledges, preview issues cfm_ and place succeeds atomically
    const prevRes = await checkoutGroupOrder(orgRow, created.share_token, {
      action: 'preview',
      acknowledge_organiser_conflict: true,
    });
    const cfmId = prevRes.preview?.confirmation_id;
    expect(cfmId).toMatch(/^cfm_/);

    const placeRes = await checkoutGroupOrder(orgRow, created.share_token, {
      action: 'place',
      confirmation_id: cfmId!,
      acknowledge_organiser_conflict: true,
    });
    expect(placeRes.order?.status).toBe('PLACED');

    // Locked group rejects further guest edits
    await expect(
      addGuestGroupItem(created.share_token, {
        guest_name: 'Late Guest',
        diet: 'nonveg',
        allergens: [],
        dish_id: safeVegDishId,
      }),
    ).rejects.toMatchObject({ code: 'GROUP_LOCKED' });

    // Expired link check on a second group
    const created2 = await createGroupOrder(orgRow, { restaurant_id: targetRestId });
    await db
      .update(groupOrders)
      .set({ expiresAt: new Date(Date.now() - 60_000) })
      .where(eq(groupOrders.id, created2.group.id));
    await expect(
      addGuestGroupItem(created2.share_token, {
        guest_name: 'Too Late',
        diet: 'nonveg',
        allergens: [],
        dish_id: safeVegDishId,
      }),
    ).rejects.toMatchObject({ code: 'GROUP_EXPIRED' });
  }, 45_000);
});
