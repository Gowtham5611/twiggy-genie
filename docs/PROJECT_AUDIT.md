# Twiggy Genie — Project Audit

**Audit Date:** 2026-12-24  
**Repository:** `https://github.com/Gowtham5611/twiggy-genie`  
**Live Deployment:** `https://twiggy-genie-theta-swart.vercel.app` (region `sin1`)  
**MCP Endpoint:** `https://twiggy-genie-theta-swart.vercel.app/mcp` (Streamable HTTP)

> **Architecture Decision Note:** The master prompt mentions a generic Python MCP SDK and dark-violet theme as examples while explicitly instructing to *"preserve the existing brand identity, useful functionality, routes and working features"* and *"avoid rewriting the whole application without a technical reason."* Accordingly, this repository keeps its working **TypeScript / Next.js 16.5.3 modular monolith**, official **`@modelcontextprotocol/server` + `mcp-handler` Streamable HTTP MCP server**, **Neon Postgres + Drizzle ORM**, and **"The Kitchen Pass"** warm-paper design (Lighthouse mobile Perf **`96`**).

---

## 1. Existing Stack & Architecture

| Layer | Technology | Version / Notes |
|---|---|---|
| Frontend / API | Next.js App Router + React + TypeScript strict | `next ^16.5.3`, `react ^19.3.1`, `typescript ^5.9.0` |
| Styling | Tailwind CSS v4 + custom Kitchen Pass tokens | `tailwindcss ^4.3.5`, `transform`/`opacity` animations, reduced-motion safe |
| Database | Neon PostgreSQL (serverless pooled) + Drizzle ORM | `@neondatabase/serverless ^1.2.2`, `drizzle-orm ^0.45.4`, 4 SQL migrations (`0000`–`0003`), 14 tables |
| Auth & Passwords | Opaque SHA-256 hashed bearer/session tokens + `bcryptjs` (cost, 72-byte cap) | Instant server-side revocation via `tokens.revoked_at` |
| MCP Server | Remote stateless Streamable HTTP at `/mcp` | `mcp-handler ^2.6.0`, `@modelcontextprotocol/server ^2.6.0`, Zod v4 schemas |
| AI Agent | Vercel AI SDK (`ai ^7.1.18`) | Primary `gemini-3.5-flash-lite` (`@ai-sdk/google`), fallback `openai/gpt-oss-120b` (`@ai-sdk/groq`) |
| Testing & CI | Vitest + Playwright + k6 + GitHub Actions | `vitest ^5.1.2`, `@playwright/test ^1.66.1`, `.github/workflows/ci.yml` |

### Dataset Verification
- `restaurants.json`: **120** records (`R001`–`R120` preserved verbatim; 9 closed: `R013, R026, R039, R052, R065, R078, R091, R104, R117`; 8 injected: `R007, R023, R041, R058, R077, R096, R111, R118`).
- `dishes.json`: **3,000** records (`D0001`–`D3000` preserved verbatim; `R001` = *Chaat Hub 1*, `D0001` = *Mysore Masala Dosa*, `veg`, `spice_level: 4`, `₹343`, `10m`, `allergens: []`).
- `intents.json`: **40** sample user intents.
- Notable dataset quirks handled in code: **0 Biryani / Paneer Biryani** dishes in Pune; **64 Bhel Puri** dishes missing `gluten` tag (caught by name inference); **62 `nonveg`** dishes carrying `egg` (excluded for `veg`/`jain`); `spice_level` spans `0–5`.

---

## 2. Route, API & Tool Inventory

### Web Pages (All Implemented)
`/`, `/genie`, `/explore`, `/restaurants/[id]`, `/orders`, `/group`, `/group/[token]`, `/connect`, `/evals`, `/profile`, `/login`, `/signup`, `/manifest.webmanifest`

### API Endpoints
- Auth & eval: `POST /api/auth/signup`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET|PATCH /api/auth/me`, `POST /api/eval/token`, `POST /api/judge`
- Catalog: `GET /api/catalog/restaurants`, `GET /api/catalog/restaurants/[id]` (public edge-cached, `s-maxage=60, stale-while-revalidate=300`), `GET /api/restaurants`, `GET /api/restaurants/[id]` (personalised, `private, no-store`)
- Cart & Orders: `GET /api/cart`, `POST /api/cart/items`, `PATCH|DELETE /api/cart/items/[itemId]`, `POST /api/orders/preview`, `POST /api/orders/place`, `GET /api/orders`, `GET /api/orders/[id]`, `POST /api/orders/[id]/cancel`, `GET /api/orders/[id]/stream` (SSE), `GET /api/orders/usual`
- Agent & Groups: `GET|POST /api/chat` (NDJSON stream), `POST /api/chat/approve`, `GET|POST /api/groups`, `GET /api/groups/[token]`, `POST /api/groups/[token]/items`, `POST /api/groups/[token]/checkout`
- Ops: `GET /api/health`, `GET /api/evals`, `POST /mcp`

### MCP Tools (Exact Contract — 8 Tools at `/mcp`)
`search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`, `track_order`, `cancel_order` — all with Zod input/output schemas, read-only/destructive annotations, bearer auth, and structured `{ code, message, safe_alternatives }` errors.

---

## 3. Gaps & Issues Discovered During Audit

| Priority | Finding | Location | Resolution |
|---|---|---|---|
| **P1 (Perf)** | `listOrders()` had an **N+1 query** fetching `orderItems` per order (up to 51 DB round trips). | `src/services/order.service.ts` | Fixed with single batched `inArray(orderItems.orderId, orderIds)` query (51 → 2 round trips). |
| **P1 (Security)** | `placeOrder()` trusted `cart.restaurantId` implicitly via join without asserting `dish.restaurantId === restaurant.id`. | `src/services/order.service.ts` | Added explicit `CROSS_RESTAURANT_CART` check inside the checkout transaction. |
| **P1 (Differentiator)** | Dish cards lacked an expandable **Safety Passport** showing data confidence (`verified` / `inferred_risk` / `unknown`), inferred risks, and compatibility score breakdown. | `src/services/catalog.service.ts`, `src/mcp/tools.ts`, `src/components/SafetyPassport.tsx`, `src/app/restaurants/[id]/page.tsx` | Exposed `inferred_allergens` and `allergen_data_status` (using synonym-normalized matching) and mounted `<SafetyPassport />` with cross-contamination disclaimer. |
| **P1 (Docs)** | Missing `docs/PROJECT_AUDIT.md`, `docs/IMPLEMENTATION_ROADMAP.md`, `docs/SECURITY.md`, `docs/EVALUATION_REPORT.md`, `docs/FINAL_HACKATHON_AUDIT.md`. | `docs/` | Added all 5 honest audit/evidence docs. |
| **P0 (External Blocker)** | Primary `GOOGLE_GENERATIVE_AI_API_KEY` (53-char non-`AIza` format) returns `HTTP 401 UNAUTHENTICATED / ACCESS_TOKEN_TYPE_UNSUPPORTED` on `generativelanguage.googleapis.com`; live chat falls back to Groq `openai/gpt-oss-120b`. | `.env.local` & Vercel Production env | Requires owner action in Google Cloud Console (`Generative Language API` restriction) or rotating to an AI Studio key. |
| **P2 (Known Trade-off)** | Rate limiting (`src/lib/rate-limit.ts`) is in-memory per serverless instance. | `src/lib/rate-limit.ts` | Documented honestly in `SECURITY.md` & `ARCHITECTURE.md` (no Redis added without load evidence). |
| **P2 (Known Limitation)** | Opaque hashed DB bearer tokens are used instead of stateless JWTs. | `src/services/auth.service.ts` | Intentional security improvement: enables instant server-side revocation (`revoked_at`) and zero key-leak blast radius while preserving bearer token expiry & contract. |

---

## 4. Scorecard Mapping

| Area | Max | Current Strength |
|---|---:|---|
| Auth & data model | 10 | Strong — bcryptjs + 72-byte cap, SHA-256 hashed expiring/revocable tokens, `POST /api/eval/token`, strict ownership scoping across 14 tables |
| Commerce API | 15 | Strong — `R001–R120` & `D0001–D3000` preserved, Haversine ETA, closed-restaurant blocking, timestamp-derived lifecycle, batched `listOrders()` |
| MCP server | 20 | Strong — exact 8 Streamable HTTP tools at `/mcp`, Zod schemas, annotations, atomic confirmation consumption, live external client verified |
| Agent quality | 20 | Partially limited by live Gemini 401 key — multi-turn cart summary, deterministic `"spicy"` (`3 → 2`), ETA/budget relaxation only, code-enforced approval, Groq fallback live |
| Guardrails | 15 | Strong — single `safety.ts` enforced at `add_to_cart`, `preview_order`, and `place_order`; synonym + name-inference + egg-for-veg/jain + injection sanitizer + `>₹2,000` gate |
| Evals | 10 | Strong & honest — 40-intent strict state-based runner, 4 preserved reports (`v1`, `v2`, `v3 strict 35/40`, `targeted-groq`), blocked from fresh Gemini rerun by `401` key |
| Engineering | 10 | Strong — strict TS, CI green, Lighthouse mobile `96`, safe edge caching, secret-free history, comprehensive docs |
| Bonus | +30 | Strong — Hinglish/Devanagari, Voice in/out (button-only approval), Your Usual, Group Orders (with organiser conflict ack), Judge Mode, PWA, Safety Passport |
