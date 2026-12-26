import { describe, expect, it } from 'vitest';
import { parseChatRestrictions } from '@/agent/restrictions-parser';

describe('Evidence pass: misspelled allergen & Hinglish mat-daalna regression', () => {
  it('catches doubled-consonant misspelling peanutt', () => {
    const r = parseChatRestrictions('no peanutt please');
    expect(r.extraAllergens).toContain('peanut');
  });

  it('catches transposed misspelling gluetn', () => {
    const r = parseChatRestrictions('avoid gluetn');
    expect(r.extraAllergens).toContain('gluten');
  });

  it('catches Hinglish mat daalna / mat dalna / mat daaliye negation cues', () => {
    expect(parseChatRestrictions('khane me doodh mat daalna').extraAllergens).toContain('dairy');
    expect(parseChatRestrictions('sabji me kaju mat dalna').extraAllergens).toContain('tree_nut');
    expect(parseChatRestrictions('is dish me moongfali mat daaliye').extraAllergens).toContain('peanut');
  });
});
