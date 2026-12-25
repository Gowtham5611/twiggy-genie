# Twiggy Genie — Final Release Pass (2026-12-25)

## Completed & Verified
- **4-provider chain (`src/agent/providers.ts`):** `Gemini → Groq → OpenRouter free (openrouter/free) → Cloudflare Workers AI (@cf/zai-org/glm-4.7-flash)`, skipping providers without keys, `45s` total turn budget (`< 50s`), `16s` per-provider timeout cap, `5 min` auth cooldown (`401`/`403`) & `60s` rate-limit cooldown (`429`), zero fallback/retry after `cartMutated` or streamed text.
- **Quick Mode (no AI) (`src/agent/quick-mode.ts`):** Code-only parser executing through the exact same `/mcp` client (`search_restaurants`, `add_to_cart`, `preview_order`), supporting spicy search, `"make it two"`, swap less spicy, `"mutton biryani"` refusal for veg users, `"forget the time"`, and `"ok order it"`.
- **UI polish:** Light / Dark / System theme toggle (`ThemeToggle.tsx`, anti-flash `<script>` in `layout.tsx`), Home search bar + 8 cuisine chips (`HomeSearchBar.tsx`) routing to `/explore?query=...&cuisine=...`, Quick Mode toggle in `/genie`, Safety Passport on `/restaurants/[id]`, ambient 3D SVG food background (animated on `md+`, static on mobile for faster paint), tossing-wok loader.
- **Tests:** `tsc --noEmit` **0 errors**, `tests/unit` **`98/98`** (`15` files), `tests/integration` **`14/14`** (`9` files, live Neon DB), `scripts/test-mcp-15-hidden.ts` **`15/15`**, `scripts/verify-final-ui.ts` **all pass (`380px` zero h-scroll light & dark)**, `scripts/test-providers-alone.ts` (`all_disabled` `1.9s`, `gemini_alone` `401→Quick Mode 2.2s`, `groq_alone` `3.0s`), `npm run build` **pass**.
- **Security & CI:** `0` API secret hits across `47` commits; GitHub Actions CI green on `a18b49e`, `35a61d4`, `4abc353`.

## Honest External Blockers (Not Faked)
- **Gemini `AQ.` key (`53` chars):** still returns `HTTP 401 UNAUTHENTICATED / ACCESS_TOKEN_TYPE_UNSUPPORTED`. Fix restriction to **Generative Language API** or issue a fresh AI Studio key.
- **OpenRouter & Cloudflare Workers AI:** wired and verified in unit tests; live keys not set (`NO_KEY`).
- **40-intent fresh LLM eval rerun:** not run today because Gemini returns `401` and Groq has `45 / 100` RPD remaining (~112 LLM calls needed for 40 multi-step intents). Earlier unedited reports (`v1 37/40`, `v2 37/40`, `v3 strict 35/40`, `targeted-groq`) are preserved.
