import { describe, expect, it } from 'vitest';
import { injectCodeRestrictions } from '@/agent/genie';
import { parseChatRestrictions } from '@/agent/restrictions-parser';
import { DEFAULT_SPICY_MIN_LEVEL } from '@/lib/ranking';
import type { EffectiveRestrictions } from '@/services/restrictions.service';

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

describe('deterministic spicy parsing and injection', () => {
  it('defines one shared minimum spice level (3 on 0..5 scale)', () => {
    expect(DEFAULT_SPICY_MIN_LEVEL).toBe(3);
  });

  it('parses spicy requests deterministically to DEFAULT_SPICY_MIN_LEVEL', () => {
    for (const msg of [
      'Something spicy under 300 in 30 minutes, no peanuts',
      'kuch teekha dikhao',
      'masaledar veg biryani please',
      'मुझे कुछ तीखा खाना है',
      'extra spicy noodles',
    ]) {
      const parsed = parseChatRestrictions(msg);
      expect(parsed.minSpice, msg).toBe(DEFAULT_SPICY_MIN_LEVEL);
    }
  });

  it('does NOT set minSpice for mild, negated, or less-spicy phrases', () => {
    for (const msg of [
      'not spicy please',
      'less spicy paneer',
      'swap the paneer for something less spicy',
      'no spice, mild food only',
      'bina mirch ka dal',
      'kam teekha khana',
      'plain dosa',
    ]) {
      const parsed = parseChatRestrictions(msg);
      expect(parsed.minSpice, msg).toBeNull();
    }
  });

  it('overrides arbitrary LLM min_spice on search_restaurants without relaxing safety, budget, or ETA', () => {
    const restrictions: EffectiveRestrictions = {
      ...emptyRestrictions,
      extraAllergens: ['soy'],
      overrideDiet: 'jain',
      maxBudget: 300,
      maxEtaMinutes: 30,
    };

    const injectedFromHigher = injectCodeRestrictions(
      'search_restaurants',
      { min_spice: 5, max_price: 500, max_eta_minutes: 60 },
      baseUser,
      restrictions,
      DEFAULT_SPICY_MIN_LEVEL,
    );
    expect(injectedFromHigher.min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL);
    expect(injectedFromHigher.extra_allergens).toEqual(['soy']);
    expect(injectedFromHigher.strict_diet).toBe('jain');
    expect(injectedFromHigher.max_price).toBe(270);
    expect(injectedFromHigher.max_eta_minutes).toBe(30);

    const injectedFromMissing = injectCodeRestrictions(
      'search_restaurants',
      { query: 'veg' },
      baseUser,
      restrictions,
      DEFAULT_SPICY_MIN_LEVEL,
    );
    expect(injectedFromMissing.min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL);
  });
});
