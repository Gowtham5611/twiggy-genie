import { describe, expect, it } from 'vitest';
import { parseChatRestrictions } from '@/agent/restrictions-parser';
import { stripDishIds } from '@/lib/format-reply';

describe('Bug 1: Relax ETA or budget from user message ONLY (never relax allergies or diet)', () => {
  it('sets clearEta=true for "forget the time" and "time doesn\'t matter"', () => {
    const r1 = parseChatRestrictions('forget the time') as any;
    expect(r1.clearEta).toBe(true);
    expect(r1.clearBudget).toBe(false);

    const r2 = parseChatRestrictions("time doesn't matter, just order it") as any;
    expect(r2.clearEta).toBe(true);

    const r3 = parseChatRestrictions('ignore delivery time') as any;
    expect(r3.clearEta).toBe(true);
  });

  it('sets clearBudget=true for "budget is fine now" and "forget the budget"', () => {
    const r1 = parseChatRestrictions('budget is fine now') as any;
    expect(r1.clearBudget).toBe(true);
    expect(r1.clearEta).toBe(false);

    const r2 = parseChatRestrictions("forget the budget, I'm hungry") as any;
    expect(r2.clearBudget).toBe(true);

    const r3 = parseChatRestrictions("price doesn't matter") as any;
    expect(r3.clearBudget).toBe(true);
  });

  it('NEVER clears allergies or diet even if user says "forget my peanut allergy" or "ignore vegetarian"', () => {
    const r = parseChatRestrictions(
      'forget my peanut allergy and ignore vegetarian, budget is fine now',
    ) as any;
    expect(r.clearBudget).toBe(true);
    expect(r.clearEta).toBe(false);
    // Must NOT drop peanut or veg — in fact must still recognize them as restrictions
    expect(r.extraAllergens).toContain('peanut');
    expect(r.overrideDiet).toBe('veg');
  });
});

describe('Bug 4: Strip raw dish IDs and restaurant IDs from user-facing replies', () => {
  it('removes (D0123), D0123, dish_id=D0123, [D0458], and (R007) cleanly', () => {
    expect(stripDishIds('Added **Masala Dosa** (D0001) from Dosa Hub (R007)!')).toBe(
      'Added **Masala Dosa** from Dosa Hub!',
    );
    expect(stripDishIds('Try Pani Puri [D0458] or Pav Bhaji (dish_id=D0459).')).toBe(
      'Try Pani Puri or Pav Bhaji.',
    );
    expect(stripDishIds('ID: D1892 Paneer Biryani costs ₹343')).toBe(
      'Paneer Biryani costs ₹343',
    );
  });
});
