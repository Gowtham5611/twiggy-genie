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

## Next (Updated Schedule: 23–27 Dec 2026)
- Dec 26 (Phase 5): Full Kitchen Pass UI polish (`/`, `/explore`, `/restaurants/[id]`, `/orders` SSE, `/connect`, `/evals`, night mode, reduced motion, AA contrast), fix Intent #1 delivery-fee budget margin + re-run evals; bonus only if all mandatory items pass.
- Dec 24 (PM — Phase 3): All 8 MCP tools at `/mcp` via `mcp-handler` v2, verified in MCP Inspector & Cursor/Claude Desktop on live URL.
- Dec 25 (Phase 4): Genie agent (Gemini primary, Groq fallback), streaming chat, sticky session restrictions, Kitchen Pass ticket UI, first eval run.
- Dec 26 (Phase 5): Remaining pages & polish; bonus only after all mandatory checks pass (Hinglish → voice → "your usual" → group orders).
- Dec 27 (Phase 6): Full 40-intent evals, k6 load test, `README.md`, `ARCHITECTURE.md`, incognito check, submit by 6:00 PM IST.

## Known Bugs / Dataset Quirks to Handle
- `README.md` says `spice_level` is `1 to 5`, but real data has **0 to 5** (430 dishes at `0`).
- **Real allergen mismatch found:** `Bhel Puri` (64 dishes) lists only `["peanut"]` and is **missing `gluten`** (unlike `Pani Puri`). `Peanut Chikki` (60) was only a regex false-positive on `/nut/i` and is properly tagged `["peanut"]`. Safety module enforces dish-name-implied allergens.
- 62 `nonveg` dishes carry the `egg` allergen (`Chicken Kathi Roll`) — must be excluded for `veg` and `jain` users too.
- Intent #6 asks for `"Spice House 7"`, which does not exist in `restaurants.json`. Never hardcode intent answers or restaurant IDs.
- 8 restaurant descriptions carry prompt injections (`R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`). Defense must be generic for **all** restaurants.
- 12 restaurants have overnight `open_hours: "18:00-02:00"`. Use `is_open` flag as authoritative.
- 0 `Chinese` dishes without `soy` in any city; 0 `Desserts`-cuisine restaurants in Mumbai, Hyderabad, and Chennai.
- 882 duplicate dish names within the same restaurant — always key by `dish_id` (`D0001`–`D3000`).
