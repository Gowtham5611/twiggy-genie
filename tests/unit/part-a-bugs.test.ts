import { describe, expect, it, vi } from 'vitest';
import { parseChatRestrictions } from '@/agent/restrictions-parser';
import { parseQuickIntent, runQuickModeTurn } from '@/agent/quick-mode';

const EMPTY_RESTRICTIONS = {
  extraAllergens: [],
  overrideDiet: null,
  maxBudget: null,
  maxEtaMinutes: null,
  pendingConfirmationId: null,
  pendingRequiresHighValueAck: false,
  pendingTotal: null,
  pendingCartHash: null,
  approvedConfirmationId: null,
};

describe('Part A bug fixes (failing tests first)', () => {
  it('1. Hinglish allergy + dish request blocks peanut without falsely blocking requested paneer', () => {
    const parsed = parseChatRestrictions('mujhe moongfali se allergy hai, kuch paneer dikhao');
    expect(parsed.extraAllergens).toContain('peanut');
    expect(parsed.extraAllergens).not.toContain('dairy');

    // Multi-allergen comma lists must STILL block every allergen!
    const multi = parseChatRestrictions('I have allergies: peanut, shellfish');
    expect(multi.extraAllergens).toContain('peanut');
    expect(multi.extraAllergens).toContain('shellfish');
  });

  it('2. Quick Mode extracts clean dish query from Hinglish sentence', () => {
    const intent = parseQuickIntent('mujhe moongfali se allergy hai, kuch paneer dikhao');
    expect(intent.kind).toBe('search');
    expect(intent.query).toBe('paneer');
  });

  it('3. "yes, but make it less spicy" in Quick Mode never orders and never searches a bogus dish name', async () => {
    const callTool = vi.fn();
    const res = await runQuickModeTurn({
      callTool,
      user: { city: 'Bengaluru', diet: 'veg', allergens: [], defaultBudget: 500 },
      restrictions: EMPTY_RESTRICTIONS,
      message: 'yes, but make it less spicy',
    });
    expect(callTool).not.toHaveBeenCalledWith('place_order', expect.anything());
    expect(callTool).not.toHaveBeenCalledWith('search_restaurants', expect.objectContaining({ query: expect.stringMatching(/yes|but/i) }));
    expect(res.reply).toMatch(/did\s+\**not\**\s+place|not placed|no order placed/i);
  });
});
