# AI Usage Log

This file records how AI tools were used while building **Twiggy Genie**, honestly and transparently.

## Tools Used
- **Antigravity (Gemini):** Pair-programming assistant used for dataset auditing, planning, scaffolding, writing code/tests alongside manual review, and running verification commands.

## Timeline
- **2026-12-22 (Planning & Dataset Audit):**
  - Inspected `twiggy_genie_v1.zip` programmatically (schema, counts, all 8 prompt injections, all 9 closed restaurants, 46-base-dish allergen mismatch audit finding `Bhel Puri` missing `gluten`, `spice_level` range `0–5`, missing `"Spice House 7"`).
  - Drafted `.agents/rules/project.md`, `.env.example`, `.gitignore`, `PROGRESS.md`, and `docs/implementation_plan.md`.
  - Audited live model availability: replaced deprecated `gemini-2.5-flash` and shut-down `llama-3.3-70b-versatile`.
- **2026-12-23 (Phase 1 — Foundation & Day-1 Deploy):**
  - Ran live tool-call tests against Gemini (`gemini-3.5-flash-lite` passed `200 OK`; `gemini-3.8-flash` hit transient `503`) and Groq (`openai/gpt-oss-120b` passed `200 OK`), and verified Neon PostgreSQL 18.7 connection.
  - Scaffolded Next.js 16 (App Router, strict TypeScript), Drizzle ORM schema & migrations, idempotent dataset seed (`R001`–`R120`, `D0001`–`D3000`), auth (`bcryptjs` rejecting >72 UTF-8 bytes, SHA-256 token hashes), `GET /api/health`, `POST /api/eval/token`, and Phase 1 tests.
  - Pinned Vercel region to `sin1` (`vercel.json`); verified live `/api/health` latency dropped to `92 ms` and `POST /api/eval/token` returned `201`.
- **2026-12-23 (Phase 2 — Safety, Commerce Services, Atomic Orders & REST API):**
  - Wrote `tests/unit/safety.test.ts` before implementing `src/services/safety.ts` (TDD red → green).
  - Verified `neon-http` lacks interactive transactions and added `withTransaction()` via `@neondatabase/serverless` `Pool`.
  - Built `ranking.ts`, `catalog.service.ts`, `cart.service.ts`, `order.service.ts`, `restrictions.service.ts`, and all Phase 2 REST endpoints.
  - Passed 35 unit tests + 4 live Neon integration/concurrency trap tests (`39/39`).
- **2026-12-23 (Phase 3 — Remote MCP Server `/mcp`):**
  - Inspected installed `mcp-handler@2.6.0`, `@modelcontextprotocol/server@2.6.0`, and `@modelcontextprotocol/client@2.6.0` `.d.ts`/README files before coding.
  - Built 8 typed MCP tools calling existing services (`src/mcp/tools.ts`), `withMcpAuth` bearer-token guard (`src/mcp/server.ts`), and `/mcp` route (`src/app/mcp/route.ts`).
  - Verified live via `npm run test:mcp` against `https://twiggy-genie-theta-swart.vercel.app/mcp` (all 8 E2E & trap checks passed).
  - Documented MCP Inspector, Cursor, and Claude Desktop (`mcp-remote`) setup in `README.md`.
- **2026-12-23 (Phase 4 — Genie Agent, Auth/Profile/Chat UI & 40-Intent Evals):**
  - Inspected installed `ai@7.1.18`, `@ai-sdk/google@4.0.148`, and `@ai-sdk/groq@4.0.101` `.d.ts` files before coding.
  - Built Genie agent wired as a real MCP client to `/mcp`, physically excluding `place_order` and `acknowledge_high_value` from the LLM, adding sticky server-side chat restrictions and code-level approval gating.
  - Built `/login`, `/signup`, `/profile`, `/genie`, `/api/chat`, and `/api/chat/approve`.
  - Ran `npm run test:genie` (multi-turn + approval gate verified live) and full 40-intent `npm run evals` (**37/40 — 92.5%**, 1 real budget violation from ₹30 delivery fee on Intent #1, 0 safety/injection violations, 2 transient errors, 1 live Groq fallback pass). Results published unedited in `evals/latest-report.json` and `README.md`.
- **2026-12-23 (Phase 5 — Delivery-Fee Budget Fix, Kitchen Pass UI, Playwright E2E & Eval Rerun):**
  - Fixed `maxSubtotalForBudget()` across the ₹500 free-delivery discontinuity (`500..529` → `maxTotal - 30`, `≥ 530` → `maxTotal`) + exact `addToCart`/`previewOrder` total checks; added exhaustive `100..600` boundary test.
  - Added bounded single retry (guarded by `!chunkEmitted && !cartMutated`) before Groq fallback, plus per-instance rate limiting on chat/auth (never `/mcp` or `/api/eval/token`).
  - Built remaining Kitchen Pass UI pages (`/`, `LiveAllergenDemo`, `/explore`, `/restaurants/[id]`, `/orders` SSE, `/connect`, `/evals`) and Playwright E2E (`1 passed, 15.0s` live).
  - Reran all 40 intents keeping `evals/report-v1-baseline.json` intact: **37/40 (92.5%), 0 constraint violations** (Intent #1 fixed).
- **2026-12-23 (Bonus Phase — 4/4, one at a time):**
  - Bonus 1 (`Your usual`): `memory.service.ts`, `GET /api/orders/usual`, `/genie` chips, live safety re-check (`tests/integration/usual.test.ts`).
  - Bonus 2 (`Hinglish`): extended parsers + reply mirroring; verified `"mujhe moongfali se allergy hai"` blocks peanut and `"Haan par do kar do"` does not approve (`tests/unit/hinglish.test.ts` + live check).
  - Bonus 3 (`Voice in/out`): `VoiceControls.tsx` (Web Speech APIs + text fallback + transcript) + `shouldAutoApproveText(text, 'voice') === false` server guard (`tests/unit/voice-guard.test.ts`).
  - Bonus 4 (`Group orders`): `0002_free_santa_claus.sql`, `group.service.ts`, `/api/groups*`, `/group`, `/group/[token]` with hashed share links, per-friend allergy checks, organiser-only approval, zero organiser token leak (`tests/integration/group-order.test.ts`).
- **2026-12-23 (Phase 6 — Final Hardening, 15 MCP Tasks, k6 Load Tests & Docs):**
  - Added organiser diet/allergen conflict warning & explicit `acknowledge_organiser_conflict` gate to group checkout (plus `orgConflictAcked` UI state reset).
  - Verified LLM-down / rate-limit behavior (`tests/integration/llm-down.test.ts` + exported `formatProviderError` unit test `tests/unit/llm-error.test.ts`).
  - Ran 15 fresh external MCP tasks live (`scripts/test-mcp-15-hidden.ts`: `15/15` passing).
  - Downloaded portable `k6 v2.4.0` after `winget` MSI stalled silently, ran 50/200/500/1,000 VU commerce read load stages + 2-VU LLM smoke test, and recorded honest numbers (including 1,000 VU p95 threshold crossing and Stage 2 initial TCP blip).
  - Rewrote `README.md` & `ARCHITECTURE.md` with accurate current state (14 tables, per-instance rate-limit note, honest metrics), scanned full git history for secrets, and drafted the 3-line summary.
  - Checked Vercel CDN docs (cookies excluded from cache key by default, `Vary: Cookie` not cached), separated pure public `/api/catalog/*` routes for short-TTL edge caching, kept MCP and all personalised/live endpoints uncached (`private, no-store`), added `cache-isolation.test.ts`, verified live headers, and corrected `README.md`/`ARCHITECTURE.md` to report `k6-commerce.js` and `k6-public-catalog.js` separately (not a like-for-like speedup; local bandwidth limit noted as likely explanation, not proven).
- **2026-12-23 Night (P0 & P1 Hardening):**
  - **P0 (`09c5d61`):** TDD red→green across all 5 safety bugs (`18/18` RED → `18/18` GREEN): multi-allergen/misspelling/Hinglish clause parser, LLM `extra_allergens` union-only second net, `expandAllergen("nuts")` blocking both `peanut` and `tree_nut`, `max_eta_minutes` DB/service/MCP/agent enforcement (fixing `"within 60 minutes"` → ₹60), and third-party stricter-rule disclosure note.
  - **P1 (`718379d` + v3 Strict Evals):** Added `.github/workflows/ci.yml`, caught & fixed `address-eta` bug (`resolveAddressCoords` RED → GREEN), proved live Groq fallback with invalid Gemini key, created synthetic demo account `demo@twiggy-eval.example`, upgraded `evals/run-evals.ts` to strict state-based scoring, preserved v1 & v2 reports, and published the unedited v3 report (`35/40 = 87.5%`, real failure on #5, `MT-1`/`MT-2` `0/2`, Gemini `500` RPD limit hit on #38–#40).
- **2026-12-24 AM (Option 1 — Parser, Cart Context, CI, Incognito Login, Separate Groq Report):**
  - TDD red→green on `tests/unit/option1-parser-bugs.test.ts` (`8/8` RED → `8/8` GREEN): Devanagari allergens/cues, plural `rashes`, cross-sentence `also` continuation.
  - Added live MCP `view_cart` summary to Genie system prompt, clarified incremental `add_to_cart`, updated `evals/run-evals.ts` DB assertions, added safe `[genie-provider-error]` logging, and raised `PROVIDER_TIMEOUT_MS` `25s → 45s` after confirming post-mutation timeouts on Groq.
  - Audited dataset: Pune has `0` Biryani dishes (Hyderabad `25`, Chennai `25`, Mumbai `18`). Verified incognito Playwright demo login and green GitHub Actions CI. Saved separate `evals/targeted-groq-report.json` (`MT-1` & `5-Hyderabad-Control` PASS, `5-Pune` FAIL, `MT-2` PASS standalone) without modifying `evals/latest-report.json` (`35/40`).
- **2026-12-24 AM (UI Redesign Branch, Judge Mode, Safe PWA, Final Verification & `STUDY.md`):**
  - Built Kitchen Pass mobile-first (`380px`) redesign on `ui-redesign` (`BottomTabs`, `CartSheet`, bespoke SVG `DishArt`, CSS 3D `Hero3D`, Judge Mode `/api/judge`, safe allowlist-only PWA `sw.js`), captured & visually checked 10 screenshots (`380×844` + `1280×800`), tightened a mobile pill line-wrap, passed live Playwright order flow, and merged to `main` (`1130d60`).
  - Ran full final verification suite (`79/79` unit, `11/11` integration, live MCP E2E, `15/15` fresh MCP tasks, Lighthouse mobile `91/96/100/100`, 36-commit history secret scan `0` hits), updated docs, and wrote `STUDY.md` (20 interview Q&As).

## What I Own & Review
- Every architectural decision, security rule, and test is reviewed and understood line by line so I can explain it in the walkthrough and interview.
- No secrets, API keys, or fabricated history are committed.
