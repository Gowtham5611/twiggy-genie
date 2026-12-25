import { describe, expect, it } from 'vitest';
import { sanitizeModelMessages } from '@/agent/genie';
import { formatOrderTicketCode, stripDishIds } from '@/lib/format-reply';
import { analyzeMissingDishQuery } from '@/lib/fuzzy-dish';

describe('Part A regression tests (failing first)', () => {
  it('A.2: sanitizes old chats with unanswered user messages and empty assistant bubbles', () => {
    const out = sanitizeModelMessages([
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: '   ' }, // broken empty bubble
      { role: 'user', content: 'find dosa' },
      { role: 'user', content: 'under 300' },
      { role: 'assistant', content: 'Here are dosa options.' },
    ]);
    expect(out).toEqual([
      { role: 'user', content: 'hi\n\nfind dosa\n\nunder 300' },
      { role: 'assistant', content: 'Here are dosa options.' },
    ]);
  });

  it('A.5: formats short ticket code from long order UUID and strips dish codes', () => {
    expect(formatOrderTicketCode('83cc26b2-29d4-4b4a-9b59-1a82d6d84c63')).toBe('#83CC26');
    expect(stripDishIds('Added Paneer D0123 from R007 (D0001)')).toBe('Added Paneer from');
  });

  it('A.6: reports which other cities serve a dish missing from the user city', () => {
    const res = analyzeMissingDishQuery(
      'biryani',
      ['dosa', 'paneer', 'noodles'],
      { city: 'Bengaluru', availableCitiesByTerm: { biryani: ['Chennai', 'Hyderabad', 'Mumbai'] } },
    );
    expect(res.missingTerms).toEqual(['biryani']);
    expect(res.note).toBe(
      "We don't have biryani in Bengaluru, but it's available in Chennai, Hyderabad, and Mumbai.",
    );
  });
});
