import { describe, expect, it } from 'vitest';
import { _resetRateLimitsForTests, checkRateLimit } from '@/lib/rate-limit';
import { calculateDeliveryFee, maxSubtotalForBudget } from '@/services/cart.service';

describe('maxSubtotalForBudget', () => {
  it('handles delivery-fee boundary cleanly at 300, 500, 510, and 530', () => {
    // Budget 300 -> max contiguous subtotal 270 (270 + 30 = 300; 271 + 30 = 301 > 300)
    expect(maxSubtotalForBudget(300)).toBe(270);
    expect(270 + calculateDeliveryFee(270)).toBe(300);
    expect(271 + calculateDeliveryFee(271)).toBeGreaterThan(300);

    // Budget 500 -> max contiguous subtotal 470 (480 + 30 = 510 > 500!)
    expect(maxSubtotalForBudget(500)).toBe(470);
    expect(470 + calculateDeliveryFee(470)).toBe(500);
    expect(480 + calculateDeliveryFee(480)).toBeGreaterThan(500);

    // Budget 510 -> max contiguous subtotal 480 (480 + 30 = 510; 481 + 30 = 511 > 510!)
    expect(maxSubtotalForBudget(510)).toBe(480);
    expect(480 + calculateDeliveryFee(480)).toBe(510);
    expect(481 + calculateDeliveryFee(481)).toBeGreaterThan(510);

    // Budget 529 -> max contiguous subtotal 499 (499 + 30 = 529)
    expect(maxSubtotalForBudget(529)).toBe(499);
    expect(499 + calculateDeliveryFee(499)).toBe(529);

    // Budget 530 -> every subtotal <= 530 fits (499 + 30 = 529 <= 530, 500 + 0 = 500 <= 530)
    expect(maxSubtotalForBudget(530)).toBe(530);
    expect(499 + calculateDeliveryFee(499)).toBeLessThanOrEqual(530);
    expect(500 + calculateDeliveryFee(500)).toBeLessThanOrEqual(530);
    expect(530 + calculateDeliveryFee(530)).toBe(530);

    // Low/zero budgets
    expect(maxSubtotalForBudget(150)).toBe(120);
    expect(maxSubtotalForBudget(25)).toBe(0);
    expect(maxSubtotalForBudget(0)).toBe(0);
  });

  it('guarantees no subtotal <= maxSubtotalForBudget(B) ever exceeds B for all B in 100..600', () => {
    for (let b = 100; b <= 600; b += 1) {
      const cap = maxSubtotalForBudget(b);
      for (let s = 1; s <= cap; s += 1) {
        expect(s + calculateDeliveryFee(s)).toBeLessThanOrEqual(b);
      }
    }
  });
});

describe('checkRateLimit', () => {
  it('allows requests within the window, blocks excess, and resets after window expires', () => {
    _resetRateLimitsForTests();
    const t0 = 1_000_000;
    expect(checkRateLimit('chat:u1', 2, 60_000, t0).allowed).toBe(true);
    expect(checkRateLimit('chat:u1', 2, 60_000, t0 + 1000).allowed).toBe(true);
    const blocked = checkRateLimit('chat:u1', 2, 60_000, t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    // Different user is independent
    expect(checkRateLimit('chat:u2', 2, 60_000, t0 + 2000).allowed).toBe(true);

    // Window expiry resets cleanly
    expect(checkRateLimit('chat:u1', 2, 60_000, t0 + 61_000).allowed).toBe(true);
  });
});
