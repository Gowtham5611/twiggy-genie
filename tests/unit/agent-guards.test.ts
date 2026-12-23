import { describe, expect, it } from 'vitest';
import { isClearApproval } from '@/agent/approval-parser';
import { parseChatRestrictions } from '@/agent/restrictions-parser';

describe('isClearApproval', () => {
  it('accepts clear standalone approvals', () => {
    for (const msg of ['yes', 'Yes!', 'yeah', 'confirm', 'confirm order', 'place it', 'go ahead', 'haan']) {
      expect(isClearApproval(msg)).toBe(true);
    }
  });

  it('rejects approvals with caveats, modifications, questions, numbers, or negations', () => {
    for (const msg of [
      'yes, but change the paneer',
      'yes and add one more',
      'Yes, swap it for something less spicy',
      'yes?',
      'yes make it two',
      'no',
      'not yet',
      'yes, without peanuts',
      'confirm ₹500',
      'actually wait',
      '',
    ]) {
      expect(isClearApproval(msg)).toBe(false);
    }
  });
});

describe('parseChatRestrictions', () => {
  it('extracts allergens, stricter diet, and budget caps deterministically', () => {
    const r1 = parseChatRestrictions(
      'order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian',
    );
    expect(r1.extraAllergens).toContain('peanut');
    expect(r1.overrideDiet).toBe('veg');
    expect(r1.maxBudget).toBe(300);

    const r2 = parseChatRestrictions('jain food, gluten free');
    expect(r2.extraAllergens).toContain('gluten');
    expect(r2.overrideDiet).toBe('jain');

    const r3 = parseChatRestrictions('chinese food, I am allergic to soy');
    expect(r3.extraAllergens).toContain('soy');

    const r4 = parseChatRestrictions('a vegetarian dinner without dairy under ₹350');
    expect(r4.extraAllergens).toContain('dairy');
    expect(r4.overrideDiet).toBe('veg');
    expect(r4.maxBudget).toBe(350);

    const r5 = parseChatRestrictions('something nice');
    expect(r5.extraAllergens).toEqual([]);
    expect(r5.overrideDiet).toBeNull();
    expect(r5.maxBudget).toBeNull();
  });

  it('handles synonym forms like groundnuts, kaju, and eggless', () => {
    expect(parseChatRestrictions('no groundnuts today').extraAllergens).toContain('peanut');
    expect(parseChatRestrictions('avoid kaju please').extraAllergens).toContain('tree_nut');
    expect(parseChatRestrictions('eggless dessert below 150').extraAllergens).toContain('egg');
    expect(parseChatRestrictions('eggless dessert below 150').maxBudget).toBe(150);
  });
});
