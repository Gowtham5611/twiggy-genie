# Twiggy Genie — Living Kitchen Branch (`living-kitchen`, 2026-12-25)

## Part A — Live Fixes (Merged on `main` @ `bd906e2`)
- **Ticket History CRUD:** `+ New ticket` creates a real DB conversation persisting across reload (`?c=<id>`); history drawer supports open, rename, and owner-only delete (`404` for non-owners).
- **Old unanswered chats:** `sanitizeModelMessages()` drops blank turns and coalesces consecutive same-role messages so old unanswered conversations never break LLM calls.
- **Orders UI:** hides `"Track live"` for `DELIVERED` / `CANCELLED` (shows static badge); hides raw `D####`/`R###` codes; renders short `#XXXXXX` ticket codes and `_italic_` markdown.
- **Cross-city missing dishes:** `catalog.service.ts` matches `r.cuisine` or `d.name` (fixing misleading `R031 "Biryani Express 31"` Desserts restaurant) and lists cities that actually carry the dish (`Bengaluru` has 0 biryani; available in `Chennai`, `Hyderabad`, `Mumbai`).
- **Actual live AI provider statuses (2026-12-25, no keys printed):**
  - **Groq (`openai/gpt-oss-120b`):** `HTTP 200` (`4 / 100` RPD remaining at last check)
  - **OpenRouter (`openrouter/free`):** `HTTP 200 OK`
  - **Gemini (`gemini-3.5-flash-lite`):** `HTTP 401 UNAUTHENTICATED / ACCESS_TOKEN_TYPE_UNSUPPORTED`
  - **Cloudflare Workers AI:** `NOT_CONFIGURED (NO_KEY)`

## Part B — The Living Kitchen (`living-kitchen` branch, preview — awaiting merge approval)
- **`src/components/LivingKitchen.tsx`:** 9 handcrafted inline SVG scenes (`idle`, `searching`, `safety_check`, `added_to_cart`, `preview`, `approved_placed`, `preparing`, `out_for_delivery`, `delivered`) driven by **real app state only**, shared across `/genie` and `/orders` with text captions.
- **Performance & Accessibility:** `transform` / `opacity`-only `.lk-*` CSS animations, `contain: layout paint`, hidden-tab pause (`visibilitychange`), `"Reduce animation"` toggle (`localStorage: twiggy_reduce_motion`), `prefers-reduced-motion` support.
- **Visual QA:** Caught & fixed `PREPARING` wok `<g>` transform overlap; light & dark screenshots of all 9 scenes + `/genie`, `/orders`, `/profile` saved in `docs/screenshots/living-kitchen/`. Zero horizontal overflow at `380px`.

## Part C — Profile Avatars (`living-kitchen` branch, migration `0004` applied on Neon)
- **6 self-drawn SVG presets** (`chef`, `dosa`, `chilli`, `bowl`, `pot`, `scooter`) in `src/components/UserAvatar.tsx`.
- **Owner-only uploads** (`GET`/`POST`/`DELETE /api/auth/avatar`): JPG/PNG/WebP only, 2 MB raw cap, client-side Canvas `128×128` square crop/resize stripping EXIF/metadata, server-side magic-byte validation (`src/lib/avatar.ts`), rejects SVG/HTML/spoofed MIME, served with `Cache-Control: private, no-store` and `X-Content-Type-Options: nosniff`.
- **Isolation:** `GET /api/auth/me` exposes only `avatar_preset` and `has_avatar_upload` (never raw base64). Verified in `tests/integration/avatar-isolation.test.ts`.

## Verification Summary (`living-kitchen`)
- `npx tsc --noEmit`: **0 errors**
- `npx vitest run tests/unit`: **18/18 files, 108/108 tests passed**
- Integration tests (`avatar-isolation`, `cache-isolation`, `order-traps`): **6/6 passed**
- `scripts/test-mcp-e2e.ts` (live prod `/mcp`): **8/8 passed**
- `scripts/test-mcp-15-hidden.ts` (live prod `/mcp`): **15/15 passed (`23s`)**
- `npm run build`: **43 routes compiled, 0 errors**
- Playwright (`380×844` & `1280×800`, light & dark): **0 horizontal overflow, 0 console errors**
- Lighthouse mobile on local `/genie` (`next start`): **Perf 66 · A11y 100 · BP 96 · SEO 100** (`FCP 1.0s`, `LCP 3.8s`, `CLS 0.056`, `TBT 1,000ms`) — below the `85+` target on heavy client chat page; `/` previously scored `91–94` on Vercel CDN.
