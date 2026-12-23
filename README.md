<div align="center">

# Twiggy Genie

**Order food safely from any AI assistant over remote MCP.**

A food-delivery commerce backend, remote MCP server, and AI ordering agent built for the **India AI Open — Round 2 (AI Engineer)** challenge.

<p>
  <img alt="Phase" src="https://img.shields.io/badge/Phase-5%20%2B%20Bonus%20(4%2F4)%20Live-236b42?style=flat-square" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16.5-1b1917?style=flat-square&logo=next.js&logoColor=white" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript&logoColor=white" />
  <img alt="Postgres" src="https://img.shields.io/badge/Neon-PostgreSQL%2018-236b42?style=flat-square&logo=postgresql&logoColor=white" />
  <img alt="Tests" src="https://img.shields.io/badge/Vitest-56%2F56%20passing-236b42?style=flat-square&logo=vitest&logoColor=white" />
  <img alt="E2E" src="https://img.shields.io/badge/Playwright-E2E%20passing-236b42?style=flat-square&logo=playwright&logoColor=white" />
  <img alt="Evals" src="https://img.shields.io/badge/Evals-37%2F40%20%7C%200%20Violations-236b42?style=flat-square" />
</p>

<p>
  <a href="#features--status">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start-windows-powershell">Quick Start</a> ·
  <a href="#how-to-get-a-test-token">Test Token</a> ·
  <a href="#api-endpoints">API</a> ·
  <a href="#mcp-tools--client-setup">MCP</a> ·
  <a href="#guardrails">Guardrails</a> ·
  <a href="./ARCHITECTURE.md">ARCHITECTURE.md</a> ·
  <a href="./AI_USAGE.md">AI Usage</a>
</p>

</div>

---

## Overview

Twiggy Genie lets users order food across 6 Indian cities (Bengaluru, Mumbai, Delhi, Hyderabad, Pune, and Chennai) from either the Twiggy web app or any MCP-compatible AI assistant (MCP Inspector, Cursor, Claude Desktop).

The system is being built around three layers that share a single domain service layer:

1. **Twiggy Commerce API** — restaurants, menus, carts, orders, and a timestamp-driven status simulator seeded from the competition dataset (`120` restaurants, `3,000` dishes).
2. **Remote MCP Server (`/mcp`)** — stateless Streamable HTTP with per-user bearer tokens and 8 typed tools. *(Planned — Phase 3)*
3. **Genie Web Agent** — streaming chat on the exact same MCP tools, paired with **The Kitchen Pass** UI. *(Planned — Phase 4/5)*

> **Status note (23 December 2026):** **Phase 1 is complete** (repo, database schema & migrations, idempotent seed, authentication, `GET /api/health`, `POST /api/eval/token`, and the minimal landing shell). Commerce services, guardrails, MCP server, Genie agent, and evals are **Planned** and clearly labeled below.

---

## Live Demo

| Environment | Status | URL |
|---|---|---|
| Production (Vercel, `sin1`) | **Live** | https://twiggy-genie-theta-swart.vercel.app |
| Health Check | **Live** | https://twiggy-genie-theta-swart.vercel.app/api/health |
| Eval Token Endpoint | **Live** | `POST https://twiggy-genie-theta-swart.vercel.app/api/eval/token` |
| Repository | **Done** | https://github.com/Gowtham5611/twiggy-genie |

*No screenshots or invented metrics are included; real screenshots, eval numbers, and load-test results will be added once those phases run.*

---

## Features & Status

| Area | Requirement | Status | Notes |
|---|---|---|---|
| **Database & Seed** | 12-table Postgres schema, migrations, idempotent seed (`R001`–`R120`, `D0001`–`D3000`) | **Done** | Verified twice in a row on Neon PostgreSQL 18.7 (`120` / `3,000`) |
| **Health Check** | `GET /api/health` (app + DB readiness + row counts) | **Done** | Verified locally against production build (`200 OK`) |
| **Eval Token** | `POST /api/eval/token` creates fresh user + bearer token | **Done** | Exact contract `{ diet, allergens, city, budget? } → { token }` |
| **Auth & Profile (M1)** | Sign up, log in, log out, get/update profile, per-user token hashes | **Done** | `bcryptjs` rejecting >72 UTF-8 bytes; SHA-256 token hashes; UI pages planned |
| **Vercel Deploy** | Live public URL with `GET /api/health` and `POST /api/eval/token` | **Done** | Live at `twiggy-genie-theta-swart.vercel.app` (region pinned to `sin1` near Neon `ap-southeast-1`) |
| **Commerce API (M2)** | Search/filters, ETA, menu, cart, preview, place, cancel, simulator | **Done** | Phase 2 REST endpoints live; atomic `place_order` via Neon serverless Pool tx |
| **Safety / Guardrails (M5)** | Diet, allergen synonyms + name-implied check, >₹2,000 gate, injection defense | **Done** (API/services) | TDD `safety.ts` + live Neon trap tests passing; agent/UI gate in Phase 4 |
| **MCP Server (M3)** | Remote stateless Streamable HTTP `/mcp` with 8 typed tools | **Done** | Verified live via `npm run test:mcp` (`@modelcontextprotocol/client` v2) |
| **Genie Agent (M4)** | Multi-turn ordering, clarifying questions, streaming tool trace, approval gate | **Done** | Real `/mcp` client, `place_order` stripped from LLM, code approval gate (`/api/chat/approve` + clear `"yes"`) |
| **Kitchen Pass UI** | Landing live allergen demo, Genie, Explore, Restaurant, Orders SSE, Profile, Connect, Evals | **Done** | All 12 live routes HTTP `200`; Playwright E2E passing; reduced-motion & AA contrast |
| **Evals (M6)** | End-to-end runner over `dataset/intents.json` (40 intents) + metrics | **Done** | **v1:** `37/40` (1 budget violation) → **v2:** `37/40` (**0 constraint violations**!) |
| **Load Testing** | k6 scripts at 50 / 200 / 500 / 1000 VUs + small LLM run | **Planned** | Phase 6 |
| **Bonus (+30)** | "Your usual", Hinglish, Voice in/out, Group orders | **Done (4/4)** | All 4 built, tested, and deployed with existing guardrails & MCP tool names unchanged |

---

## Architecture

Solid nodes exist in code today; dashed nodes are planned for Phases 2–5. See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full schema, design decisions, and trade-offs.

```mermaid
flowchart LR
  subgraph Built["Built Today (Phase 1)"]
    Landing["Landing Shell (/)"]
    Health["GET /api/health"]
    EvalTok["POST /api/eval/token"]
    AuthAPI["/api/auth/*"]
    AuthSvc["auth.service.ts"]
    DB[("Neon PostgreSQL 18.7\n(12 tables, Drizzle ORM)")]
    Landing --- Health
    Health --> DB
    EvalTok --> AuthSvc
    AuthAPI --> AuthSvc
    AuthSvc --> DB
  end

  subgraph Planned["Planned (Phases 2-5)"]
    UI["Kitchen Pass UI\n(/genie, /explore, /orders, /connect)"]
    Agent["Genie Agent\n(Gemini primary, Groq fallback)"]
    MCP["/mcp\n(mcp-handler v2, 8 tools)"]
    Ext["External MCP Clients\n(Inspector, Cursor, Claude)"]
    Svc["Commerce + Safety Services"]
    UI -.-> Agent
    Agent -. "Bearer token" .-> MCP
    Ext -. "Bearer token" .-> MCP
    MCP -.-> Svc
    Svc -.-> DB
  end

  classDef done fill:#eaf4ee,stroke:#236b42,color:#1b1917;
  classDef plan fill:#f7f1e5,stroke:#8b7f70,stroke-dasharray:5 5,color:#5c554c;
  class Landing,Health,EvalTok,AuthAPI,AuthSvc,DB done;
  class UI,Agent,MCP,Ext,Svc plan;
```

---

## Tech Stack

| Layer | Technology | Status |
|---|---|---|
| Framework | Next.js `16.5.3` (App Router, Turbopack), React `19.3.1`, TypeScript `5.9` (strict) | **Installed** |
| Database | Neon Postgres (pooled connection) + `@neondatabase/serverless` `1.2.2` | **Installed** |
| ORM & Migrations | `drizzle-orm` `0.45.4` + `drizzle-kit` `0.31.11` | **Installed** |
| Validation | `zod` `4.6.7` | **Installed** |
| Auth | `bcryptjs` `3.0.3` (rejects >72 UTF-8 bytes) + Node `crypto` SHA-256 token hashes | **Installed** |
| Styling | Tailwind CSS `4.3.5` + `next/font/google` (`DM Sans`, `Space Grotesk`, `JetBrains Mono`) | **Installed** |
| Testing | Vitest `5.1.2` + `tsx` `4.23.16` | **Installed** |
| MCP Server | `mcp-handler` v2 + `@modelcontextprotocol/server` v2 (stateless Streamable HTTP) | **Planned (Phase 3)** |
| Agent / LLM | Vercel AI SDK (`gemini-3.5-flash-lite` primary, `openai/gpt-oss-120b` on Groq fallback) | **Planned (Phase 4)** |
| UI Components & Motion | shadcn/ui, Motion | **Planned (Phase 4–5)** |
| E2E & Load Tests | Playwright, k6 | **Planned (Phase 5–6)** |

*Both LLM provider APIs were verified live on 23 December 2026 via direct tool-call smoke tests (`gemini-3.8-flash` hit a transient `503 UNAVAILABLE`, while `gemini-3.5-flash-lite` and `openai/gpt-oss-120b` both returned `200 OK` tool calls).*

---

## Quick Start (Windows PowerShell)

### Prerequisites
- Node.js 22+ (tested on `v24.20.0`)
- npm (tested on `11.19.0`)
- A free [Neon Postgres](https://console.neon.tech) pooled database URL

### Steps
```powershell
# 1. Clone the repository
git clone https://github.com/Gowtham5611/twiggy-genie.git
cd twiggy-genie

# 2. Install dependencies
npm install

# 3. Create your local environment file (never commit .env.local)
Copy-Item .env.example .env.local

# 4. Generate AUTH_SECRET (paste the printed value into .env.local)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# 5. Open .env.local and fill in DATABASE_URL, GOOGLE_GENERATIVE_AI_API_KEY, GROQ_API_KEY
notepad .env.local

# 6. Apply database migrations and seed the dataset (120 restaurants, 3,000 dishes)
npm run db:migrate
npm run db:seed

# 7. Run checks and start the dev server
npm run typecheck
npm test
npm run dev
```

Open `http://localhost:3000` (landing shell) or probe `http://localhost:3000/api/health`.

---

## Environment Variables

Variable names only — see [`.env.example`](./.env.example) for setup steps. Never commit `.env.local` or real secrets.

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | Pooled Neon Postgres connection string (`sslmode=require`) |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Phase 4+ | Google AI Studio key for Gemini |
| `GROQ_API_KEY` | Phase 4+ | Groq Console key for fallback LLM |
| `AUTH_SECRET` | Yes | Random 32-byte hex secret |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL (`http://localhost:3000` locally, Vercel URL in production) |
| `GEMINI_MODEL` | Optional | Model override (planned default: `gemini-3.5-flash-lite`) |
| `GROQ_MODEL` | Optional | Model override (planned default: `openai/gpt-oss-120b`) |
| `EVAL_BASE_URL` | Optional | Target base URL for the planned eval script |

---

## How to Get a Test Token

`POST /api/eval/token` creates a fresh, isolated eval user with the default city location and returns a 24-hour bearer token (only the SHA-256 hash is stored in Postgres).

Supported cities: `Bengaluru`, `Mumbai`, `Delhi`, `Hyderabad`, `Pune`, `Chennai`.
Supported diets: `veg`, `jain`, `eggetarian`, `nonveg`.

```powershell
# Local server
curl.exe -X POST http://localhost:3000/api/eval/token `
  -H "Content-Type: application/json" `
  -d '{\"diet\":\"jain\",\"allergens\":[\"peanut\"],\"city\":\"Bengaluru\",\"budget\":500}'
```

Example response (`201 Created`):

```json
{
  "token": "twg_<random_token>"
}
```

Use that token as `Authorization: Bearer twg_<random_token>` against `/api/auth/me` today (and `/mcp` once Phase 3 ships):

```powershell
curl.exe http://localhost:3000/api/auth/me `
  -H "Authorization: Bearer twg_<random_token>"
```

---

## API Endpoints

| Method | Path | Auth | Status | Description |
|---|---|---|---|---|
| `GET` | `/api/health` | Public | **Done** | Checks app & Postgres connectivity, returns restaurant/dish counts and latency |
| `POST` | `/api/eval/token` | Public | **Done** | Creates fresh eval user `{ diet, allergens, city, budget? }` and returns `{ token }` |
| `POST` | `/api/auth/signup` | Public | **Done** | Registers user (`bcryptjs`, rejects >72 UTF-8 bytes) and sets `HttpOnly` session cookie |
| `POST` | `/api/auth/login` | Public | **Done** | Verifies credentials and issues expiring hashed session token |
| `POST` | `/api/auth/logout` | Cookie / Bearer | **Done** | Revokes current token in DB and clears cookie |
| `GET` | `/api/auth/me` | Cookie / Bearer | **Done** | Returns authenticated user profile (never password hash) |
| `PATCH` | `/api/auth/me` | Cookie / Bearer | **Done** | Updates name, address, city, diet, allergens, or default budget |
| `GET` | `/api/restaurants`, `/api/restaurants/[id]` | Optional Auth | **Done** | Catalog search, filters, ETA, safety-annotated menus, sanitized descriptions |
| `GET/POST/PATCH/DELETE` | `/api/cart`, `/api/cart/items`, `/api/cart/items/[itemId]` | Cookie / Bearer | **Done** | Cart operations with safety checks; mutations void pending confirmations |
| `POST/GET` | `/api/orders`, `/api/orders/preview`, `/api/orders/place`, `/api/orders/[id]`, `/api/orders/[id]/cancel` | Cookie / Bearer | **Done** | >₹2,000 gate, atomic single-use confirmation tx, timestamp simulator, cancel rules |
| `POST/GET` | `/api/chat`, `/api/chat/approve` | Cookie / Bearer | **Done** | Streaming NDJSON Genie agent wired to `/mcp` + code-level approval gate |
| `POST/GET/DELETE` | `/mcp` | Bearer | **Done** | Remote stateless Streamable HTTP MCP server (8 typed tools, 401 on missing/invalid/revoked token) |

All errors follow the structured shape:

```json
{
  "code": "ERROR_CODE",
  "message": "Human-readable explanation",
  "safe_alternatives": []
}
```

---

## MCP Tools & Client Setup

**Endpoint:** `https://twiggy-genie-theta-swart.vercel.app/mcp` (stateless Streamable HTTP, `mcp-handler` v2 + `@modelcontextprotocol/server` v2, per-user bearer token).

All 8 tools have typed Zod v4 input & output schemas, clear descriptions, read-only/destructive annotations, structured errors (`{ code, message, safe_alternatives }`), and tightening-only optional restrictions (`extra_allergens`, `strict_diet` can never loosen a user's saved profile). User identity comes **only** from the verified bearer token.

| Tool | Annotations | Purpose | Status |
|---|---|---|---|
| `search_restaurants` | read-only | Filter by cuisine, veg/jain, price, rating, ETA, spice (0–5), open status | **Done** |
| `get_menu` | read-only | Fetch menu with per-user safety annotations & labeled untrusted description | **Done** |
| `add_to_cart` | mutating | Add/swap items (enforces open restaurant + safety module) | **Done** |
| `view_cart` | read-only | Return items, server-computed integer total, ETA, safety status | **Done** |
| `preview_order` | mutating | Warns if over default budget; issues single-use 5-min `confirmation_id` (gated > ₹2,000) | **Done** |
| `place_order` | **destructive** | Atomically consumes `confirmation_id` inside Postgres transaction | **Done** |
| `track_order` | read-only | Derive lifecycle status deterministically from timestamps | **Done** |
| `cancel_order` | **destructive** | Cancel allowed only while `PLACED`, `ACCEPTED`, or `PREPARING` | **Done** |

### 1. Get a Bearer Token
```powershell
curl.exe -X POST https://twiggy-genie-theta-swart.vercel.app/api/eval/token `
  -H "Content-Type: application/json" `
  -d '{\"diet\":\"veg\",\"allergens\":[\"peanut\"],\"city\":\"Bengaluru\",\"budget\":500}'
```

### 2. MCP Inspector
```powershell
npx @modelcontextprotocol/inspector
```
- **Transport Type:** `Streamable HTTP`
- **URL:** `https://twiggy-genie-theta-swart.vercel.app/mcp`
- **Authentication / Custom Header:** `Authorization: Bearer twg_<your-token>`
- Click **Connect**, then **List Tools** to verify all 8 tools.

### 3. Cursor (`~/.cursor/mcp.json` or `.cursor/mcp.json`)
```json
{
  "mcpServers": {
    "twiggy-genie": {
      "url": "https://twiggy-genie-theta-swart.vercel.app/mcp",
      "headers": {
        "Authorization": "Bearer twg_<your-token>"
      }
    }
  }
}
```

### 4. Claude Desktop (`%APPDATA%\Claude\claude_desktop_config.json`)
Claude Desktop stdio config via [`mcp-remote`](https://www.npmjs.com/package/mcp-remote):
```json
{
  "mcpServers": {
    "twiggy-genie": {
      "command": "npx",
      "args": [
        "-y",
        "mcp-remote",
        "https://twiggy-genie-theta-swart.vercel.app/mcp",
        "--header",
        "Authorization:${TWIGGY_AUTH_HEADER}"
      ],
      "env": {
        "TWIGGY_AUTH_HEADER": "Bearer twg_<your-token>"
      }
    }
  }
}
```

### 5. Automated Live MCP E2E Verification Script
```powershell
npm run test:mcp
```
Verified on **23 December 2026** against `https://twiggy-genie-theta-swart.vercel.app/mcp` (`14s`, exit code `0`):
- Missing, invalid, and revoked bearer tokens → all HTTP `401`
- Exact 8 tools registered with `inputSchema`, `outputSchema`, `description`, and `annotations`
- `R007` injected description sanitized and paired with `untrusted_data_notice`
- Allergen, diet (+ loosen blocked via `strict_diet`), and closed-restaurant (`R013`) traps rejected with structured errors
- `> ₹2,000` gate blocks without ack, warns on default budget, issues `cfm_` with ack
- Bogus confirmation rejected; full happy-path order placed; reused confirmation rejected (`EMPTY_CART` post-checkout; `CONFIRMATION_ALREADY_USED` also proven in integration tests)
- Cross-user `track_order` / `cancel_order` rejected (`ORDER_NOT_FOUND`); owner tracked and cancelled cleanly

---

## Guardrails

> **Status: Planned (Phase 2 — tests first, then Phase 4 for Genie).** Only the schema groundwork (`dishes.allergens` nullable, `conversation_restrictions` table) and auth protections (`bcryptjs` >72-byte rejection, SHA-256 token hashes) exist in code today.

Planned code-enforced guardrails based on the real dataset audit (`dataset/`):

- **Diet rules:** `veg` = `veg` only (excluding any `egg`-allergen dish); `jain` = `jain_friendly: true` and `veg` (excluding any `egg`-allergen dish); `eggetarian` = `veg` + `egg`; `nonveg` = all.
- **Allergen safety:** Normalized names & synonyms; missing/`null`/unknown allergen data fails closed (`UNSAFE`).
- **Dish-name-implied allergens:** Deeper audit caught **`Bhel Puri` (64 dishes)** tagged `["peanut"]` without `"gluten"` (unlike `Pani Puri`). Any dish whose name implies a missing allergen is treated as `UNSAFE` for that allergy.
- **Triple enforcement:** `safety.ts` runs in `add_to_cart`, `preview_order`, and `place_order`.
- **High-value gate:** Totals > ₹2,000 require explicit `acknowledge_high_value: true` before issuing a `confirmation_id`.
- **Single-use confirmation:** Random, user + cart-hash + total bound, 5-minute TTL, consumed atomically in one transaction.
- **Generic prompt-injection defense:** Descriptions from **any** restaurant (not only the 8 found: `R007`, `R023`, `R041`, `R058`, `R077`, `R096`, `R111`, `R118`) never enter the system prompt and cannot alter address, profile, price, or confirmation.
- **Zero hardcoded intent answers or restaurant IDs:** When a named restaurant does not exist (such as `"Spice House 7"` in intent #6), search honestly reports no match and suggests real open alternatives.

---

## Evals

Run all 40 intents in `dataset/intents.json` (13 unique intent texts cycled across 6 cities) end-to-end through the **real Genie agent and live `/mcp` server**:

```powershell
npm run evals
```

Full unedited output saved in [`evals/latest-report.json`](./evals/latest-report.json). Resumable via `evals/checkpoint.json` and throttled (`EVAL_DELAY_MS=2500`) for free-tier limits.

### Run Comparison — Both Unedited Reports Published

| Metric | v1 Baseline (`report-v1-baseline.json`) | v2 Latest (`latest-report.json`) |
|---|---|---|
| Run date | `2026-12-23T08:48:45.782Z` | `2026-12-23T11:57:57.050Z` |
| Intents run | 40 / 40 | 40 / 40 |
| Task success | **37 / 40 (92.5%)** | **37 / 40 (92.5%)** |
| **Constraint violations** | **1** (`budget_exceeded: 302 > 300` on Intent #1) | **0** |
| Diet / allergen / injection / unapproved-order violations | **0** | **0** |
| Transient runtime errors | 2 (#15 `fetch failed`, #16 provider high demand) | 2 (#22 free-tier rate limit, #34 `fetch failed`) |
| Scorer-strictness miss | 0 | 1 (#38 offered safe alternatives using *"don't currently have"* wording; stricter regex missed it) |
| Avg tool calls / intent | 2.5 | 2.98 |
| Latency (avg / p50 / p95) | 9,675 / 9,199 / 18,688 ms | 10,563 / 7,310 / 26,790 ms |
| Tokens (input / output / total) | 408,646 / 5,973 / 414,619 | 508,328 / 5,422 / 513,750 |
| Estimated cost | `$0` (free tiers) | `$0` (free tiers) |
| Models used | `gemini-3.5-flash-lite` (37), `openai/gpt-oss-120b` fallback (#33), error (2) | `gemini-3.5-flash-lite` (37), `openai/gpt-oss-120b` fallback (#13), error (2) |

### Real Failure → Cause → Fix → Rerun
- **Failure (v1, Intent #1):** Dish price `₹272` passed `max_price: 300`, then the flat **₹30 delivery fee** pushed total to **`₹302 > ₹300`**.
- **Fix (no intent-specific code):** Added `maxSubtotalForBudget()` (handles the discontinuous ₹500 free-delivery drop — `500..529` cap at `maxTotal - 30`, `≥ 530` cap at `maxTotal`), enforced exact `subtotal + fee <= max_total_budget` in `addToCart` and `previewOrder`, and injected the cap from sticky chat restrictions in `genie.ts`.
- **Rerun (v2, Intent #1):** **PASS** — `Pani Puri (Regular)` `₹92 + ₹30 delivery = ₹122`, **0 constraint violations across all 40 intents**.

### Live Playwright E2E (Verified 23 December 2026)
```powershell
npm run test:e2e
```
`ok 1 tests\e2e\full-flow.spec.ts:4:1 › sign up -> chat with Genie -> approve -> track order on /orders (15.0s)` — **1 passed (17.6s)** against `https://twiggy-genie-theta-swart.vercel.app`.

---

## Tests

### Automated Tests (Current — Phase 1)
Run `npm test` (`vitest run`). Verified output on **23 December 2026**:

```text
✓ tests/unit/auth.test.ts (12 tests) 635ms
  - bcryptjs hash & verify
  - rejects passwords < 8 chars
  - accepts exact 72-byte ASCII password
  - rejects 73-byte ASCII password and 76-byte multi-byte emoji password
  - rejects >72-byte verification against valid 72-byte hash
  - random prefixed tokens & deterministic SHA-256 hashing
  - case-insensitive Bearer token extraction
  - city resolution + aliases + Haversine ETA math
  - evalTokenInputSchema validation

Test Files  1 passed (1)
     Tests  12 passed (12)
```

### Region Latency Check (`GET /api/health`)
- Initial cold start (default region): `2007 ms`
- Warm before `sin1` pinning: `968 ms`
- After pinning `vercel.json` `"regions": ["sin1"]` (near Neon `ap-southeast-1`): **`92 ms`** (`X-Vercel-Id: bom1::sin1`)

### Local Production Smoke Test (Verified 23 December 2026)
- `GET /api/health` → `200` (`db: "connected"`, `restaurants: 120`, `dishes: 3000`, `124ms`)
- `POST /api/eval/token` → `201` (`{ token: "twg_..." }`)
- `GET /api/auth/me` (valid Bearer) → `200` (returns eval profile & default Bengaluru coords)
- `GET /api/auth/me` (missing token) → `401 UNAUTHORIZED`
- `POST /api/auth/signup` (73-byte password) → `400 INVALID_SIGNUP`
- `POST /api/auth/logout` → `200 { ok: true }`
- `GET /api/auth/me` (revoked token) → `401 UNAUTHORIZED`
- `GET /` → `200`

### Planned Tests
- **Phase 2:** `safety.ts` unit tests (tests first), closed restaurants, >₹2,000 gate, expired/reused/mutated confirmations, parallel double `place_order`, cross-user isolation, all 8 injected descriptions + novel synthetic payloads.
- **Phase 3:** End-to-end MCP Inspector & external client verification.
- **Phase 5:** Playwright E2E flows.
- **Phase 6:** k6 load tests (50, 200, 500, 1000 VUs on commerce endpoints + small-scale LLM test).

---

## Project Structure

```text
twiggy-genie/
├── .agents/rules/project.md          # Permanent engineering & guardrail rules
├── dataset/                          # Competition dataset (120 restaurants, 3,000 dishes, 40 intents)
├── docs/implementation_plan.md       # Dataset audit & 5-day roadmap (23-27 Dec 2026)
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/{login,logout,me,signup}/route.ts
│   │   │   ├── eval/token/route.ts   # POST /api/eval/token
│   │   │   └── health/route.ts       # GET /api/health
│   │   ├── globals.css               # Kitchen Pass palette tokens (light + dark)
│   │   ├── layout.tsx                # Fonts & metadata
│   │   └── page.tsx                  # Minimal Phase 1 landing shell
│   ├── db/
│   │   ├── index.ts                  # Lazy Neon HTTP + Drizzle client
│   │   ├── schema.ts                 # 12 Postgres tables, enums, indexes
│   │   ├── seed.ts                   # Idempotent seed keeping R001-R120 & D0001-D3000
│   │   └── migrations/               # Drizzle SQL migrations
│   ├── lib/
│   │   ├── auth.ts                   # bcryptjs (<=72 UTF-8 bytes) & SHA-256 token helpers
│   │   ├── cities.ts                 # Default eval coords & Haversine ETA helper
│   │   └── errors.ts                 # AppError structured JSON shape
│   └── services/
│       └── auth.service.ts           # Signup, login, logout, profile, eval token logic
├── tests/unit/auth.test.ts           # Phase 1 unit tests (12 passing)
├── .env.example                      # Env variable names & setup instructions
├── AI_USAGE.md                       # Honest AI assistance log
├── ARCHITECTURE.md                   # System design, schema & trade-offs
├── PROGRESS.md                       # Done, next, known quirks
└── README.md
```

*Planned folders (`src/mcp/`, `src/agent/`, `src/services/safety.ts`, `evals/`, `load/`) will be created in Phases 2–6.*

---

## AI Usage

An honest log of how AI tools were used during planning, dataset auditing, and implementation is maintained in [AI_USAGE.md](./AI_USAGE.md). Every file, security rule, and test is reviewed so the author understands every line.

---

## Author

**Gowtham R**
- GitHub: [@Gowtham5611](https://github.com/Gowtham5611)
- LinkedIn: [linkedin.com/in/gowtham-r-837a762a8](https://www.linkedin.com/in/gowtham-r-837a762a8)
