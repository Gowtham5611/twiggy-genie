import { beforeEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_CLOUDFLARE_MODEL,
  DEFAULT_OPENROUTER_MODEL,
  PER_PROVIDER_TIMEOUT_MS,
  TOTAL_TURN_BUDGET_MS,
  buildProviderChain,
  computeProviderTimeoutMs,
  isProviderCoolingDown,
  recordProviderFailure,
  resetProviderCooldowns,
} from '@/agent/providers';
import { parseQuickIntent } from '@/agent/quick-mode';
import { evaluateDishSafety } from '@/services/safety';

describe('1. Reliability: 4-provider chain, budget, cooldowns', () => {
  beforeEach(() => {
    resetProviderCooldowns();
  });

  it('orders providers Groq -> OpenRouter -> Gemini -> Cloudflare and skips missing keys', () => {
    const all = buildProviderChain({
      GOOGLE_GENERATIVE_AI_API_KEY: 'test-g',
      GROQ_API_KEY: 'test-q',
      OPENROUTER_API_KEY: 'test-o',
      CLOUDFLARE_API_TOKEN: 'test-c',
      CLOUDFLARE_ACCOUNT_ID: 'acc-1',
    });
    expect(all.map((p) => p.id)).toEqual(['groq', 'openrouter', 'gemini', 'cloudflare']);
    expect(all[1]!.name).toBe(DEFAULT_OPENROUTER_MODEL);
    expect(all[3]!.name).toBe(DEFAULT_CLOUDFLARE_MODEL);

    const partial = buildProviderChain({
      OPENROUTER_API_KEY: 'test-o',
      CLOUDFLARE_API_TOKEN: 'only-token-no-account',
    });
    expect(partial.map((p) => p.id)).toEqual(['openrouter']);

    expect(buildProviderChain({})).toEqual([]);
  });

  it('keeps total turn budget under 50s and caps per-provider timeout to remaining budget', () => {
    expect(TOTAL_TURN_BUDGET_MS).toBeLessThan(50_000);
    expect(PER_PROVIDER_TIMEOUT_MS).toBeLessThan(TOTAL_TURN_BUDGET_MS);
    expect(computeProviderTimeoutMs(45_000)).toBe(PER_PROVIDER_TIMEOUT_MS);
    expect(computeProviderTimeoutMs(7_000)).toBe(7_000);
    expect(computeProviderTimeoutMs(0)).toBe(0);
  });

  it('skips a provider briefly after 401 (5m) or 429 (60s)', () => {
    const now = 1_000_000;
    recordProviderFailure('gemini', new Error('401 UNAUTHENTICATED ACCESS_TOKEN_TYPE_UNSUPPORTED'), now);
    expect(isProviderCoolingDown('gemini', now + 60_000)).toBe(true);
    expect(isProviderCoolingDown('gemini', now + 4 * 60_000)).toBe(true);
    expect(isProviderCoolingDown('gemini', now + 5 * 60_000 + 1)).toBe(false);

    recordProviderFailure('groq', new Error('429 rate limit exceeded'), now);
    expect(isProviderCoolingDown('groq', now + 30_000)).toBe(true);
    expect(isProviderCoolingDown('groq', now + 60_000 + 1)).toBe(false);

    // Random non-auth, non-429 error does NOT trip cooldown
    recordProviderFailure('openrouter', new Error('socket hang up'), now);
    expect(isProviderCoolingDown('openrouter', now + 1000)).toBe(false);
  });
});

describe('1b. Quick Mode (no AI) & 2. Safety/Agent deterministic intent checks', () => {
  it('parses "make it two", swap, mutton biryani, "forget the time", and spicy search', () => {
    expect(parseQuickIntent('make it two').kind).toBe('make_it_two');
    expect(parseQuickIntent('swap the paneer for something less spicy').kind).toBe('swap_less_spicy');
    expect(parseQuickIntent('forget the time').kind).toBe('update_limits');
    expect(parseQuickIntent('ok order it').kind).toBe('order_last');

    const spicy = parseQuickIntent('Something spicy under 300 in 30 minutes, no peanuts');
    expect(spicy.kind).toBe('search');
    expect(spicy.restrictions.minSpice).toBe(3);
    expect(spicy.restrictions.maxBudget).toBe(300);
    expect(spicy.restrictions.maxEtaMinutes).toBe(30);
    expect(spicy.restrictions.extraAllergens).toContain('peanut');

    const mutton = parseQuickIntent('mutton biryani');
    expect(mutton.kind).toBe('search');
    expect(mutton.query).toBe('mutton biryani');

    // Safety guard blocks mutton biryani for a veg user
    const check = evaluateDishSafety(
      {
        id: 'D_MUTTON',
        name: 'Mutton Biryani',
        vegType: 'nonveg',
        jainFriendly: false,
        allergens: [],
        restaurantIsOpen: true,
      },
      { diet: 'veg', allergens: [] },
    );
    expect(check.safe).toBe(false);
    expect(check.code).toBe('DIET_VIOLATION');
  });
});
