import { describe, expect, it } from 'vitest';
import { isClearApproval } from '@/agent/approval-parser';
import { parseChatRestrictions } from '@/agent/restrictions-parser';

describe('Bonus 2: Hinglish approval & modification guard', () => {
  it('accepts clean standalone Hinglish approvals', () => {
    for (const msg of ['haan', 'haan ji', 'haan order karo', 'haan order kar do', 'confirm kar do', 'theek hai order karo']) {
      expect(isClearApproval(msg)).toBe(true);
    }
  });

  it('rejects "Haan par do kar do" and any Hinglish caveat/change/negation', () => {
    for (const msg of [
      'Haan par do kar do',
      'haan, lekin kam teekha karna',
      'haan magar paneer hata do',
      'haan bas ek aur daal do',
      'haan, badal do',
      'nahi',
      'nhi ruko',
      'mat bhejo',
      'haan par moongfali nahi',
    ]) {
      expect(isClearApproval(msg)).toBe(false);
    }
  });
});

describe('Bonus 2: Hinglish allergy, diet, and budget extraction', () => {
  it('blocks peanuts for "mujhe moongfali se allergy hai"', () => {
    const r = parseChatRestrictions('mujhe moongfali se allergy hai');
    expect(r.extraAllergens).toContain('peanut');
  });

  it('extracts Hinglish diets, allergens, and budgets', () => {
    const r1 = parseChatRestrictions('shakahari khana 300 ke andar, bina doodh aur bina maida');
    expect(r1.overrideDiet).toBe('veg');
    expect(r1.maxBudget).toBe(300);
    expect(r1.extraAllergens).toEqual(expect.arrayContaining(['dairy', 'gluten']));

    const r2 = parseChatRestrictions('bina pyaz lehsun jain dinner, kaju se allergy hai, 350 se kam');
    expect(r2.overrideDiet).toBe('jain');
    expect(r2.extraAllergens).toContain('tree_nut');
    expect(r2.maxBudget).toBe(350);

    const r3 = parseChatRestrictions('anda nahi aur jhinga se allergy');
    expect(r3.extraAllergens).toEqual(expect.arrayContaining(['egg', 'shellfish']));
  });
});
