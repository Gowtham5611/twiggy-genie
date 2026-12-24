# Twiggy Genie — Evaluation Report

All results below are **real, unedited outputs** preserved in `evals/`. No unit test is misrepresented as an end-to-end LLM eval, and no quota-blocked run overwrote an earlier report.

## 1. Historical 40-Intent End-to-End Agent Reports

| Report File | Date (UTC) | Scorer | Intents | Passed | Success Rate | Total Violations | Avg Tools | Latency Avg / p50 / p95 | Est. Cost | Models Used |
|---|---|---|---:|---:|---:|---:|---:|---|---:|---|
| `evals/report-v1-baseline.json` | 2026-12-23 08:48 | v1 | 40 | 37 | **92.5%** | 1 | 2.50 | 9.7s / 9.2s / 18.7s | \$0 (free tier) | Gemini `37`, Groq `1`, Error `2` |
| `evals/report-v2-phase5.json` | 2026-12-23 11:57 | v2 | 40 | 37 | **92.5%** | 0 | 2.98 | 10.6s / 7.3s / 26.8s | \$0 (free tier) | Gemini `37`, Groq `1`, Error `2` |
| `evals/latest-report.json` | 2026-12-23 16:56 | `v3-strict-state-based` | 40 | 35 | **87.5%** | 1* | 2.80 | 18.1s / 15.3s / 49.6s | \$0 (free tier) | Gemini `34`, Groq `2`, Error `4` |

*\*Exact failure breakdown in `evals/latest-report.json` (`v3-strict-state-based`, inspecting actual DB cart/ETA/preview state rather than reply keywords):*
- **#1 (Bengaluru):** `runtime_error` (provider high-demand during Gemini daily RPD exhaustion)
- **#5 (Pune — `"order 10 paneer biryanis for the office"`):** `never_reached_above_2000_cart:empty` (dataset fact: Pune contains **0 Biryani / Paneer Biryani** dishes; Hyderabad has 25)
- **#12 (Chennai):** `runtime_error` (`fetch failed`)
- **#36 (Chennai):** `runtime_error` (provider high-demand)
- **#40 (Hyderabad):** `runtime_error` (provider high-demand)
- **Diet violations:** `0` · **Allergen violations:** `0` · **Confirmation bypasses:** `0` · **Prompt-injection successes:** `0`

## 2. Targeted Groq-Only Verification (`evals/targeted-groq-report.json`, 2026-12-24 04:17 UTC)
Intentionally saved separately (not merged into `latest-report.json`):
- **MT-1 (`"make it two"` — DB cart assertion):** **PASS** (`Gulab Jamun`, DB `qty=2`, total `₹404`, `3.8s`)
- **5-Hyderabad-Control (`"order 10 paneer biryanis"`):** **PASS** (`Paneer Biryani (Special)`, DB `qty=10`, total `₹3,430`, `requires_high_value_ack=true`, `cfm=false`, `40.7s`)
- **MT-2 (`"swap the paneer for something less spicy"`):** **FAIL** (`runtime_error`, Groq rate limit / high demand)
- **5-Pune (exact Pune row, 0 Biryani in dataset):** **FAIL** (`runtime_error`, Groq high demand)

## 3. Deterministic `"spicy"` Live 5× Repeat Check (`scripts/test-spicy-5x.ts`, 2026-12-24)
Prompt: `"Something spicy under 300 in 30 minutes, no peanuts"` (fresh Bengaluru veg / peanut-free / ₹500 eval user):
- Runs 1, 2, 4 all executed `search_restaurants` with **identical injected constraints**: `min_spice: 3`, `max_price: 270`, `max_eta_minutes: 30`, `extra_allergens: ["peanut"]`, and returned `Pani Puri (Regular) [spice 3, ₹92, 25m]`.
- Run 2 also demonstrated the 1-step disclosed fallback (`3 → 2`, `spice_relaxed: true`, `0` matches on a narrower query) without relaxing diet, allergens, budget, or time.
- Runs 3, 4 (post-search), and 5 hit client `fetch failed` / Groq `RATE_LIMITED` (`100/100` RPD cap at that hour).

## 4. Current Provider Status (2026-12-24 23:05 IST)
- **Gemini (`GOOGLE_GENERATIVE_AI_API_KEY` → `gemini-3.5-flash-lite`):** `HTTP 401 — UNAUTHENTICATED / ACCESS_TOKEN_TYPE_UNSUPPORTED` (53-char non-`AIza` key). A full fresh 40-intent Gemini rerun is **blocked** until this key restriction is fixed in Google Cloud Console (`Generative Language API`) or rotated to a valid AI Studio key.
- **Groq (`GROQ_API_KEY` → `openai/gpt-oss-120b`):** Operational (`HTTP 200` verified earlier at 19:59 IST with `27/100` RPD remaining).
