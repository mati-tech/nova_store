# Decisions & assumptions

Short log of notable choices. Newest first.

## Phase 1.5 — Supabase security foundation (2026-12-16)

**Implementation**

- Added Next.js middleware at `src/middleware.ts` to refresh Supabase sessions using `auth.getUser()` and synchronize refreshed cookies with the request/response.
- Middleware intentionally does not enforce admin/customer authorization. Protected routes must validate the user and role server-side; database RLS remains mandatory.
- Added the `server-only` marker to the service-role Supabase client module to prevent accidental imports into Client Components.
- When public Supabase environment variables are absent, middleware passes through so scaffold and preview builds can still render. Auth-dependent server operations must still fail explicitly.

## Phase 1 — Premium storefront and pricing foundation (2026-12-16)

**Implemented on branch `feature/premium-storefront-phase-1`**

- The temporary landing page was replaced with a responsive French homepage using a warm neutral background, deep-green brand surfaces, clearer typography, and improved mobile layout.
- Existing logo asset is reused. No sample products, prices, stock counts, opening hours, or unsupported delivery promises are fabricated.
- Pricing validates safe integer cents, finite quantities, whole-number piece quantities, non-negative delivery fees, supported fulfillment methods, and arithmetic overflow.
- Unit tests cover the added validation paths.
- GitHub Actions now relies on the exact pnpm version declared in `package.json`, avoiding conflicting version declarations.

**Scope boundary:** this phase does not yet implement catalog retrieval, cart persistence, checkout, order storage, Supabase migrations, admin tools, or real delivery/pickup scheduling. Those require the actual schema and confirmed store policies.

## Phase 0 — Scaffold (2026-12-14)

**Decisions**

- **Single language: French.** The original multi-language plan (fr/en/fa/ar + RTL) was dropped at the owner's request. No `[locale]` routing, next-intl, or translation tables. The schema may keep a locale column defaulting to `fr` where useful, but the UI is French-only.
- **Backend: Supabase** (Postgres + Auth + Storage + Realtime).
- **Hosting: Render.** Web Service built from the repo (`pnpm build` / `pnpm start`).
- **Stack versions pinned** in `package.json` for reproducible builds.
- **Money as integer cents** everywhere (`price_cents`, `*_cents`). Pricing lives in `src/lib/pricing` as pure, unit-tested functions; the server is always the source of truth for totals.
- **Brand color is a CSS variable** (`--primary`), so admin settings can override it at runtime. Defaults from the logo: green `#259B07`, orange `#F5870C`.
- **shadcn/ui components are hand-added** and live in `src/components/ui`.

**Assumptions (defaults, changeable from settings later)**

- Store timezone: `Europe/Paris`.
- First store address: 103 Route de Bischwiller, 67300 Schiltigheim.
- Pickup is free; delivery availability and its terms remain unconfirmed until the owner confirms them.
- Prices are shown VAT-included; VAT rate is stored per product.
- Default pickup slot length 30 min, lead time 60 min, max orders per slot to be confirmed.

**Open questions for the owner**

- Exact opening hours per weekday.
- Delivery: zones (postcodes), fee, and minimum order — or delivery off for now?
- Default VAT rate for food items and catalog source.
