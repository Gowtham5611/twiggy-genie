import { describe, expect, it } from 'vitest';
import { stripDishIds } from '@/lib/format-reply';

describe('Phase A: order ID masking in old saved messages', () => {
  it('replaces full UUID order IDs with short #XXXXXX ticket codes', () => {
    const oldSaved =
      'Order stamped and placed! Order **23d02977-5d7a-40c8-be0a-b264b89804a5** from Spice House for ₹316.';
    const clean = stripDishIds(oldSaved);
    expect(clean).not.toContain('23d02977-5d7a-40c8-be0a-b264b89804a5');
    expect(clean).toContain('#23D029');
  });
});
