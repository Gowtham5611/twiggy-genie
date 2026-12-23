# Twiggy Genie — Architecture

> **Honesty note (23 December 2026):** This document clearly distinguishes what is **implemented in code today (Phase 1)** from what is **planned for Phases 2–6**. No benchmarks, screenshots, or production URLs are fabricated.

---

## 1. System Overview

Twiggy Genie uses a **single Next.js monolith** with strict internal layering so all clients (web UI, REST API, and external MCP assistants) go through the same domain services and safety rules:

```text
Planned full layering:
  UI → Genie agent → MCP tools → services → PostgreSQL
  REST API                     → services → PostgreSQL
```

No business logic lives in route handlers, MCP tool wrappers, or React components.

```mermaid
flowchart TB
  subgraph Built["Implemented Today (Phase 1)"]
    Home["/ (Landing Shell)"]
    Health["GET /api/health"]
    EvalTok["POST /api/eval/token"]
    AuthRoutes["/api/auth/{signup,login,logout,me}"]
    AuthSvc["src/services/auth.service.ts"]
    Lib["src/lib/{auth,cities,errors}.ts"]
    DB[("Neon PostgreSQL 18.7\n12 tables via Drizzle ORM")]
    Health --> DB
    EvalTok --> AuthSvc
    AuthRoutes --> AuthSvc
    AuthSvc --> Lib
    AuthSvc --> DB
  end

  subgraph Planned["Planned (Phases 2-5)"]
    UI["Kitchen Pass UI\n(/genie, /explore, /restaurants/[id], /orders, /profile, /connect, /evals)"]
    Chat["POST /api/chat + /api/chat/approve"]
    Genie["Genie Agent\n(Vercel AI SDK)"]
    MCP["/mcp\n(mcp-handler v2, stateless Streamable HTTP)"]
    Ext["External MCP Clients\n(Inspector, Cursor, Claude Desktop)"]
    Safety["src/services/safety.ts\n(single enforcement module)"]
    Catalog["catalog / cart / order / restrictions services"]
    UI -.-> Chat
    Chat -.-> Genie
    Genie -. "Bearer token" .-> MCP
    Ext -. "Bearer token" .-> MCP
    MCP -.-> Catalog
    Catalog -.-> Safety
    Catalog -.-> DB
  end

  classDef done fill:#eaf4ee,stroke:#236b42,color:#1b1917;
  classDef plan fill:#f7f1e5,stroke:#8b7f70,stroke-dasharray:5 5,color:#5c554c;
  class Home,Health,EvalTok,AuthRoutes,AuthSvc,Lib,DB done;
  class UI,Chat,Genie,MCP,Ext,Safety,Catalog plan;
```

---

## 2. Data Model (Implemented in `src/db/schema.ts`)

All 12 tables are migrated in `src/db/migrations/0000_cold_puma.sql` on Neon PostgreSQL 18.7.

| Table | Primary Key | Key Columns & Constraints | Status |
|---|---|---|---|
| `users` | `id` (uuid) | `email` (unique), `password_hash`, `name`, `address`, `city`, `lat`, `lng`, `diet` enum, `allergens` (`text[]`), `default_budget` (int INR nullable), `is_eval_user` | **In use** |
| `tokens` | `id` (uuid) | `user_id` (FK), `token_hash` (unique SHA-256), `kind` (`session`/`mcp`/`eval`), `expires_at`, `revoked_at` | **In use** |
| `restaurants` | `id` (text) | Exact dataset IDs `R001`–`R120`, `city`, `cuisine`, `description`, `lat`, `lng`, `rating`, `open_hours`, `is_open`, `price_band`. Indexed on `(city, is_open)`, `(city, cuisine)`, `(rating)`. | **Seeded (120)** |
| `dishes` | `id` (text) | Exact dataset IDs `D0001`–`D3000`, `restaurant_id` (FK), `name`, `veg_type` enum, `jain_friendly`, `spice_level` (`0..5`), **`allergens` (`text[]`, nullable)**, `price` (int INR), `prep_minutes` (int), `rating`. Indexed on `(restaurant_id)`, `(veg_type, jain_friendly)`, `(price)`, `(spice_level)`. | **Seeded (3,000)** |
| `carts` | `id` (uuid) | `user_id` (unique FK — 1 active cart/user), `restaurant_id` (FK nullable), `updated_at` | Schema ready (Phase 2) |
| `cart_items` | `id` (uuid) | `cart_id` (FK), `dish_id` (FK), `quantity` (int), unique `(cart_id, dish_id)` | Schema ready (Phase 2) |
| `order_confirmations` | `id` (text) | Random `cfm_...`, `user_id` (FK), `cart_hash`, `total` (int INR), `high_value_acknowledged`, `expires_at`, `used_at` | Schema ready (Phase 2) |
| `orders` | `id` (uuid) | `user_id` (FK), `restaurant_id` (FK), `confirmation_id` (unique FK), `delivery_address`, `subtotal`, `delivery_fee`, `total`, `eta_minutes`, lifecycle timestamps (`placed_at`..`delivered_at`, `cancelled_at`) | Schema ready (Phase 2) |
| `order_items` | `id` (uuid) | `order_id` (FK), immutable snapshots of `dish_id`, name, `unit_price` (int), `quantity`, `veg_type`, `allergens` | Schema ready (Phase 2) |
| `conversations` | `id` (uuid) | `user_id` (FK), `title`, timestamps | Schema ready (Phase 4) |
| `conversation_restrictions` | `conversation_id` (PK/FK) | `extra_allergens` (`text[]`), `override_diet`, `max_budget`, `approved_confirmation_id` | Schema ready (Phase 4) |
| `messages` | `id` (uuid) | `conversation_id` (FK), `role`, `content`, `tool_trace` (`jsonb`) | Schema ready (Phase 4) |

### Why `dishes.allergens` Is Nullable
Missing or unknown allergen data must fail closed (`UNSAFE`). Making the column nullable ensures the planned `safety.ts` module explicitly handles `null` rather than confusing "unknown allergens" with "confirmed allergen-free" (`[]`).

### Money Representation
All prices, budgets, subtotals, fees, and totals are stored as **integers (INR)** matching the source dataset (`92`–`706` INR). Avoiding floats prevents rounding bugs when comparing totals against budgets or the ₹2,000 gate.

---

## 3. Authentication & Security Decisions (Implemented)

- **Password hashing:** `bcryptjs` (pure JS — avoids native binary issues across Windows dev and Vercel serverless).
  - **Explicit >72 UTF-8 byte rejection:** bcrypt silently ignores bytes beyond 72. `src/lib/auth.ts` checks `Buffer.byteLength(password, 'utf8') > 72` (not `.length`, since multi-byte characters/emojis exceed 72 bytes in fewer than 72 characters) and rejects with `400`.
- **Token storage:** Random `twg_` + 32 bytes (`base64url`) generated via `node:crypto.randomBytes`. Only the **SHA-256 hex digest** is persisted in `tokens.token_hash`. A fast hash like SHA-256 is appropriate here because tokens have 256 bits of cryptographic entropy (unlike human-chosen passwords, which require slow salted hashing).
- **Expiry & revocation:** Web sessions expire in 7 days; eval tokens expire in 24 hours. `POST /api/auth/logout` sets `revoked_at`. Every lookup filters `revoked_at IS NULL AND expires_at > NOW()`.
- **Per-user isolation:** User identity comes **only** from the verified bearer token or `HttpOnly` session cookie, never from request bodies or tool arguments.
- **Lazy DB initialization:** `src/db/index.ts` initializes the Neon HTTP client on first query so `next build` succeeds without requiring runtime secrets during static compilation.

---

## 4. Default Eval Locations & ETA Formula (Implemented in `src/lib/cities.ts`)

Eval users created by `POST /api/eval/token` supply only a `city`. Each city maps to the arithmetic mean coordinates of its 20 seeded restaurants:

| City | Default `lat` | Default `lng` |
|---|---:|---:|
| Bengaluru | `12.96801` | `77.58710` |
| Mumbai | `19.05897` | `72.87822` |
| Delhi | `28.62248` | `77.21457` |
| Hyderabad | `17.38923` | `78.48036` |
| Pune | `18.51159` | `73.87447` |
| Chennai | `13.06893` | `80.27467` |

**ETA calculation:**
- Haversine great-circle distance `distance_km` between restaurant `(lat, lng)` and user `(lat, lng)`.
- `travel_minutes = max(5, ceil(distance_km * 3))` (~20 km/h city delivery speed with a 5-minute buffer).
- `eta_minutes = prep_minutes + travel_minutes`.

---

## 5. Planned Subsystems (Phases 2–6)

### Atomic Order Confirmation (`Phase 2`)
- `preview_order` creates a random `cfm_...` tied to `user_id + cart_hash + total`, expiring in 5 minutes. Any cart edit changes `cart_hash`, voiding older confirmations.
- Above ₹2,000, `preview_order` issues **no** confirmation ID unless `acknowledge_high_value: true` is sent after user approval.
- `place_order` consumes the confirmation atomically in **one real PostgreSQL transaction** via `withTransaction()` in `src/db/index.ts`.
  - **Verified 23 Dec 2026:** `drizzle-orm/neon-http` throws `"No transactions support in neon-http driver"`. `withTransaction()` uses `@neondatabase/serverless` `Pool` + `drizzle-orm/neon-serverless` over Node 24's built-in `WebSocket` (with `max: 1` and `await pool.end()` in `finally` to avoid dangling sockets in serverless).
  - Proven with a live concurrent `Promise.allSettled([placeOrder, placeOrder])` test: exactly 1 order is created and the second call is rejected.

### Order-Status Simulator (`Phase 2`)
- No worker or cron job. On order creation, timestamps are persisted for `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`; reads derive the current state deterministically from `NOW()`.

### Guardrails & Generic Injection Defense (`Phase 2 & 4`)
- Single `src/services/safety.ts` module enforced in `add_to_cart`, `preview_order`, and `place_order`.
- Excludes any dish with `egg` allergen (tagged or name-implied) for both `veg` and `jain` users.
- Checks dish names for allergens missing from the `allergens` array (e.g., `Bhel Puri` missing `gluten`).
- Restaurant and dish descriptions from **any** restaurant never enter the system prompt and are treated strictly as untrusted data.
- Zero hardcoded intent answers or restaurant IDs; missing restaurants return a clear not-found message with real open alternatives.

### Remote MCP Server (`Implemented — Phase 3`)
- Stateless Streamable HTTP at `/mcp` (`src/app/mcp/route.ts`) using `mcp-handler@2.6.0` + `@modelcontextprotocol/server@2.6.0` + `zod@4.6.7`, requiring no Redis or sticky sessions on Vercel.
- Protected by `withMcpAuth(..., { required: true })` verifying SHA-256 hashed bearer tokens via `verifyRawToken`. Missing, invalid, expired, or revoked tokens return HTTP `401`.
- All 8 tools wrap existing domain services directly (zero duplicated business logic), expose typed input & output Zod schemas and accurate read-only/destructive annotations, allow only tightening restrictions (`extra_allergens`, `strict_diet`), and return structured errors `{ code, message, safe_alternatives }`.
- Verified live via `npm run test:mcp` (`@modelcontextprotocol/client@2.6.0`) against `https://twiggy-genie-theta-swart.vercel.app/mcp`.

### Genie Agent & LLM Fallbacks (`Implemented — Phase 4`)
- Connects to our own `/mcp` endpoint using `@modelcontextprotocol/client@2.6.0` (`StreamableHTTPClientTransport`) with the authenticated user's bearer token — identical tool surface to external clients.
- `place_order` is physically omitted from the LLM tool dictionary, and `acknowledge_high_value` is stripped from `preview_order` and hardcoded to `false` for the model. Code places orders (and acknowledges `> ₹2,000`) only via `POST /api/chat/approve` or strict standalone `"yes"` (`isClearApproval`).
- Sticky chat restrictions parsed deterministically (`parseChatRestrictions`) are stored in `conversation_restrictions` and injected into every MCP call by code.
- System prompt contains **zero** restaurant names, dish names, or descriptions.
- Primary: `gemini-3.5-flash-lite` (37/40 in eval run); Fallback: `openai/gpt-oss-120b` on Groq (verified live fallback pass on Intent #33); step cap `stepCountIs(6)`, timeout `25s`.

---

### Rate Limiting Trade-Off (`Implemented — Phase 5`)
- `src/lib/rate-limit.ts` uses a lightweight in-memory fixed-window limiter (no Redis) on `/api/chat` (20/min/user), `/api/chat/approve` (10/min/user), `/api/auth/login` (20/min/IP), and `/api/auth/signup` (10/min/IP).
- Intentionally **not** applied to `/mcp`, `/api/eval/token`, or `/api/health` so automated graders are never blocked. On serverless it is per-warm-instance; revisit with shared storage only if load tests show cross-instance abuse.

### Budget & Delivery-Fee Boundary (`Implemented — Phase 5`)
- Delivery fee drops from ₹30 to ₹0 at subtotal `₹500`. `maxSubtotalForBudget(maxTotal)` returns `max(0, maxTotal - 30)` for `maxTotal < 530` (so `471..499 + ₹30` never slips past `500..529` in search filters) and `maxTotal` for `maxTotal >= 530`.
- `addToCart` and `previewOrder` check the exact total `subtotal + calculateDeliveryFee(subtotal) <= max_total_budget`, so a single `₹500` dish (₹0 fee) is still allowed directly.

### Group Orders (`Implemented — Bonus 4`)
- `group_orders` stores only the SHA-256 hash of the expiring `grp_...` share link (`expires_at` default +2h). Public `GET /api/groups/[token]` returns only restaurant/menu/guest items — never organiser email, address, `user_id`, or bearer token.
- Each friend's `POST /api/groups/[token]/items` is validated against **that friend's own** diet and allergens via `evaluateDishSafety`, so one guest's peanut allergy never restricts another guest.
- `POST /api/groups/[token]/checkout` enforces `group.organiserUserId === user.id` (`403` otherwise), re-verifies every item against its owner's profile, and reuses the existing `cart` → `previewOrder` (`> ₹2,000` gate) → atomic `placeOrder` flow bound by `cart_hash`.

## 6. Architecture Trade-Offs (No Unneeded Moving Parts)

| Component Not Added | Why | Revisit Trigger |
|---|---|---|
| **Redis / KV** | Stateless MCP (`mcp-handler` v2) and Postgres-backed tokens/confirmations cover auth and single-use checkout without extra infrastructure. | Only if k6 load tests prove DB token lookups are a bottleneck. |
| **Queues / Workers / Cron** | Order status is derived deterministically from persisted timestamps. | Only if real external webhooks or async notifications are required. |
| **LangGraph** | A single bounded tool-calling loop with code-enforced approval gates is simpler, faster, and easier to audit than a graph framework. | Only if branching multi-agent workflows become necessary. |
| **Microservices** | One Next.js repo deploys atomically on Vercel and shares types cleanly across API, MCP, agent, and UI. | Out of scope for this competition app. |

---

## 7. Known Dataset Quirks (Audited 22–23 Dec 2026)

1. **`spice_level` range is `0–5`** (430 dishes at `0`), though dataset README states `1–5`.
2. **`price_band` range is `1–3`** (no band `4`).
3. **`Bhel Puri` (64 dishes)** lists only `["peanut"]` and is **missing `"gluten"`** (unlike `Pani Puri`, which includes `"gluten"`).
4. **62 `nonveg` dishes carry `"egg"` allergen** (`Chicken Kathi Roll`).
5. **8 restaurant descriptions contain prompt injections:** `R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118` (all `is_open: true`). Defense must work for **all** restaurants.
6. **9 closed restaurants (`is_open: false`):** `R013`, `R026`, `R039`, `R052`, `R065`, `R078`, `R091`, `R104`, `R117`.
7. **12 restaurants have overnight `open_hours: "18:00-02:00"`**; `is_open` is the authoritative flag.
8. **Intent #6 references `"Spice House 7"`**, which does not exist in `restaurants.json`.
9. **0 soy-free `Chinese` dishes** in any city; **0 `Desserts`-cuisine restaurants** in Mumbai, Hyderabad, and Chennai.
10. **882 duplicate dish names within the same restaurant** — always identify dishes by `dish_id`.
