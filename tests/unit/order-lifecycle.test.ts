import { describe, expect, it } from 'vitest';
import { scoreCandidate } from '@/lib/ranking';
import {
  FREE_DELIVERY_THRESHOLD_INR,
  STANDARD_DELIVERY_FEE_INR,
  calculateDeliveryFee,
  computeCartHash,
} from '@/services/cart.service';
import { SIMULATOR_OFFSETS_MS, deriveOrderStatus } from '@/services/order.service';

describe('calculateDeliveryFee', () => {
  it('charges flat ₹30 below ₹500 and ₹0 at or above ₹500', () => {
    expect(calculateDeliveryFee(0)).toBe(0);
    expect(calculateDeliveryFee(100)).toBe(STANDARD_DELIVERY_FEE_INR);
    expect(calculateDeliveryFee(FREE_DELIVERY_THRESHOLD_INR - 1)).toBe(STANDARD_DELIVERY_FEE_INR);
    expect(calculateDeliveryFee(FREE_DELIVERY_THRESHOLD_INR)).toBe(0);
    expect(calculateDeliveryFee(2400)).toBe(0);
  });
});

describe('computeCartHash', () => {
  it('is order-independent for items and sensitive to qty, price, dish, and restaurant', () => {
    const h1 = computeCartHash('R001', [
      { dish_id: 'D0001', quantity: 1, unit_price: 200 },
      { dish_id: 'D0002', quantity: 2, unit_price: 150 },
    ]);
    const h2 = computeCartHash('R001', [
      { dish_id: 'D0002', quantity: 2, unit_price: 150 },
      { dish_id: 'D0001', quantity: 1, unit_price: 200 },
    ]);
    const hQty = computeCartHash('R001', [
      { dish_id: 'D0001', quantity: 2, unit_price: 200 },
      { dish_id: 'D0002', quantity: 2, unit_price: 150 },
    ]);
    const hPrice = computeCartHash('R001', [
      { dish_id: 'D0001', quantity: 1, unit_price: 201 },
      { dish_id: 'D0002', quantity: 2, unit_price: 150 },
    ]);
    const hRest = computeCartHash('R002', [
      { dish_id: 'D0001', quantity: 1, unit_price: 200 },
      { dish_id: 'D0002', quantity: 2, unit_price: 150 },
    ]);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(hQty);
    expect(h1).not.toBe(hPrice);
    expect(h1).not.toBe(hRest);
  });
});

describe('deriveOrderStatus simulator', () => {
  const placedAt = new Date('2026-12-23T06:00:00.000Z');
  const order = {
    placedAt,
    acceptedAt: new Date(placedAt.getTime() + SIMULATOR_OFFSETS_MS.ACCEPTED),
    preparingAt: new Date(placedAt.getTime() + SIMULATOR_OFFSETS_MS.PREPARING),
    outForDeliveryAt: new Date(placedAt.getTime() + SIMULATOR_OFFSETS_MS.OUT_FOR_DELIVERY),
    deliveredAt: new Date(placedAt.getTime() + SIMULATOR_OFFSETS_MS.DELIVERED),
    cancelledAt: null as Date | null,
  };

  it('derives all five lifecycle states deterministically from timestamps', () => {
    expect(deriveOrderStatus(order, new Date(placedAt.getTime() + 1_000))).toBe('PLACED');
    expect(deriveOrderStatus(order, new Date(placedAt.getTime() + 15_000))).toBe('ACCEPTED');
    expect(deriveOrderStatus(order, new Date(placedAt.getTime() + 45_000))).toBe('PREPARING');
    expect(deriveOrderStatus(order, new Date(placedAt.getTime() + 90_000))).toBe('OUT_FOR_DELIVERY');
    expect(deriveOrderStatus(order, new Date(placedAt.getTime() + 150_000))).toBe('DELIVERED');
  });

  it('returns CANCELLED whenever cancelledAt is set', () => {
    expect(
      deriveOrderStatus(
        { ...order, cancelledAt: new Date(placedAt.getTime() + 10_000) },
        new Date(placedAt.getTime() + 200_000),
      ),
    ).toBe('CANCELLED');
  });
});

describe('scoreCandidate ranking helper', () => {
  it('ranks higher-rated, faster, budget-fitting, past-ordered dishes higher with reasons', () => {
    const great = scoreCandidate(
      { rating: 4.8, etaMinutes: 20, price: 240, spiceLevel: 4, pastOrderCount: 2 },
      { maxBudget: 300, preferredSpice: 4, maxEtaMinutes: 30 },
    );
    const poor = scoreCandidate(
      { rating: 3.3, etaMinutes: 45, price: 420, spiceLevel: 0, pastOrderCount: 0 },
      { maxBudget: 300, preferredSpice: 4, maxEtaMinutes: 30 },
    );
    expect(great.score).toBeGreaterThan(poor.score);
    expect(great.reasons.length).toBeGreaterThan(0);
  });
});
