import { describe, expect, it } from 'vitest';
import {
  MAX_RETRIES_PER_PROVIDER,
  QUICK_MODE_RESERVE_MS,
  TOTAL_TURN_BUDGET_MS,
  buildProviderChain,
  computeProviderTimeoutMs,
} from '@/agent/providers';
import { parseQuickIntent } from '@/agent/quick-mode';
import { analyzeMissingDishQuery } from '@/lib/fuzzy-dish';

describe('2. Budget & provider order: Groq -> OpenRouter -> Gemini, <=40s with 10s reserve', () => {
  it('orders providers Groq -> OpenRouter -> Gemini (-> Cloudflare)', () => {
    const chain = buildProviderChain({
      GOOGLE_GENERATIVE_AI_API_KEY: 'g',
      GROQ_API_KEY: 'q',
      OPENROUTER_API_KEY: 'o',
      CLOUDFLARE_API_TOKEN: 'c',
      CLOUDFLARE_ACCOUNT_ID: 'acc',
    });
    expect(chain.map((p) => p.id)).toEqual(['groq', 'openrouter', 'gemini', 'cloudflare']);
  });

  it('caps total budget at 40s, reserves 10s for Quick Mode, and allows at most 1 attempt per provider', () => {
    expect(TOTAL_TURN_BUDGET_MS).toBe(40_000);
    expect(QUICK_MODE_RESERVE_MS).toBe(10_000);
    expect(MAX_RETRIES_PER_PROVIDER).toBe(0);
    expect(computeProviderTimeoutMs(0)).toBe(0);
    expect(computeProviderTimeoutMs(5_000)).toBe(5_000);
    expect(computeProviderTimeoutMs(30_000)).toBeLessThanOrEqual(15_000);
  });
});

describe('4. General misspelling-tolerant missing-dish detection (no phrase hardcoding)', () => {
  const vocab = ['paneer', 'biryani', 'masala', 'dosa', 'chicken', 'noodles', 'idli', 'puri'];

  it('corrects "panner" -> "paneer" and detects missing "pizza"', () => {
    const res = analyzeMissingDishQuery('panner pizza', vocab);
    expect(res.matchedTerms).toEqual(['paneer']);
    expect(res.missingTerms).toEqual(['pizza']);
    expect(res.note).toBe("We don't have pizza. Showing safe paneer options instead.");
  });

  it('generalizes to ANY misspelled + missing combo ("chiken burger", "sushi")', () => {
    const b = analyzeMissingDishQuery('chiken burger', vocab);
    expect(b.matchedTerms).toEqual(['chicken']);
    expect(b.missingTerms).toEqual(['burger']);
    expect(b.note).toBe("We don't have burger. Showing safe chicken options instead.");

    const s = analyzeMissingDishQuery('sushi', vocab);
    expect(s.matchedTerms).toEqual([]);
    expect(s.missingTerms).toEqual(['sushi']);
    expect(s.note).toBe("We don't have sushi.");
  });

  it('Quick Mode strips "hi" / "give" so query becomes "panner pizza"', () => {
    const q = parseQuickIntent('hi give panner pizza');
    expect(q.kind).toBe('search');
    expect(q.query).toBe('panner pizza');
  });
});
