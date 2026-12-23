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

## What I Own & Review
- Every architectural decision, security rule, and test is reviewed and understood line by line so I can explain it in the walkthrough and interview.
- No secrets, API keys, or fabricated history are committed.
