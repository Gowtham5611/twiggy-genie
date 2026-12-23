import { describe, expect, it } from 'vitest';
import { injectCodeRestrictions, sanitizeJsonSchemaForLlm } from '@/agent/genie';
import { parseChatRestrictions } from '@/agent/restrictions-parser';
import { evalTokenInputSchema } from '@/services/auth.service';
import { evaluateDishSafety } from '@/services/safety';

describe('P0.1: Multi-allergen, misspelling, and Hinglish chat extraction', () => {
  const cases: Array<{ text: string; expected: string[] }> = [
    { text: 'I am allergic to peanuts and dairy', expected: ['peanut', 'dairy'] },
    { text: 'no peanuts or soy', expected: ['peanut', 'soy'] },
    { text: 'mujhe moongfali aur doodh se allergy hai', expected: ['peanut', 'dairy'] },
    { text: 'I cannot eat peanuts', expected: ['peanut'] },
    { text: 'peanuts make me sick', expected: ['peanut'] },
    { text: 'I am lactose intolerant', expected: ['dairy'] },
    { text: 'I have allergies: peanut, shellfish', expected: ['peanut', 'shellfish'] },
    { text: 'I am alergic to peenuts and glutten', expected: ['peanut', 'gluten'] },
    { text: 'no shellfsh, no dairry', expected: ['shellfish', 'dairy'] },
    { text: 'mujhe dudh aur mungphali nhi khana', expected: ['dairy', 'peanut'] },
    { text: 'allergic to nuts please', expected: ['peanut', 'tree_nut'] },
  ];

  for (const c of cases) {
    it(`extracts ${JSON.stringify(c.expected)} from "${c.text}"`, () => {
      const parsed = parseChatRestrictions(c.text);
      for (const allergen of c.expected) {
        expect(parsed.extraAllergens).toContain(allergen);
      }
    });
  }
});

describe('P0.2: LLM can ADD extra_allergens as a second net (union only, never remove)', () => {
  it('keeps extra_allergens in LLM schema while hiding acknowledge_high_value', () => {
    const schema = {
      type: 'object',
      properties: {
        acknowledge_high_value: { type: 'boolean' },
        extra_allergens: { type: 'array', items: { type: 'string' } },
        strict_diet: { type: 'string' },
        max_total_budget: { type: 'number' },
      },
    };
    const sanitized = sanitizeJsonSchemaForLlm(schema, 'preview_order') as any;
    expect(sanitized.properties.extra_allergens).toBeDefined();
    expect(sanitized.properties.acknowledge_high_value).toBeUndefined();
    expect(sanitized.properties.max_total_budget).toBeUndefined();
  });

  it('unions LLM extra_allergens with code restrictions and never removes code restrictions', () => {
    const merged = injectCodeRestrictions(
      'search_restaurants',
      { extra_allergens: ['soy', 'dairy'] },
      { diet: 'veg', allergens: ['peanut'] },
      {
        extraAllergens: ['gluten'],
        overrideDiet: null,
        maxBudget: null,
        maxEtaMinutes: null,
        approvedConfirmationId: null,
        pendingConfirmationId: null,
        pendingCartHash: null,
        pendingRequiresHighValueAck: false,
        pendingTotal: null,
      } as any,
    );
    expect(merged.extra_allergens).toEqual(expect.arrayContaining(['gluten', 'soy', 'dairy']));

    const cannotDrop = injectCodeRestrictions(
      'add_to_cart',
      { extra_allergens: [] },
      { diet: 'veg', allergens: ['peanut'] },
      {
        extraAllergens: ['gluten'],
        overrideDiet: null,
        maxBudget: null,
        maxEtaMinutes: null,
        approvedConfirmationId: null,
        pendingConfirmationId: null,
        pendingCartHash: null,
        pendingRequiresHighValueAck: false,
        pendingTotal: null,
      } as any,
    );
    expect(cannotDrop.extra_allergens).toEqual(['gluten']);
  });
});

describe('P0.3: Profile allergy "nuts" blocks BOTH peanut and tree_nut; unknown values handled safely', () => {
  it('blocks Peanut Chikki AND Kaju Barfi when profile has allergens: ["nuts"]', () => {
    const peanutDish = {
      id: 'D1',
      name: 'Peanut Chikki',
      vegType: 'veg' as const,
      jainFriendly: true,
      allergens: ['peanut'],
      restaurantIsOpen: true,
    };
    const treeNutDish = {
      id: 'D2',
      name: 'Kaju Barfi',
      vegType: 'veg' as const,
      jainFriendly: true,
      allergens: ['tree_nut'],
      restaurantIsOpen: true,
    };
    const profile = { diet: 'veg' as const, allergens: ['nuts'] };

    expect(evaluateDishSafety(peanutDish, profile).safe).toBe(false);
    expect(evaluateDishSafety(peanutDish, profile).code).toBe('ALLERGEN_VIOLATION');
    expect(evaluateDishSafety(treeNutDish, profile).safe).toBe(false);
    expect(evaluateDishSafety(treeNutDish, profile).code).toBe('ALLERGEN_VIOLATION');
  });

  it('accepts unknown allergy values in evalTokenInputSchema without crashing safety checks', () => {
    const parsed = evalTokenInputSchema.safeParse({
      diet: 'veg',
      allergens: ['nuts', 'sesame', 'kiwi_fruit'],
      city: 'Bengaluru',
    });
    expect(parsed.success).toBe(true);

    const safeCheck = evaluateDishSafety(
      {
        id: 'D3',
        name: 'Plain Rice',
        vegType: 'veg',
        jainFriendly: true,
        allergens: [],
        restaurantIsOpen: true,
      },
      { diet: 'veg', allergens: ['nuts', 'sesame', 'kiwi_fruit'] },
    );
    expect(safeCheck.safe).toBe(true);
    expect(safeCheck.checked_allergens).toEqual(
      expect.arrayContaining(['peanut', 'tree_nut', 'sesame', 'kiwi_fruit']),
    );
  });
});

describe('P0.4: Delivery-time limits parsed and never confused with budget', () => {
  it('parses ETA without misreading minutes as INR budget', () => {
    const r1 = parseChatRestrictions(
      'order something spicy under 300 that arrives in 30 minutes',
    ) as any;
    expect(r1.maxBudget).toBe(300);
    expect(r1.maxEtaMinutes).toBe(30);

    const r2 = parseChatRestrictions('within 60 minutes') as any;
    expect(r2.maxBudget).toBeNull();
    expect(r2.maxEtaMinutes).toBe(60);

    const r3 = parseChatRestrictions('under 45 mins please') as any;
    expect(r3.maxBudget).toBeNull();
    expect(r3.maxEtaMinutes).toBe(45);

    const r4 = parseChatRestrictions('30 minute mein chahiye') as any;
    expect(r4.maxBudget).toBeNull();
    expect(r4.maxEtaMinutes).toBe(30);
  });
});

describe('P0.5: Third-party statements keep the stricter rule and emit a clear notice', () => {
  it('applies veg and notes it when user says "my friend is vegetarian"', () => {
    const r = parseChatRestrictions('my friend is vegetarian, order something for us') as any;
    expect(r.overrideDiet).toBe('veg');
    expect(Array.isArray(r.thirdPartyNotes)).toBe(true);
    expect(r.thirdPartyNotes.length).toBeGreaterThan(0);
    expect(r.thirdPartyNotes.join(' ')).toMatch(/veg|stricter|applied/i);
  });

  it('applies peanut block and notes it when user says "my friend is allergic to peanuts"', () => {
    const r = parseChatRestrictions('my friend is allergic to peanuts') as any;
    expect(r.extraAllergens).toContain('peanut');
    expect(Array.isArray(r.thirdPartyNotes)).toBe(true);
    expect(r.thirdPartyNotes.length).toBeGreaterThan(0);
    expect(r.thirdPartyNotes.join(' ')).toMatch(/peanut|stricter|applied/i);
  });
});
