import { describe, expect, it } from 'vitest';
import { formatProviderError } from '@/agent/genie';

describe('formatProviderError (both Gemini & Groq exhausted/rate-limited)', () => {
  it('returns clear RATE_LIMITED guidance on 429 / quota errors', () => {
    const out = formatProviderError(new Error('HTTP 429 RESOURCE_EXHAUSTED: rate limit exceeded'));
    expect(out.code).toBe('RATE_LIMITED');
    expect(out.message).toMatch(/rate-limited/i);
    expect(out.message).toMatch(/browsing, cart, and manual checkout still work/i);
  });

  it('returns clear MODEL_UNAVAILABLE guidance on 503 / timeout errors', () => {
    const out503 = formatProviderError(new Error('503 Service Unavailable'));
    expect(out503.code).toBe('MODEL_UNAVAILABLE');
    expect(out503.message).toMatch(/browsing, cart, and checkout still work/i);

    const outTimeout = formatProviderError(new Error('The operation was aborted due to timeout'));
    expect(outTimeout.code).toBe('MODEL_UNAVAILABLE');
  });

  it('returns AGENT_ERROR on unexpected failures without leaking stack/secrets', () => {
    const out = formatProviderError(new Error('boom internal detail'));
    expect(out.code).toBe('AGENT_ERROR');
    expect(out.message).not.toMatch(/boom/);
  });
});
