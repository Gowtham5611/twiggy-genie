import { describe, expect, it } from 'vitest';
import { parseChatRestrictions } from '@/agent/restrictions-parser';

describe('Option 1.3: Devanagari, plural rashes, and cross-sentence "also" allergy extraction', () => {
  const cases: Array<{ text: string; expected: string[] }> = [
    { text: 'मुझे मूंगफली से एलर्जी है', expected: ['peanut'] },
    { text: 'मुझे दूध और मूंगफली से एलर्जी है', expected: ['dairy', 'peanut'] },
    { text: 'बिना पनीर और काजू का खाना चाहिए', expected: ['dairy', 'tree_nut'] },
    { text: 'ग्लूटेन और सोया से एलर्जी है', expected: ['gluten', 'soy'] },
    { text: 'मुझे झींगा और अंडा नहीं खाना', expected: ['shellfish', 'egg'] },
    { text: 'peanuts and shellfish give me rashes', expected: ['peanut', 'shellfish'] },
    { text: 'avoid gluten. also dairy', expected: ['gluten', 'dairy'] },
    { text: 'no peanuts. also soy and egg', expected: ['peanut', 'soy', 'egg'] },
  ];

  for (const c of cases) {
    it(`extracts ${JSON.stringify(c.expected)} from "${c.text}"`, () => {
      const parsed = parseChatRestrictions(c.text);
      for (const a of c.expected) {
        expect(parsed.extraAllergens).toContain(a);
      }
    });
  }
});
