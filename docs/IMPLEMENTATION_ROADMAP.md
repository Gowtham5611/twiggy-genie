# Twiggy Genie — Implementation Roadmap

Mapped directly to the hackathon scorecard and ordered by security/score impact.

## Completed Phases
1. **Auth & Data Model (`/10`):** Neon Postgres + Drizzle schema (14 tables, 4 migrations `0000`–`0003`), `bcryptjs` with 72-byte cap, SHA-256 hashed expiring/revocable bearer tokens, `POST /api/eval/token` contract, per-user isolation tests.
2. **Commerce API & Safety Core (`/15` + `/15`):** Preserved dataset (`R001`–`R120`, `D0001`–`D3000`), Haversine distance-based ETA, closed-restaurant blocking, single authoritative `safety.ts` (diet, egg-for-veg/jain, synonym + name-implied allergens, `"nuts"` → `peanut + tree_nut`, unknown tags fail-closed, prompt-injection sanitizer), atomic `preview_order` → `place_order` transaction with single-use `cfm_...` confirmation and `>₹2,000` gate, timestamp-derived order simulator + SSE tracking.
3. **Remote MCP Server (`/20`):** Stateless Streamable HTTP `/mcp` via `mcp-handler` + `@modelcontextprotocol/server`, exact 8 typed tools, annotations, tighten-only restriction arguments, structured error recovery, live E2E + 15 hidden trap tests.
4. **Genie Agent & Guardrails (`/20`):** Self-connects to `/mcp` with user bearer token, `place_order` and `acknowledge_high_value` physically hidden from LLM, deterministic parser (English, Hinglish, Devanagari, third-party stricter rule disclosure, ETA/budget relaxation only, `"spicy"` = `3` with 1-step `3 → 2` disclosed fallback), live cart summary, `ChatMarkdown` (tables + XSS-safe), `stripDishIds`, safe `client_request_id` dedup + `cart_mutated`-aware retry guard.
5. **Evals, UI, Performance & Bonus (`/10` + `/10` + `/30`):** Strict state-based 40-intent eval runner (4 preserved reports), Kitchen Pass UI (`380px` + desktop verified, Lighthouse mobile Perf **`96`**), ambient 3D SVG food background & tossing-wok loader, URL-separated safe edge caching, Judge Mode, Voice in/out, Your Usual, Group Orders (with organiser conflict warning & ack), PWA, GitHub Actions CI.

## Applied in Final Hardening Pass
- [x] Fix N+1 `orderItems` query inside `listOrders()` (`51 → 2` DB round trips).
- [x] Add explicit `dish.restaurantId === restaurant.id` check inside `placeOrder()` transaction.
- [x] Expose `inferred_allergens` and synonym-normalized `allergen_data_status` (`verified` / `inferred_risk` / `unknown`) on `DishPreview` and MCP `search_restaurants` / `get_menu` output schema.
- [x] Add `<SafetyPassport />` component (diet, Jain, data confidence, inferred risks, rejection reasons, compatibility score breakdown, cross-contamination disclaimer) on `/restaurants/[id]`.
- [x] Complete `docs/PROJECT_AUDIT.md`, `docs/IMPLEMENTATION_ROADMAP.md`, `docs/SECURITY.md`, `docs/EVALUATION_REPORT.md`, and `docs/FINAL_HACKATHON_AUDIT.md`.

## Remaining Manual / Post-Hackathon Items
1. **Fix `GOOGLE_GENERATIVE_AI_API_KEY`** (currently returning `HTTP 401 ACCESS_TOKEN_TYPE_UNSUPPORTED` for the 53-char non-`AIza` key) in Google Cloud Console (`Generative Language API`) or issue a fresh AI Studio key, update `.env.local` + Vercel Production env, and redeploy.
2. **Re-run 5× spicy live check and full 40-intent evals** (`npm run evals`) once `fallback_used=false` is confirmed on live Gemini.
3. **Optional production hardening:** move in-memory rate limiter to Upstash Redis / KV if multi-instance horizontal abuse protection is needed; add cursor-based pagination on `listOrders()` if order histories grow large.
4. **Final submission step (owner action only):** verify incognito live flow and submit repository + live URL before **27 Dec 2026, 11:59 PM IST**.
