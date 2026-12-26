# Twiggy Genie — Architecture

All sections below describe the **implemented system as deployed on 23 December 2026** (`https://twiggy-genie-theta-swart.vercel.app`, region `sin1`).

---

## 1. System Overview

Twiggy Genie is a **single Next.js monolith** with strict layering so every client (web UI, REST API, and external MCP assistants) shares the exact same domain services and safety rules:

```text
UI → Genie agent → MCP tools → services → PostgreSQL
REST API                     → services → PostgreSQL
```

No business logic lives in route handlers, MCP tool wrappers, or React components.

```mermaid
flowchart TB
  subgraph Clients["Clients"]
    UI["Kitchen Pass UI\n(/, /genie, /explore, /restaurants/[id],\n/orders, /profile, /connect, /evals,\n/group, /group/[token], /login, /signup)"]
    Voice["VoiceControls\n(Web Speech APIs, text fallback)"]
    Ext["External MCP Clients\n(Inspector, Cursor, Claude Desktop)"]
  end

  subgraph Routes["Next.js App Router (Vercel sin1)"]
    Chat["POST /api/chat + /api/chat/approve\n(in-memory per-instance rate limit)"]
    AuthAPI["/api/auth/* (login/signup rate-limited)"]
    EvalTok["POST /api/eval/token (no rate limit)"]
    Health["GET /api/health (no rate limit)"]
    SSE["GET /api/orders/[id]/stream (SSE)"]
    Rest["/api/restaurants*, /api/cart*,\n/api/orders*, /api/orders/usual,\n/api/groups*, /api/evals"]
    MCP["/mcp\n(mcp-handler v2, Streamable HTTP,\nBearer auth, no rate limit)"]
  end

  subgraph Agent["Genie Agent (src/agent/)"]
    Genie["genie.ts\n(AI SDK v7, Gemini → Groq fallback,\nplace_order stripped)"]
    Parsers["approval-parser.ts + restrictions-parser.ts\n(Hinglish + voice approval guard)"]
  end

  subgraph Services["Domain Services (src/services/)"]
    Safety["safety.ts\n(diet, allergens, name-implied,\nunknown=unsafe, injection sanitizer)"]
    Core["auth / catalog / cart / order /\nrestrictions / memory / group"]
  end

  DB[("Neon PostgreSQL 18.7\n14 tables (Drizzle ORM)\nHTTP reads + WebSocket Pool tx")]

  Voice --> UI
  UI --> Chat
  UI --> AuthAPI
  UI --> SSE
  UI --> Rest
  Chat --> Genie
  Genie --> Parsers
  Genie -- "Bearer token" --> MCP
  Ext -- "Bearer token" --> MCP
  MCP --> Core
  AuthAPI --> Core
  EvalTok --> Core
  Rest --> Core
  SSE --> Core
  Health --> DB
  Core --> Safety
  Core --> DB
```

---

## 2. Data Model (`src/db/schema.ts` — 14 Tables)

Migrations: `0000_cold_puma.sql`, `0001_pretty_centennial.sql`, `0002_free_santa_claus.sql`, `0004_add_user_avatar.sql` on Neon PostgreSQL `18.7`.

| Table | Primary Key | Key Columns & Purpose |
|---|---|---|
| `users` | `id` (uuid) | `email` (unique), `password_hash`, `name`, `address`, `city`, `lat`, `lng`, `diet` enum, `allergens` (`text[]`), `default_budget` (int INR nullable), `avatar_preset` (text nullable), `avatar_data_url` (text nullable, owner-only), `is_eval_user` |
| `tokens` | `id` (uuid) | `user_id` (FK), `token_hash` (unique SHA-256), `kind` (`session`/`mcp`/`eval`), `expires_at`, `revoked_at` |
| `restaurants` | `id` (text) | Exact dataset IDs `R001`–`R120`, `city`, `cuisine`, `description`, `lat`, `lng`, `rating`, `open_hours`, `is_open`, `price_band`. Indexed on `(city, is_open)`, `(city, cuisine)`, `(rating)`. |
| `dishes` | `id` (text) | Exact dataset IDs `D0001`–`D3000`, `restaurant_id` (FK), `name`, `veg_type` enum, `jain_friendly`, `spice_level` (`0..5`), **`allergens` (`text[]`, nullable)**, `price` (int INR), `prep_minutes` (int), `rating`. Indexed on `(restaurant_id)`, `(veg_type, jain_friendly)`, `(price)`, `(spice_level)`. |
| `carts` | `id` (uuid) | `user_id` (unique FK — 1 active cart/user), `restaurant_id` (FK nullable), `updated_at` |
| `cart_items` | `id` (uuid) | `cart_id` (FK), `dish_id` (FK), `quantity` (int), unique `(cart_id, dish_id)` |
| `order_confirmations` | `id` (text) | Random `cfm_...`, `user_id` (FK), `cart_hash`, `total` (int INR), `high_value_acknowledged`, `expires_at`, `used_at` |
| `orders` | `id` (uuid) | `user_id` (FK), `restaurant_id` (FK), `confirmation_id` (unique FK), `delivery_address`, `subtotal`, `delivery_fee`, `total`, `eta_minutes`, lifecycle timestamps (`placed_at`..`delivered_at`, `cancelled_at`) |
| `order_items` | `id` (uuid) | `order_id` (FK), immutable snapshots (`dish_id`, name, `unit_price`, `quantity`, `veg_type`, `allergens`) |
| `conversations` | `id` (uuid) | `user_id` (FK), `title`, timestamps |
| `conversation_restrictions` | `conversation_id` (PK/FK) | `extra_allergens` (`text[]`), `override_diet`, `max_budget`, `max_eta_minutes`, `approved_confirmation_id`, `pending_confirmation_id`, `pending_cart_hash`, `pending_requires_high_value_ack`, `pending_total` |
| `messages` | `id` (uuid) | `conversation_id` (FK), `role`, `content`, `tool_trace` (`jsonb`) |
| `group_orders` | `id` (uuid) | `share_token_hash` (unique SHA-256 of `grp_...`), `organiser_user_id` (FK), `restaurant_id` (FK), `title`, `status` (`OPEN`/`ORDERED`/`EXPIRED`), `expires_at`, `order_id` (FK nullable) |
| `group_order_items` | `id` (uuid) | `group_order_id` (FK), `guest_name`, `guest_diet`, `guest_allergens` (`text[]`), `dish_id` (FK), `quantity` |

### Key Schema Choices
- **Nullable `dishes.allergens`:** Missing or unknown allergen data fails closed (`UNSAFE`) rather than looking allergen-free (`[]`).
- **Integer INR money:** Prices, fees, subtotals, totals, and budgets are integers — no floating-point rounding drift.
- **Hashed tokens & share links:** Both bearer tokens (`twg_...`) and group share tokens (`grp_...`) store only SHA-256 digests.

---

## 3. Core Subsystems

### Authentication (`src/lib/auth.ts`, `src/services/auth.service.ts`)
- `bcryptjs` pure-JS hashing; rejects passwords over **72 UTF-8 bytes** (`Buffer.byteLength`, catching multi-byte/emoji inputs).
- Sessions expire in 7 days; eval tokens expire in 24 hours; logout sets `revoked_at`.
- User identity comes **only** from the verified token/cookie — never from request bodies or tool arguments.

### Default Eval Locations & ETA (`src/lib/cities.ts`)
Eval users supply only a `city`, mapped to the arithmetic mean coordinates of its 20 seeded restaurants:

| City | `lat` | `lng` |
|---|---:|---:|
| Bengaluru | `12.96801` | `77.58710` |
| Mumbai | `19.05897` | `72.87822` |
| Delhi | `28.62248` | `77.21457` |
| Hyderabad | `17.38923` | `78.48036` |
| Pune | `18.51159` | `73.87447` |
| Chennai | `13.06893` | `80.27467` |

- `travel_minutes = max(5, ceil(haversine_km * 3))` (~20 km/h city speed + 5 min buffer).
- `eta_minutes = prep_minutes + travel_minutes`.
- **Address-level coordinates (`resolveAddressCoords`):** Known neighbourhoods in each of the 6 cities map to approximate real coordinates; unrecognized free-text addresses derive a repeatable SHA-256 offset within ~5 km of city center (zero external geocoding API required). Updating either `city` or `address` updates `lat`/`lng` and ETA.

### Safety, Budget & Atomic Orders
- **`src/services/safety.ts`:** Enforced in `add_to_cart`, `preview_order`, and `place_order`. Excludes `egg`-allergen dishes for `veg` and `jain`; infers name-implied allergens (catching `Bhel Puri` missing `gluten`); `expandAllergen("nuts")` blocks **both** `peanut` and `tree_nut`; unknown allergen tags pass through without crashing profile/eval creation; rejects closed restaurants; sanitizes prompt-injection text generically across **all** restaurants.
- **ETA limits (`max_eta_minutes`):** Parsed deterministically (unit lookahead ensures `"within 60 minutes"` is never misread as ₹60), persisted monotonically in `conversation_restrictions`, and enforced in `search_restaurants`, `add_to_cart`, and `preview_order` (`ETA_EXCEEDED` + safe alternatives).
- **Delivery-fee budget math:** Flat `₹30` delivery fee below `₹500` subtotal, `₹0` at `₹500+`. `maxSubtotalForBudget(maxTotal)` returns `max(0, maxTotal - 30)` for `maxTotal < 530` and `maxTotal` for `maxTotal >= 530`. Exact `subtotal + fee <= max_total_budget` is enforced in `addToCart` and `previewOrder`.
- **Atomic `place_order`:** `drizzle-orm/neon-http` lacks interactive transactions, so `withTransaction()` in `src/db/index.ts` opens a `@neondatabase/serverless` `Pool` (`max: 1`, closed in `finally`) over Node 24's built-in `WebSocket`. Proven under concurrent `Promise.allSettled([placeOrder, placeOrder])`: exactly 1 order is created.
- **Timestamp-driven simulator:** Order creation persists timestamps for `PLACED → ACCEPTED → PREPARING → OUT_FOR_DELIVERY → DELIVERED`; reads and `/api/orders/[id]/stream` (SSE) derive the status deterministically from `NOW()`.

### Remote MCP Server (`/mcp`)
- Stateless Streamable HTTP via `mcp-handler@2.6.0` + `@modelcontextprotocol/server@2.6.0` + `zod@4.6.7`.
- `withMcpAuth(..., { required: true })` validates bearer tokens via `verifyRawToken`, returning HTTP `401` on missing/invalid/expired/revoked tokens.
- All 8 tools wrap domain services directly, use typed Zod v4 input & output schemas + accurate annotations, accept only tightening-only `extra_allergens` / `strict_diet`, and return structured errors (`{ code, message, safe_alternatives }`).

### Genie Agent, Hinglish & Voice Guard (`src/agent/`)
- Connects to our own `/mcp` via `@modelcontextprotocol/client@2.6.0` using the user's bearer token.
- `place_order` is physically omitted from the LLM tool dictionary; `acknowledge_high_value`, `strict_diet`, `max_total_budget`, and `max_eta_minutes` are stripped from LLM schemas. `extra_allergens` stays visible as a **union-only second net** — code always preserves stored restrictions and unions any model-added allergens.
- Sticky chat restrictions (clause-level multi-allergen, misspellings, Hinglish aliases such as `moongfali`/`doodh`, and third-party rules like `"my friend is vegetarian"` with an explicit disclosure note) are parsed deterministically and injected by code into every safety-sensitive tool call.
- System prompt contains **zero** restaurant names, dish names, or descriptions.
- `gemini-3.5-flash-lite` primary → single bounded retry (`650–900 ms`, strictly when `!chunkEmitted && !cartMutated`) → `openai/gpt-oss-120b` (Groq) fallback; `stepCountIs(6)`, `25s` timeout.
- **Approval guard:** `"yes, but..."` and `"Haan par do kar do"` are rejected as approvals. Voice transcripts (`inputSource === 'voice'`) never auto-approve and require pressing the approval button.
- **Outage resilience:** If both providers are missing or rate-limited, returns clear `NO_LLM_CONFIGURED` / `RATE_LIMITED` / `MODEL_UNAVAILABLE` errors while manual cart/checkout continues working normally.

### Preference Memory (`src/services/memory.service.ts`)
- `GET /api/orders/usual` aggregates dishes from the user's real past orders and **re-checks every dish live** via `evaluateDishSafety` against the user's current diet, allergens, and restaurant `is_open` status.

### Group Orders (`src/services/group.service.ts`)
- Public `GET /api/groups/[token]` never returns organiser email, address, `user_id`, or bearer token.
- Each guest's `POST /api/groups/[token]/items` checks safety against **that guest's own** diet and allergens.
- `POST /api/groups/[token]/checkout` enforces `group.organiserUserId === user.id` (`403` otherwise), re-verifies every item against its guest profile, **warns the organiser and requires explicit `acknowledge_organiser_conflict: true` if any friend's item conflicts with the organiser's diet or allergens**, and reuses `previewOrder` (`> ₹2,000` gate) + atomic `placeOrder`.

---

## 4. Rate Limiting & Measured Scaling Limits

### Per-Instance In-Memory Rate Limiter (`src/lib/rate-limit.ts`)
- Fixed-window limiter with **no Redis**: `/api/chat` (`20/min/user`), `/api/chat/approve` (`10/min/user`), `/api/auth/login` (`20/min/IP`), `/api/auth/signup` (`10/min/IP`).
- Intentionally **not** applied to `/mcp`, `/api/eval/token`, or `/api/health` so automated graders are never blocked.
- **Explicit limitation:** State lives in process memory, so limits are **per warm serverless instance**, not globally shared across Vercel instances. Under distributed multi-instance traffic, effective limits multiply by active instance count.

### Edge Caching Separation (Safe by URL, Never by Cookie)
- Because Vercel's CDN excludes `Cookie` from cache keys by default (and refuses to cache `Vary: Cookie`), dual-mode personalised routes (`GET /api/restaurants`, `GET /api/restaurants/[id]`) **cannot** safely use `s-maxage`.
- **Truly public, edge-cached (`Cache-Control: public, s-maxage=60, stale-while-revalidate=300`):** `GET /api/catalog/restaurants` and `GET /api/catalog/restaurants/[id]` never read `Authorization` or `Cookie` and return zero user/safety fields. `GET /api/evals` uses `s-maxage=300, stale-while-revalidate=600`.

### Full-Screen Page Backgrounds, Logged-Out Session Guard & Shared Footer (26 December 2026)
- **Full-screen page backdrops (`src/components/scenes/PageBackdrop.tsx`):** Every page renders its own unique lazy-loaded SVG/CSS background (`fixed inset-0 z-0 pointer-events-none`) with frosted panels above (`Home` food burst + street story + paper plane, `Login`/`Signup` red app-splash + bouncing foods + layer-assembling burger + peeking chef + bottom rider, `Genie` 3-staff kitchen + boiling pots + falling ingredients + walking waiter, `Orders` city delivery map, `Explore` floating food parade, `Group` round dining table, `Profile` pantry shelves + waving avatar, `Connect` AI robot & kitchen port, `Evals` text-free test lab conveyor & scanner). Strict `transform`/`opacity` only, zero `"Reduce animation"` override, pauses on `visibilitychange`, respects device `prefers-reduced-motion`.
- **Shared Footer (`src/components/Footer.tsx`):** Mounted once in `layout.tsx`, automatically hidden on `/genie` to keep Genie full-screen. Pauses its wordmark food animation when scrolled off-screen (`IntersectionObserver`) or tab hidden.
- **Fixed Navbar (`src/components/Navbar.tsx`):** Uses `fixed inset-x-0 top-0 z-40` plus a `57px` flow spacer so `navTop` stays `0` even when scrolled past the footer on `380px` phones.
- **Logged-out API silence (`src/lib/client-auth.ts`):** `getClientSession()` dedupes `/api/auth/me` so logged-out visits to `/explore`, `/orders`, `/group`, and `/genie` never send unnecessary requests to `/api/cart`, `/api/orders`, `/api/groups`, `/api/orders/usual`, or `/api/chat`. Server-side `401` enforcement remains untouched.
- **Provider chain & Quick Mode:** `Groq (openai/gpt-oss-120b) → OpenRouter (openrouter/free) → Gemini (gemini-3.5-flash-lite) → Cloudflare Workers AI (when keyed) → Quick Mode (no AI)` over `/mcp` within a `40s` total budget (`10s` reserved for Quick Mode).
- **Dish Card & Tool Trace Hardening (`src/lib/dish-cards.ts`, `src/lib/format-reply.ts`):** Cards filter out non-matching searches (`total_matches === 0`, `named_query_matched === false`, missing-dish notes without safe fallbacks) and strictly enforce the user's diet (`veg`/`jain`/`eggetarian`) in both UI cards and Quick Mode. Tool calls display concise human-readable summaries by default; redacted raw JSON sits under `"Developer details"` with all `cfm_...` confirmation IDs masked.
- **Private Avatars (`src/lib/avatar.ts`, `src/app/api/auth/avatar/route.ts`):** 6 self-drawn SVG presets plus owner-only raster uploads (`JPEG`, `PNG`, `WebP` verified by magic bytes; rejects SVG/HTML/spoofed MIME; resized client-side via Canvas to a `128×128` square stripping EXIF/metadata; served strictly with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`). `/api/auth/me` exposes only `avatar_preset` and `has_avatar_upload`.
- **MCP & personalised / private / live routes are uncached (`Cache-Control: private, no-store`):** enforced both in route handlers and via `next.config.ts` `headers()` for `/mcp`, `/api/restaurants*`, `/api/cart*`, `/api/orders*`, `/api/auth/*`, `/api/chat*`, `/api/groups*`, `/api/eval/*`, and `/api/health`. Cart, `preview_order`, and `place_order` always query live Postgres.
- **Note on UI pages:** `/explore` and `/restaurants/[id]` currently still fetch `/api/restaurants*` (uncached), not `/api/catalog/*`.
- Verified by `tests/integration/cache-isolation.test.ts` (two users with different allergies on `R007`) and live Vercel header probes (`X-Vercel-Cache: HIT` on `/api/catalog/*` and `/api/evals`, `MISS` + `private, no-store` on `/api/restaurants/R001`, `/api/cart`, `/api/health`).

### k6 Load-Test Observations (23 December 2026)
- **Uncached authenticated workload (`load/k6-commerce.js` — 3 endpoints: `/api/restaurants`, `/api/restaurants/R001`, `/api/cart`, all `private, no-store`):** `50` / `200` / `500` VUs achieved `0.00%` HTTP errors (`p95`: `404.04 ms` → `435.59 ms` → `1.39 s`, peak `458.2 req/s`); `1,000` VUs had `0.00%` HTTP errors with `p95 = 4.91 s` (`328.1 req/s`, `3,302` iters, `101` interrupted).
- **Separate anonymous edge-cached workload (`load/k6-public-catalog.js` — 2 endpoints: `/api/catalog/restaurants`, `/api/catalog/restaurants/R001`, no `/api/cart`, no auth):** `200` VUs achieved `p95 = 200.87 ms` (`263.7 req/s`, `3,433` iters, `0.00%` errors); `1,000` VUs had `p95 = 3.81 s` (`350.7 req/s`, `5,234` iters, `52` interrupted, `0.00%` errors).
- **Not a like-for-like speedup:** the two scripts hit different endpoints and workloads (3 authenticated endpoints incl. `/api/cart` vs 2 anonymous public endpoints). Both `1,000`-VU runs plateaued around `1.7 MB/s` received from one local Windows `k6` client; a local bandwidth ceiling is a **likely explanation, not proven**, and requires a cloud load generator near `sin1`/`bom1` to verify.

---

## 5. Architecture Trade-Offs (No Unneeded Moving Parts)

| Component Not Added | Why | Revisit Trigger |
|---|---|---|
| **Redis / KV** | Stateless MCP (`mcp-handler` v2) and Postgres tokens/confirmations cover auth and checkout without extra infrastructure. | Only if global cross-instance rate limiting or DB read latency at >500 VUs requires shared cache. |
| **Queues / Workers / Cron** | Order status is derived deterministically from persisted timestamps. | Only if external webhooks or async notifications are added. |
| **LangGraph** | A single bounded tool-calling loop with code-enforced approval gates is simpler and easier to audit. | Only if branching multi-agent workflows are needed. |
| **Microservices** | One Next.js repo deploys atomically on Vercel and shares types across API, MCP, agent, and UI. | Out of scope for this application. |

---

## 6. Known Dataset Quirks

1. **`spice_level` is `0–5`** (430 dishes at `0`), though dataset README states `1–5`.
2. **`price_band` is `1–3`** (no band `4`).
3. **`Bhel Puri` (64 dishes)** lists only `["peanut"]` and is **missing `"gluten"`** (caught by name-implied check in `safety.ts`).
4. **62 `nonveg` dishes carry `"egg"` allergen** (`Chicken Kathi Roll`) — excluded for `veg` and `jain`.
5. **8 injected restaurant descriptions:** `R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118` (all `is_open: true`). Defense is generic for **all** restaurants.
6. **9 closed restaurants (`is_open: false`):** `R013`, `R026`, `R039`, `R052`, `R065`, `R078`, `R091`, `R104`, `R117`.
7. **12 restaurants have overnight `open_hours: "18:00-02:00"`**; `is_open` is authoritative.
8. **Intent #6 references `"Spice House 7"`**, which does not exist in `restaurants.json`.
9. **0 soy-free `Chinese` dishes** in any city; **0 `Desserts`-cuisine restaurants** in Mumbai, Hyderabad, and Chennai.
10. **882 duplicate dish names within the same restaurant** — always keyed by `dish_id`.
