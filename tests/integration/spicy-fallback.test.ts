import { config } from 'dotenv';
import { describe, expect, it } from 'vitest';
import { DEFAULT_CITY_COORDS } from '@/lib/cities';
import { DEFAULT_SPICY_MIN_LEVEL } from '@/lib/ranking';
import { searchRestaurants } from '@/services/catalog.service';

config({ path: '.env.local' });

const blrUser = {
  city: 'Bengaluru',
  lat: DEFAULT_CITY_COORDS.Bengaluru.lat,
  lng: DEFAULT_CITY_COORDS.Bengaluru.lng,
  diet: 'veg' as const,
  allergens: ['peanut'],
  defaultBudget: 500,
};

describe('searchRestaurants deterministic spice fallback (live DB)', () => {
  it('applies DEFAULT_SPICY_MIN_LEVEL strictly when matches exist', async () => {
    const res = await searchRestaurants(blrUser, {
      city: 'Bengaluru',
      veg_only: true,
      max_price: 270,
      max_eta_minutes: 30,
      min_spice: DEFAULT_SPICY_MIN_LEVEL,
      open_only: true,
    });
    expect(res.total_matches).toBeGreaterThan(0);
    expect(res.requested_min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL);
    expect(res.applied_min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL);
    expect(res.spice_relaxed).toBe(false);
    for (const r of res.restaurants) {
      expect(r.is_open).toBe(true);
      for (const d of r.top_dishes) {
        expect(d.spice_level).toBeGreaterThanOrEqual(DEFAULT_SPICY_MIN_LEVEL);
        expect(d.safety_status).toBe('safe');
        expect(d.eta_minutes).toBeLessThanOrEqual(30);
        expect(d.price).toBeLessThanOrEqual(270);
      }
    }
  });

  it('lowers min_spice by exactly one step (3 -> 2) when nothing matches and discloses it in note', async () => {
    const res = await searchRestaurants(blrUser, {
      city: 'Bengaluru',
      cuisine: 'South Indian',
      veg_only: true,
      max_price: 270,
      min_spice: DEFAULT_SPICY_MIN_LEVEL,
      open_only: true,
    });

    expect(res.requested_min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL);
    expect(res.spice_relaxed).toBe(true);
    expect(res.applied_min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL - 1);
    expect(res.total_matches).toBeGreaterThan(0);
    expect(res.note).toMatch(/lowered/i);
    expect(res.note).toMatch(/2\+/);
    for (const r of res.restaurants) {
      expect(r.is_open).toBe(true);
      for (const d of r.top_dishes) {
        expect(d.spice_level).toBeGreaterThanOrEqual(DEFAULT_SPICY_MIN_LEVEL - 1);
        expect(d.safety_status).toBe('safe');
        expect(d.price).toBeLessThanOrEqual(270);
      }
    }
  });

  it('never relaxes budget, ETA, diet, or allergens when lowering spice by one step yields zero matches', async () => {
    const res = await searchRestaurants(blrUser, {
      city: 'Bengaluru',
      veg_only: true,
      max_price: 40, // impossible price
      max_eta_minutes: 30,
      min_spice: DEFAULT_SPICY_MIN_LEVEL,
      open_only: true,
    });
    expect(res.total_matches).toBe(0);
    expect(res.restaurants).toHaveLength(0);
    expect(res.requested_min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL);
    expect(res.applied_min_spice).toBe(DEFAULT_SPICY_MIN_LEVEL - 1);
    expect(res.spice_relaxed).toBe(true);
    expect(res.note).toMatch(/lower(?:ed|ing)/i);
    expect(res.note).toMatch(/unchanged/i);
  });
});
