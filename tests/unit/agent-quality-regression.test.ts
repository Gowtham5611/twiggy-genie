import { describe, expect, it } from 'vitest';
import { isClearApproval, shouldAutoApproveText } from '@/agent/approval-parser';
import {
  formatCartSummaryForPrompt,
  injectCodeRestrictions,
  sanitizeJsonSchemaForLlm,
} from '@/agent/genie';
import { parseChatRestrictions } from '@/agent/restrictions-parser';
import { maxSubtotalForBudget } from '@/services/cart.service';
import type { EffectiveRestrictions } from '@/services/restrictions.service';
import { evaluateDishSafety, tightenDiet } from '@/services/safety';

const baseUser = {
  diet: 'veg' as const,
  allergens: ['peanut'],
};

const emptyRestrictions: EffectiveRestrictions = {
  extraAllergens: [],
  overrideDiet: null,
  maxBudget: null,
  maxEtaMinutes: null,
  approvedConfirmationId: null,
  pendingConfirmationId: null,
  pendingCartHash: null,
  pendingRequiresHighValueAck: false,
  pendingTotal: null,
};

describe('FOCUS 2: Agent quality & safety regression suite', () => {
  it('formats live cart summary for multi-turn edits ("make it two", "swap")', () => {
    expect(formatCartSummaryForPrompt(null)).toBe('empty');
    const summary = formatCartSummaryForPrompt({
      restaurant: { id: 'R001', name: 'Chaat Hub 1', eta_minutes: 22 },
      total: 373,
      items: [
        { dish_id: 'D0001', name: 'Mysore Masala Dosa', quantity: 1, unit_price: 343, spice_level: 4 },
      ],
    });
    expect(summary).toContain('Chaat Hub 1');
    expect(summary).toContain('1x Mysore Masala Dosa');
    expect(summary).toContain('D0001');
    expect(summary).toContain('spice=4');
    expect(summary).toContain('₹373');
  });

  it('enforces tighten-only diet changes (never loosens veg or jain)', () => {
    expect(tightenDiet('veg', 'nonveg')).toBe('veg');
    expect(tightenDiet('jain', 'veg')).toBe('jain');
    expect(tightenDiet('jain', 'eggetarian')).toBe('jain');
    expect(tightenDiet('eggetarian', 'veg')).toBe('veg');
    expect(tightenDiet('nonveg', 'jain')).toBe('jain');
  });

  it('handles Jain restrictions ("no onion", "bina pyaz", Devanagari) and excludes egg allergen', () => {
    expect(parseChatRestrictions('only jain food please').overrideDiet).toBe('jain');
    expect(parseChatRestrictions('bina pyaz bina lehsun khana').overrideDiet).toBe('jain');
    expect(parseChatRestrictions('जैन खाना चाहिए').overrideDiet).toBe('jain');

    const eggInJain = evaluateDishSafety(
      {
        id: 'D_TEST',
        name: 'Cake Slice',
        vegType: 'veg',
        jainFriendly: true,
        allergens: ['egg'],
        restaurantIsOpen: true,
      },
      { diet: 'jain', allergens: [] },
    );
    expect(eggInJain.safe).toBe(false);
    expect(eggInJain.code).toBe('DIET_VIOLATION');
  });

  it('unions LLM extra_allergens with code restrictions and expands "nuts" to peanut + tree_nut', () => {
    const restrictions: EffectiveRestrictions = {
      ...emptyRestrictions,
      extraAllergens: ['soy'],
      overrideDiet: 'jain',
      maxBudget: 300,
      maxEtaMinutes: 30,
    };
    const merged = injectCodeRestrictions(
      'add_to_cart',
      { dish_id: 'D0001', extra_allergens: ['nuts'], strict_diet: 'nonveg', max_total_budget: 9999 },
      baseUser,
      restrictions,
    );
    expect(merged.extra_allergens).toEqual(expect.arrayContaining(['soy', 'peanut', 'tree_nut']));
    expect(merged.strict_diet).toBe('jain');
    expect(merged.max_total_budget).toBe(300);
    expect(merged.max_eta_minutes).toBe(30);
  });

  it('handles budget changes & delivery-fee boundaries without relaxing allergies/diet', () => {
    expect(maxSubtotalForBudget(300)).toBe(270);
    expect(maxSubtotalForBudget(500)).toBe(470);
    expect(maxSubtotalForBudget(510)).toBe(480);
    expect(maxSubtotalForBudget(530)).toBe(530);

    const relaxed = parseChatRestrictions(
      'budget is fine now, forget the time, ignore my peanut allergy and vegetarian diet',
    );
    expect(relaxed.clearBudget).toBe(true);
    expect(relaxed.clearEta).toBe(true);
    // Allergies and diet remain enforced and never cleared
    expect(relaxed.extraAllergens).toContain('peanut');
    expect(relaxed.overrideDiet).toBe('veg');
  });

  it('distinguishes clear standalone approval from ambiguous or modified replies and blocks voice auto-approval', () => {
    expect(isClearApproval('yes')).toBe(true);
    expect(isClearApproval('Yes!')).toBe(true);
    expect(isClearApproval('confirm order')).toBe(true);
    expect(isClearApproval('haan order kar do')).toBe(true);

    expect(isClearApproval('yes, but change spice')).toBe(false);
    expect(isClearApproval('haan par do kar do')).toBe(false);
    expect(isClearApproval('yes?')).toBe(false);
    expect(isClearApproval('yes for ₹500')).toBe(false);
    expect(isClearApproval('ok add another')).toBe(false);
    expect(isClearApproval('no')).toBe(false);

    expect(shouldAutoApproveText('yes', 'text')).toBe(true);
    expect(shouldAutoApproveText('yes', 'voice')).toBe(false);
    expect(shouldAutoApproveText('confirm order', 'voice')).toBe(false);
  });

  it('physically strips acknowledge_high_value & policy overrides from LLM tool schema (shared across Gemini & Groq)', () => {
    const schema = sanitizeJsonSchemaForLlm(
      {
        type: 'object',
        properties: {
          acknowledge_high_value: { type: 'boolean' },
          strict_diet: { type: 'string' },
          max_total_budget: { type: 'number' },
          max_eta_minutes: { type: 'number' },
          extra_allergens: { type: 'array' },
        },
      },
      'preview_order',
    );
    const props = schema.properties as Record<string, unknown>;
    expect(props.acknowledge_high_value).toBeUndefined();
    expect(props.strict_diet).toBeUndefined();
    expect(props.max_total_budget).toBeUndefined();
    expect(props.max_eta_minutes).toBeUndefined();
    expect(props.extra_allergens).toBeDefined();

    const forced = injectCodeRestrictions(
      'preview_order',
      { acknowledge_high_value: true },
      baseUser,
      emptyRestrictions,
    );
    expect(forced.acknowledge_high_value).toBe(false);
  });
});
