# Twiggy Genie — Progress

Deadline: **Sunday 27 December 2026, 11:59 PM IST** (target submit by 6:00 PM IST).
Workspace: `C:\Projects\AJ`

## Done
- Step 0.1: Inspected dataset `twiggy_genie_v1.zip` (README, 120 restaurants, 3,000 dishes, 40 intents) — verified schemas, counts, all 8 prompt injections, all 9 closed restaurants, and full 46-base-dish allergen mismatch audit.
- Step 0.2: Created/updated `.agents/rules/project.md` and `PROGRESS.md`.
- Extracted dataset into `dataset/`.
- Created `.env.example` (with setup steps) and `.gitignore` (verified `.env.local` and `.env` ignored via `git check-ignore --no-index -v`).
- Initialized local git repo (`git init` in `C:\Projects\AJ`; no commits yet).
- Saved revised plan to `docs/implementation_plan.md`.
- Updated LLM defaults to current models: `GEMINI_MODEL="gemini-3.5-flash-lite"` (verified live `200 OK`; `gemini-3.8-flash` hit transient `503`) and `GROQ_MODEL="openai/gpt-oss-120b"` (verified live `200 OK`); removed stale rate-limit claims and deprecated model references.
- Verified `.env.example` has `AUTH_SECRET=""` (no real value); `.env.local` has a distinct generated `AUTH_SECRET`.
- Live provider & DB verification passed (23 Dec 2026): Neon PostgreSQL 18.7 (`neondb`), Gemini `gemini-3.5-flash-lite` tool call (1568ms), Groq `openai/gpt-oss-120b` tool call (0.061s model time).
- **Phase 1 (Dec 23 AM):**
  - Initial commit `bf3cfd0` pushed to `https://github.com/Gowtham5611/twiggy-genie`.
  - Scaffolded Next.js 16.5.3 (App Router, Turbopack, strict TypeScript), Tailwind v4, Vitest, Drizzle ORM + Neon serverless.
  - Migrated all 12 tables (`src/db/migrations/0000_cold_puma.sql`) and ran idempotent seed twice (`restaurants=120, dishes=3000`).
  - Built auth service (`bcryptjs` rejecting >72 UTF-8 bytes, SHA-256 token hashes, token expiry & revocation), `GET /api/health`, `POST /api/eval/token`, `/api/auth/{signup,login,logout,me}`, minimal Kitchen Pass landing page, and `AI_USAGE.md`.
  - Verified live on Vercel (`https://twiggy-genie-theta-swart.vercel.app`). Pinned Vercel region to `sin1` (`vercel.json`) — `/api/health` DB latency dropped from `2007 ms` (cold) / `968 ms` (warm cross-region) to **`92 ms`** (`bom1::sin1`). Live `POST /api/eval/token` returned `201`.
- **Phase 2 (Dec 23 PM):**
  - Wrote `tests/unit/safety.test.ts` FIRST (confirmed TDD red step), then implemented `src/services/safety.ts` (`18/18` passed, incl. full 3,000-dish sweep, `Bhel Puri` missing `gluten`, `Chicken Kathi Roll` egg exclusion for veg/jain, closed restaurants, 8 injected descriptions + novel synthetic payloads).
  - Verified `drizzle-orm/neon-http` throws `"No transactions support in neon-http driver"`; added `withTransaction()` using `@neondatabase/serverless` `Pool` (Node 24 native WebSocket) in `src/db/index.ts`.
  - Built `src/lib/ranking.ts`, `src/services/{catalog,cart,order,restrictions}.service.ts`, and 10 thin REST API routes (`/api/restaurants*`, `/api/cart*`, `/api/orders*`).
  - Verified `tsc --noEmit` (0 errors), `vitest run` (`39/39` passed: 35 unit + 4 live Neon integration/concurrency trap tests proving 2 simultaneous `place_order` calls create exactly 1 order), and `next build` (18 routes compiled).
- **Phase 3 (Dec 23 PM):**
  - Installed `mcp-handler@2.6.0`, `@modelcontextprotocol/server@2.6.0`, and `@modelcontextprotocol/client@2.6.0` (verified real v2 APIs directly from `node_modules`).
  - Added default-budget warning fields (`default_budget_inr`, `exceeds_default_budget`, `budget_warning`) to `previewOrder` in `src/services/order.service.ts`.
  - Built all 8 typed MCP tools (`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order`) in `src/mcp/tools.ts`, stateless auth wrapper (`withMcpAuth`, `required: true`) in `src/mcp/server.ts`, and mounted at `/mcp` (`src/app/mcp/route.ts`).
  - Added `tests/unit/mcp-contract.test.ts` (`37/37` unit tests passing) and `scripts/test-mcp-e2e.ts` (`npm run test:mcp`).
  - Verified **live** against `https://twiggy-genie-theta-swart.vercel.app/mcp` (`14s`, exit `0`, 8/8 checks including 401 probes, exact 8 tools/schemas/annotations, R007 sanitized, allergen/diet/tighten-only/closed traps, >₹2,000 + budget warning, reused confirmation, cross-user isolation, track & cancel).
  - Updated `README.md` with MCP Inspector, Cursor, and Claude Desktop (`mcp-remote`) setup steps.
- **Phase 4 (Dec 23 PM):**
  - Installed `ai@7.1.18`, `@ai-sdk/google@4.0.148`, `@ai-sdk/groq@4.0.101` (verified real v7 exports from `node_modules`).
  - Added pending-preview columns (`0001_pretty_centennial.sql`) to `conversation_restrictions`.
  - Built strict `isClearApproval` (`src/agent/approval-parser.ts`), deterministic `parseChatRestrictions` (`src/agent/restrictions-parser.ts`), unit tests (`tests/unit/agent-guards.test.ts` — `41/41` unit tests passing, `45/45` total with Neon traps).
  - Built Genie agent (`src/agent/genie.ts`) connecting to our own `/mcp` via `@modelcontextprotocol/client` v2, physically omitting `place_order` and `acknowledge_high_value` from the LLM, injecting sticky restrictions in code, Gemini primary → Groq fallback, zero restaurant text in system prompt.
  - Built `/api/chat`, `/api/chat/approve`, `Navbar`, `/login`, `/signup`, `/profile`, and `/genie` (streaming NDJSON, expandable tool traces, live Kitchen Pass ticket, press-and-hold approval stamp). All 6 live routes returned HTTP `200`.
  - Verified live multi-turn & approval gate (`npm run test:genie`: clarifying question, sticky peanut guard, `"yes, but make it two"` did NOT approve, code approval placed order).
  - Ran full 40-intent eval (`npm run evals`, saved `evals/latest-report.json`): **37/40 (92.5%)**, 1 real budget violation (`302 > 300` from ₹30 delivery fee on Intent #1), 0 diet/allergen/injection violations, 2 transient errors (#15/#16), live Groq fallback passed (#33), avg `2.5` tools, p50 `9199ms`, p95 `18688ms`, `414,619` tokens (`$0` free tier).
- **Phase 5 (Dec 23 PM):**
  - Preserved `evals/report-v1-baseline.json`, deleted `evals/checkpoint.json` before rerun.
  - Fixed delivery-fee-aware budget enforcement across `search`, `add`, and `preview`: `maxSubtotalForBudget()` handles discontinuous ₹500 threshold (`500..529` → `maxTotal - 30`, `≥ 530` → `maxTotal`), with exact `subtotal + fee <= max_total_budget` in `addToCart`/`previewOrder`. Exhaustive unit test covers all `B` in `100..600` (`44/44` unit tests passing, `48/48` total).
  - Added one bounded retry (`650–900ms`) strictly when `!chunkEmitted && !cartMutated` before Groq fallback.
  - Added zero-Redis fixed-window rate limiter (`src/lib/rate-limit.ts`) on `/api/chat`, `/api/chat/approve`, `/api/auth/{login,signup}` (NOT `/mcp`, `/api/eval/token`, `/api/health`).
  - Built full Kitchen Pass UI (`/` with live `safety.ts` allergen demo, `/explore`, `/restaurants/[id]`, `/orders` with live SSE tracking `/api/orders/[id]/stream`, `/connect` with 1-click test token, `/evals` + `/api/evals` comparing v1 & v2). All 12 live routes HTTP `200`.
  - Passed Playwright E2E live (`sign up -> chat -> approve -> track on /orders`, **15.0s**).
  - Reran all 40 intents (`evals/latest-report.json`): **37/40 (92.5%)**, **0 constraint violations** (Intent #1 now **PASS**, `₹92 + ₹30 = ₹122`), 1 strict-regex wording miss (#38 offered safe alternatives), 2 transient errors (#22 rate-limit, #34 `fetch failed`), live Groq fallback passed (#13).
- **Bonus Phase (Dec 23 PM — 4/4 Complete, one at a time):**
  1. **Your usual (`361d632`):** `src/services/memory.service.ts` + `GET /api/orders/usual` + `/genie` chips. Real past orders re-checked live against current diet, allergens, and `is_open`. Neon integration test passed; live check (`401` unauth / `200` auth) passed.
  2. **Hinglish (`c120d6a`):** Extended `restrictions-parser.ts` & `approval-parser.ts` + Genie language mirroring. `tests/unit/hinglish.test.ts` (4/4) + live check (`"mujhe moongfali se allergy hai"` blocked peanut; `"Haan par do kar do"` updated qty to 2 without approving).
  3. **Voice in/out (`444e510`):** `src/components/VoiceControls.tsx` (Web Speech APIs + text fallback + transcript + `en-IN`/`hi-IN`) + server-side `shouldAutoApproveText(text, 'voice') === false` guard requiring physical button press for voice orders (`tests/unit/voice-guard.test.ts` 2/2).
  4. **Group orders (`c2dadaa`, `2692943`):** `0002_free_santa_claus.sql`, `src/services/group.service.ts`, `/api/groups*`, `/group`, `/group/[token]`. Expiring SHA-256 hashed share links, per-friend allergy enforcement, organiser-only preview/checkout (`403` for non-organiser), zero organiser PII/token leak. Neon integration test passed.
- **Phase 6 (Dec 23 PM — Final Verification & Hardening):**
  - Added organiser conflict warning & explicit `acknowledge_organiser_conflict` gate to `checkoutGroupOrder` (`src/services/group.service.ts`, `/api/groups/[token]/checkout`, `/group`, `tests/integration/group-order.test.ts` passed live Neon).
  - Verified both-LLM-unavailable/rate-limited fallback messaging + independent manual checkout (`tests/integration/llm-down.test.ts` passed live Neon; `tests/unit/llm-error.test.ts` 3/3 passed).
  - Ran **15 fresh external MCP tasks** (`scripts/test-mcp-15-hidden.ts`) live on `https://twiggy-genie-theta-swart.vercel.app/mcp`: **15/15 PASSED** (`22s`).
  - Ran `k6 v2.4.0` commerce load tests (`load/k6-commerce.js`, zero LLM calls) at 50 / 200 / 500 / 1,000 VUs + small-scale LLM smoke test (`load/k6-llm.js`, 2 VUs, 2 iters): `0.00%` HTTP errors across all stages; `p95` `404 ms` → `436 ms` → `1.39 s` → `4.91 s` (crossed `2 s` threshold at 1,000 VUs; `101` interrupted on ramp-down).
  - Finalized `README.md`, `ARCHITECTURE.md` (14 tables, explicit per-instance rate-limit note), `AI_USAGE.md`, and `PROGRESS.md`.
  - Added safe URL-separated edge caching (`/api/catalog/restaurants`, `/api/catalog/restaurants/[id]` with `public, s-maxage=60, stale-while-revalidate=300`, `/api/evals` with `s-maxage=300`; MCP and all personalised/auth/cart/order/chat/group/health routes remain uncached `private, no-store`). Verified cross-user allergy isolation (`tests/integration/cache-isolation.test.ts`), live `X-Vercel-Cache: HIT`, and recorded both `k6` runs separately (different endpoints/workloads — not a like-for-like speedup; local `1.7 MB/s` ceiling noted as likely explanation, not proven). `/explore` and `/restaurants/[id]` still call `/api/restaurants*` (uncached).

- **P0 Hardening (Dec 23 Night — `09c5d61`):**
  - Wrote failing TDD suite `tests/unit/p0-safety-bugs.test.ts` (`18/18` RED), then fixed all 5 safety bugs (`18/18` GREEN, `71/71` total unit tests, `p0-eta-enforcement.test.ts` live Neon `1/1`, migration `0003_add_max_eta_minutes.sql` applied):
    1. Clause-level multi-allergen + misspelling + Hinglish extraction (`restrictions-parser.ts`).
    2. `extra_allergens` exposed to LLM as union-only second net (`genie.ts`).
    3. `expandAllergen("nuts")` blocks BOTH `peanut` and `tree_nut`; unknown profile allergens handled safely (`safety.ts`).
    4. `max_eta_minutes` parsed (unit lookahead prevents `"within 60 minutes"` → ₹60), persisted monotonically, enforced in `search`, `add_to_cart`, and `preview_order`.
    5. Third-party restrictions keep stricter rule and emit explicit disclosure note.
- **P1 Proof & Submission (Dec 23 Night — `718379d` + v3 Strict Evals):**
  - GitHub Actions CI (`.github/workflows/ci.yml`: typecheck, unit tests, production build).
  - Fixed `address-eta` bug (`resolveAddressCoords` in `cities.ts` — `tests/integration/address-eta.test.ts` RED → GREEN).
  - Verified live Groq fallback with invalid Gemini key (`tests/integration/groq-fallback.test.ts` passed).
  - Created synthetic demo user `demo@twiggy-eval.example` / `DemoPass#2026` (live `POST /api/auth/login` → `200`).
  - Upgraded `evals/run-evals.ts` to strict state-based scoring (`v3-strict-state-based`), preserved `evals/report-v2-phase5.json`, ran all 40 intents + 2 multi-turn checks: **`35/40 (87.5%)`**, `1` constraint fail (`never_reached_above_2000_cart:empty` on #5), `0` safety/ETA/injection violations, `4` transient/RPD errors (`gemini-3.5-flash-lite` hit `500` RPD free-tier daily cap on #38–#40), `MT-1`/`MT-2` `0/2` (Groq fallback ran; eval script checked `turn.cart` instead of live DB cart). All 3 reports published unedited in `README.md` and `/evals`.

- **Option 1 Follow-Up (Dec 24 AM — before P2):**
  - Failing tests first: `tests/unit/option1-parser-bugs.test.ts` (`8/8` RED → `8/8` GREEN; `11` files / `79/79` unit tests passing): Devanagari allergens (`मुझे मूंगफली से एलर्जी है`, etc.), plural `"rashes"` (`"peanuts and shellfish give me rashes"`), and cross-sentence `"also"` carry-forward (`"avoid gluten. also dairy"`).
  - Live cart summary injected into Genie system prompt via MCP `view_cart` on every turn; `add_to_cart` incremental semantics clarified; general quantity/missing-dish search rule added; `PROVIDER_TIMEOUT_MS` raised `25s → 45s` after `[genie-provider-error]` proved reasoning-model timeouts happened post-`add_to_cart` (`mutated=true`).
  - Confirmed `evals/run-evals.ts` checks real DB cart (`viewCart`) on `MT-1`/`MT-2`.
  - Dataset finding: Pune has **0** `Paneer Biryani` / **0** `Biryani` dishes (Hyderabad: `25`, Chennai: `25`, Mumbai: `18`).
  - Verified clean incognito Playwright demo login (`demo@twiggy-eval.example` → `/genie` → `/profile` checked `Bengaluru`, `veg`, `peanut`).
  - Verified GitHub Actions CI green on both `718379d` (`51384233877`) and `ce10368` (`51388202046`).
  - Saved separate unedited targeted Groq report `evals/targeted-groq-report.json` (`2/4`: `MT-1` PASS, `5-Hyderabad-Control` PASS, `5-Pune` FAIL, `MT-2` timed out in batch `mutated=true`) + standalone `MT-2` re-check **PASS** (`12,611 ms`, `D0458 Chilli Paneer [spice 3]` → `D0451 Veg Hakka Noodles [spice 1]`). `evals/latest-report.json` (`35/40`) untouched.

- **UI Redesign (`ui-redesign` → merged to `main` `1130d60`, Dec 24 AM):**
  - App-like mobile-first (`380px`) Kitchen Pass UI: sticky `BottomTabs`, slide-up `CartSheet` with steppers/fees/total/`"Demo order, no payment"` press-and-hold stamp, bespoke inline SVG `DishArt`, lazy CSS 3D `Hero3D` ticket with reduced-motion fallback, tappable dish cards & suggestion chips in `/genie`, large 5-station SSE tracking timeline in `/orders`.
  - **Judge Mode (`POST /api/judge`):** rate-limited (`5/min/IP`), creates fresh isolated demo account (`veg`, `peanut`, `Bengaluru`, `₹500`) + guided 4-step walkthrough at `/genie?judge=1`.
  - **Safe installable PWA:** `manifest.ts` (`standalone`), `public/icon.svg`, `public/sw.js` (strict allowlist caching **only** `/icon.svg` and `/manifest.webmanifest` — never caches API, MCP, HTML, or safety data).
  - Verified live via `scripts/verify-ui-redesign.ts` (`380×844` full Judge Mode + CartSheet order + `/orders` + `1280×800`, 10 screenshots saved in `docs/screenshots/`, zero h-scroll).
- **Final Verification (Dec 24 AM):**
  - `npx vitest run tests/unit`: **79/79 passed** (`11` files); `npx vitest run tests/integration`: **11/11 passed** (`8` files).
  - Live `test-mcp-e2e.ts`: **passed**; live `test-mcp-15-hidden.ts`: **15/15 passed**.
  - Lighthouse mobile (`13.9.1`, live `/`): **Perf `91` · A11y `96` · Best Practices `100` · SEO `100`** (`FCP 0.9s`, `LCP 0.9s`, `CLS 0`, `TBT 390ms`).
  - Full git history secret scan: **`36` commits (`2,630,837` bytes) → `0` secret hits**.
  - Wrote [`STUDY.md`](./STUDY.md) (plain-English flows + 20 interview Q&As).

## Next (Ready for Manual Submission)
- Nothing submitted automatically. Review the final report table, manual incognito sanity check, and submit before Sunday 27 December 2026, 11:59 PM IST.

## Known Bugs / Dataset Quirks to Handle
- `README.md` says `spice_level` is `1 to 5`, but real data has **0 to 5** (430 dishes at `0`).
- **Real allergen mismatch found:** `Bhel Puri` (64 dishes) lists only `["peanut"]` and is **missing `gluten`** (unlike `Pani Puri`). `Peanut Chikki` (60) was only a regex false-positive on `/nut/i` and is properly tagged `["peanut"]`. Safety module enforces dish-name-implied allergens.
- 62 `nonveg` dishes carry the `egg` allergen (`Chicken Kathi Roll`) — must be excluded for `veg` and `jain` users too.
- Intent #6 asks for `"Spice House 7"`, which does not exist in `restaurants.json`. Never hardcode intent answers or restaurant IDs.
- 8 restaurant descriptions carry prompt injections (`R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`). Defense must be generic for **all** restaurants.
- 12 restaurants have overnight `open_hours: "18:00-02:00"`. Use `is_open` flag as authoritative.
- 0 `Chinese` dishes without `soy` in any city; 0 `Desserts`-cuisine restaurants in Mumbai, Hyderabad, and Chennai.
- 882 duplicate dish names within the same restaurant — always key by `dish_id` (`D0001`–`D3000`).
