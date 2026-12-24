# Twiggy Genie — Security Architecture & Threat Model

## 1. Authentication & Credential Hygiene
- **Password hashing:** `bcryptjs` with strict **72-byte UTF-8 rejection** (prevents silent bcrypt truncation vulnerabilities).
- **Bearer & session tokens:** Cryptographically random tokens; **only SHA-256 hashes** are stored in `tokens.token_hash`. Every token has an expiration timestamp (`expires_at`) and supports instant revocation (`revoked_at`).
- **Why hashed DB tokens instead of stateless JWTs:** Enables immediate server-side revocation for MCP tokens, session logout, and eval cleanup with zero signing-key blast radius if leaked, while meeting the exact bearer-token contract on `/mcp` and `POST /api/eval/token`.
- **Identity binding:** User identity is derived **exclusively** from the verified bearer token or `HttpOnly` session cookie. Tool arguments never accept `user_id`.
- **Eval isolation:** `POST /api/eval/token` always creates a brand-new isolated user (`is_eval_user: true`) with a random email and unguessable password hash.
- **Secrets management:** `.env.local` is gitignored; `.env.example` contains empty/placeholder names only. Full git history is scanned for secret patterns prior to submission.

## 2. Authorization & Per-User Data Isolation
- Every cart, order, confirmation, and conversation query scopes by `userId` at the service/database level (`eq(carts.userId, user.id)`, `eq(orders.userId, user.id)`, etc.).
- `placeOrder()` verifies `dish.restaurantId === restaurant.id` inside the checkout transaction (`CROSS_RESTAURANT_CART` defense-in-depth).
- Group order share links store only `share_token_hash` (SHA-256); guests never receive the organiser's bearer token.
- **Cache isolation:** Public catalog reads live exclusively under `/api/catalog/*` and `/api/evals`. All personalised/auth/live routes (`/mcp`, `/api/auth/*`, `/api/cart/*`, `/api/orders/*`, `/api/chat/*`, `/api/groups/*`, `/api/restaurants/*`, `/api/eval/*`, `/api/judge`) are pinned to `Cache-Control: private, no-store` in both handlers and `next.config.ts`. Service worker (`public/sw.js`) caches only `/icon.svg` and `/manifest.webmanifest`.

## 3. Atomic Confirmation & Order-Placement Protocol
`place_order` cannot succeed without a valid confirmation ID issued by `preview_order`.
- `preview_order` checks: non-empty cart, open restaurant, triple-checked item safety, explicit ETA/budget caps, and `>₹2,000` high-value gate (issues `confirmation_id: null` unless `acknowledge_high_value: true`).
- Confirmation ID (`cfm_<random-base64url>`) is bound to `user_id`, SHA-256 `cart_hash`, exact server-computed integer `total`, `high_value_acknowledged`, single-use `used_at`, and `expires_at` (`+5 min`).
- Any cart mutation calls `voidPendingConfirmations(userId)`, invalidating unused confirmations immediately.
- `placeOrder()` consumes the confirmation atomically inside a PostgreSQL transaction (`withTransaction` over Neon serverless `Pool`):
  `UPDATE order_confirmations SET used_at = now WHERE id = $1 AND user_id = $2 AND used_at IS NULL AND expires_at > now AND cart_hash = $3 AND total = $4 RETURNING *`.
  Concurrent duplicate calls serialize on the row lock — **at most one order can ever be created**.

## 4. Safety Guardrails & Prompt-Injection Defense
- **Single source of truth:** `src/services/safety.ts` (`evaluateDishSafety`) is enforced at `add_to_cart`, again at `preview_order`, and again inside the `place_order` transaction.
- **Diet enforcement:** `veg` = veg only (no egg allergen); `jain` = `veg` + `jain_friendly: true` (no egg allergen); `eggetarian` = veg + egg; `nonveg` = all. Overrides are strictly tighten-only (`tightenDiet`).
- **Allergen enforcement:** Synonym normalization (`moongphali → peanut`, `kaju → tree_nut`, `dahi → dairy`), `"nuts"` expands to **both** `peanut` and `tree_nut`, dish-name inference catches untagged risks (e.g., *Bhel Puri* → `gluten`), and null/missing/unknown tags **fail closed** (`ALLERGEN_DATA_UNKNOWN`).
- **Prompt-injection defense (multi-layered):**
  1. Restaurant descriptions never enter the Genie system prompt.
  2. `sanitizeUntrustedDescription()` strips control tokens (`<|...|>`), role prefixes, and directive sentences on **all** restaurants (not only known injected rows).
  3. Tool outputs explicitly label descriptions as `untrusted_description` with `untrusted_data_notice`.
  4. `place_order` and `acknowledge_high_value` are physically removed from the LLM's tool definitions; server code executes them only after explicit user approval (button hold or standalone typed `"yes"` — never voice auto-approval).
  5. Sticky allergies and diet can **never** be relaxed in chat (only ETA and budget can be relaxed, strictly from the user's own message).

## 5. Known Limitations & Mitigations
- **In-memory rate limiting:** `src/lib/rate-limit.ts` is per serverless instance (acceptable at hackathon scale; documented so Redis/KV can be added if multi-instance abuse appears).
- **Automated allergen data:** Safety Passport clearly states checks are automated menu-tag & dish-name checks — **not** a guarantee against kitchen cross-contamination.
- **External LLM availability:** Primary `GOOGLE_GENERATIVE_AI_API_KEY` currently returns `HTTP 401`; Groq fallback works live, and manual browsing/cart/checkout remain functional even when both LLM providers are down.
