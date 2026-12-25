import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createGroq } from '@ai-sdk/groq';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
export const DEFAULT_GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
// Verified live against https://openrouter.ai/api/v1/models (zero-cost auto-router with tools).
export const DEFAULT_OPENROUTER_MODEL = process.env.OPENROUTER_MODEL || 'openrouter/free';
// Verified in Cloudflare Workers AI docs (OpenAI-compatible tool-calling model).
export const DEFAULT_CLOUDFLARE_MODEL =
  process.env.CLOUDFLARE_MODEL || '@cf/zai-org/glm-4.7-flash';

export const TOTAL_TURN_BUDGET_MS = 40_000; // Hard 40s total budget (incl. pre-checks & Quick Mode)
export const QUICK_MODE_RESERVE_MS = 10_000; // Always reserve 10s for Quick Mode fallback
export const PER_PROVIDER_TIMEOUT_MS = 12_000; // Short per-provider cap
export const MAX_RETRIES_PER_PROVIDER = 0; // At most ONE attempt per provider
export const AUTH_COOLDOWN_MS = 5 * 60_000; // Skip 5 min after 401/403
export const RATE_LIMIT_COOLDOWN_MS = 60_000; // Skip 60s after 429

export type ProviderId = 'gemini' | 'groq' | 'openrouter' | 'cloudflare';

export interface ProviderEntry {
  id: ProviderId;
  name: string;
  model: () => any;
}

const providerCooldowns = new Map<ProviderId, { until: number; reason: string }>();

export function resetProviderCooldowns(): void {
  providerCooldowns.clear();
}

export function getProviderCooldownState(now = Date.now()): Record<string, { remaining_ms: number; reason: string }> {
  const out: Record<string, { remaining_ms: number; reason: string }> = {};
  for (const [id, entry] of providerCooldowns) {
    if (entry.until > now) {
      out[id] = { remaining_ms: entry.until - now, reason: entry.reason };
    } else {
      providerCooldowns.delete(id);
    }
  }
  return out;
}

export function isProviderCoolingDown(id: ProviderId, now = Date.now()): boolean {
  const entry = providerCooldowns.get(id);
  if (!entry) return false;
  if (entry.until <= now) {
    providerCooldowns.delete(id);
    return false;
  }
  return true;
}

export function recordProviderFailure(id: ProviderId, err: unknown, now = Date.now()): void {
  const msg = err instanceof Error ? err.message : String(err);
  if (/\b(401|403)\b|api_key_invalid|access_token_type_unsupported|unauthenticated|unauthorized|invalid api key/i.test(msg)) {
    providerCooldowns.set(id, { until: now + AUTH_COOLDOWN_MS, reason: 'auth_failed' });
    return;
  }
  if (/\b429\b|rate[\s_-]*limit|resource_exhausted|quota|too many requests/i.test(msg)) {
    providerCooldowns.set(id, { until: now + RATE_LIMIT_COOLDOWN_MS, reason: 'rate_limited' });
  }
}

export function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  if (/\b(401|403)\b|api_key_invalid|access_token_type_unsupported|unauthenticated/i.test(msg)) {
    return false;
  }
  return /429|503|502|504|rate limit|quota|resource_exhausted|unavailable|high demand|fetch failed|econnreset|timeout|aborted/i.test(
    msg,
  );
}

export function computeProviderTimeoutMs(remainingBudgetMs: number): number {
  if (remainingBudgetMs <= 0) return 0;
  return Math.min(PER_PROVIDER_TIMEOUT_MS, Math.floor(remainingBudgetMs));
}

export function buildProviderChain(
  env: Record<string, string | undefined> = process.env,
): ProviderEntry[] {
  const chain: ProviderEntry[] = [];

  // Exact order: Groq -> OpenRouter -> Gemini (-> Cloudflare if configured)
  if (env.GROQ_API_KEY) {
    const apiKey = env.GROQ_API_KEY;
    const modelName = env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
    chain.push({
      id: 'groq',
      name: modelName,
      model: () => createGroq({ apiKey })(modelName),
    });
  }

  if (env.OPENROUTER_API_KEY) {
    const apiKey = env.OPENROUTER_API_KEY;
    const modelName = env.OPENROUTER_MODEL || DEFAULT_OPENROUTER_MODEL;
    chain.push({
      id: 'openrouter',
      name: modelName,
      model: () =>
        createOpenAICompatible({
          name: 'openrouter',
          baseURL: 'https://openrouter.ai/api/v1',
          apiKey,
          headers: {
            'HTTP-Referer': env.NEXT_PUBLIC_APP_URL || 'https://twiggy-genie-theta-swart.vercel.app',
            'X-Title': 'Twiggy Genie',
          },
        }).chatModel(modelName),
    });
  }

  if (env.GOOGLE_GENERATIVE_AI_API_KEY) {
    const apiKey = env.GOOGLE_GENERATIVE_AI_API_KEY;
    const modelName = env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
    chain.push({
      id: 'gemini',
      name: modelName,
      model: () => createGoogleGenerativeAI({ apiKey })(modelName),
    });
  }

  if (env.CLOUDFLARE_API_TOKEN && env.CLOUDFLARE_ACCOUNT_ID) {
    const apiKey = env.CLOUDFLARE_API_TOKEN;
    const accountId = env.CLOUDFLARE_ACCOUNT_ID;
    const modelName = env.CLOUDFLARE_MODEL || DEFAULT_CLOUDFLARE_MODEL;
    chain.push({
      id: 'cloudflare',
      name: modelName,
      model: () =>
        createOpenAICompatible({
          name: 'cloudflare-workers-ai',
          baseURL: `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/v1`,
          apiKey,
        }).chatModel(modelName),
    });
  }

  return chain;
}
