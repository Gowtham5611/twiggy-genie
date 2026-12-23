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

## Next (Updated Schedule: 23–27 Dec 2026)
- Dec 23 (AM — Phase 1): Initial commit & push, Next.js strict TS scaffold, Drizzle schema + Neon migration + seed (`R001`–`R120`, `D0001`–`D3000`), auth (`bcryptjs`, reject >72 UTF-8 bytes), `GET /api/health`, `POST /api/eval/token`, `AI_USAGE.md`, first Vercel deploy.
- Dec 23 (PM) / Dec 24 (AM — Phase 2): `safety` module (tests FIRST), commerce services, cart, `preview_order`, `place_order`, timestamp simulator, REST API, trap tests.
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
