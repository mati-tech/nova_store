# Nova Market

A grocery store web app (website **and** installable PWA, one codebase) for **Nova Market** — an oriental / halal supermarket in Schiltigheim, France.

Customers browse products, search, add items to a basket and place **guest Click & Collect orders** — no customer account is required. Delivery is currently disabled in the live ordering configuration. Staff manage orders, products, stock and settings from an **admin dashboard**.

- **Language:** French (single language).
- **Reference / inspiration:** taza-supermarche.fr

## Project progress

> **Estimated overall build progress: 78%**  
> This is a phase-delivery estimate, not a production-readiness score. It reflects implemented product scope; pending review, end-to-end testing, security work, and deployment still count as remaining work. Optional online payments are shown separately and are not included in the 78%.

```text
Core application build
[███████████████▌░░░░] 78%
```

**Phase tracker**

| Phase | Scope | Progress | Status |
| --- | --- | ---: | --- |
| 0 | Project scaffold and foundation | 100% | Complete |
| 1 | Supabase database, schema, seed data and RLS foundation | 100% | Complete |
| 2 | Authentication, roles and administrator setup | 100% | Complete |
| 3 | Store settings, opening hours and closures | 100% | Complete |
| 4 | Admin catalogue, products, categories and image upload | 100% | Complete |
| 5 | Public storefront, category/product pages and search | 100% | Complete |
| 6 | Guest cart and Click & Collect checkout | 80% | Merged in PR #15; owner-reported basket/navigation issue and browser/E2E checks remain |
| 7 | Staff order queue and status management | 70% | Merged in PR #16; staff-session/E2E verification remains |
| 8 | Progressive Web App and install experience | 100% | Implemented; production behavior still needs final verification |
| 9 | Security hardening, full test coverage and launch readiness | 45% | Code merged in PR #17; migration 0010 is NOT applied to live Supabase; Turnstile hosting configuration and rollout verification remain |
| 10 | Stripe / online payments | Optional | Not started; requires owner approval and payment-provider setup |

**What remains before launch**

1. Browser-verify the merged basket/product/“Continuer” hardening in PR #20 (merge commit `4d9c5516`). The original reported runtime failure was not reproduced during implementation; confirm the Render deployment and test the full flow without creating production orders.
2. Complete cart/checkout and staff-order browser/E2E tests without creating production test orders. Verify the customer flow from browsing through confirmation.
3. Before applying migration 0010, export/backup the existing Supabase project and verify the backup is usable. Obtain explicit owner approval before the production migration; no new staging infrastructure is authorized.
4. Configure and verify Cloudflare Turnstile values in Render: `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and server-only `TURNSTILE_SECRET_KEY`. Missing configuration intentionally blocks checkout.
5. Apply migration 0010 only after backup, review and explicit approval; verify grants and rate-limit behavior. Until then, the new database-backed RPC lockdown is not active in production.
6. Verify staff authorization, enable Supabase leaked-password protection if supported, and complete security/accessibility/responsive/regression checks.
7. Verify Render deployment independently. Confirm store operations before launch; delivery remains disabled and payment is at the store. Produce the owner training video after workflows are verified.

**Progress rules:** A phase is only marked complete when its implementation and acceptance checks are verified. A merged PR does not by itself prove a successful production deployment. Percentages are estimates and should be updated whenever phase scope changes or new work is verified.

**Merged implementation PRs**
- [PR #15 — Guest cart and Click & Collect checkout](https://github.com/mati-tech/nova_store/pull/15) — merged with commit `e71c2b7d`.
- [PR #16 — Staff order queue and status management](https://github.com/mati-tech/nova_store/pull/16) — merged with commit `5e741fae`.
- [PR #17 — Phase 9 guest checkout security hardening](https://github.com/mati-tech/nova_store/pull/17) — merged with commit `c5621464`.

Documentation status update: [PR #18 — reconcile project handoff](https://github.com/mati-tech/nova_store/pull/18) merged with commit `261a98a4`.

See [`AGENTS.md`](AGENTS.md) for the detailed agent handoff, phase history and mandatory update protocol, and [`docs/DECISIONS.md`](docs/DECISIONS.md) for architecture and product decisions.

## Tech stack

- [Next.js](https://nextjs.org) 15 (App Router) + TypeScript (`strict`)
- Tailwind CSS + shadcn/ui components
- Supabase — Postgres, Auth, Storage, Realtime (`@supabase/ssr`)
- Zod (validation) + React Hook Form (forms)
- Serwist (PWA service worker)
- Stripe (online payments — optional future phase)
- Resend (transactional email)
- Vitest (unit) + Playwright (e2e)
- Package manager: **pnpm**
- Hosting: **Render**

## Brand

Colors come from the logo (`public/logo-nova-market.jpg`):

- Primary (grass green): `#259B07`
- Accent (orange): `#F5870C`

The primary color is a CSS variable and can be overridden at runtime from admin settings.

## Getting started (local)

```bash
pnpm install
cp .env.example .env.local   # then fill in the Supabase values
pnpm dev                     # http://localhost:3000
```

### Required environment variables

See `.env.example`. At minimum you need the three Supabase values
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`). Guest checkout also requires `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the server-only
`TURNSTILE_SECRET_KEY`. Email and Stripe keys are only needed from the phases that use them.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm test` | Unit tests (Vitest) |
| `pnpm test:e2e` | End-to-end tests (Playwright) |
| `pnpm format` | Prettier write |

## Database

SQL migrations live in `supabase/migrations/` and are the source of truth.
`supabase/seed.sql` loads the Nova Market categories and starter products.

## Deployment (Render)

The app is deployed as a Render Web Service built from this repo. The three
Supabase env vars (plus `NEXT_PUBLIC_SITE_URL`) are set in the Render service.
Build command: `pnpm install && pnpm build`. Start command: `pnpm start`.
The actual production deployment must be checked in Render; a GitHub merge alone
does not prove a successful deployment.

## Project layout

```
src/
  app/            # routes (App Router)
  components/ui/  # shadcn/ui components
  lib/
    supabase/     # client / server / admin helpers
    pricing/      # money + totals (pure, tested)
    settings/     # getSettings(), cache tags
    orders/       # order creation + status transitions
    validation/   # zod schemas
    utils/
supabase/
  migrations/     # SQL migrations (source of truth)
  tests/          # transaction-safe SQL verification scripts
  seed.sql
tests/
  unit/           # Vitest
  e2e/             # Playwright
docs/
  DECISIONS.md    # notable decisions + assumptions
```


## Customer ordering — current guest flow

Customers do not need an account. The implemented Click & Collect journey is:

1. Browse products and add them to the basket.
2. Open `/cart` to change quantities or remove items; the browser persists the basket in local storage.
3. Select **Continuer** to open `/checkout`.
4. Enter name and phone number; email and order note are optional.
5. Choose an available pickup date/time and complete the Cloudflare Turnstile check.
6. Confirm the order. The database calculates authoritative prices/stock/slot capacity.
7. See the order number at `/order-confirmation?number=...`; the browser basket is cleared on the confirmation page.
8. Staff review the order in the admin order queue. Payment is collected in store.

This describes the intended guest flow, not a claim that the full journey has passed browser testing. The owner reported basket/product errors and that “Continuer” did not navigate. The fix is merged in [PR #20](https://github.com/mati-tech/nova_store/pull/20) (merge commit `4d9c5516`); final PR CI passed. The original runtime failure was not reproduced, so browser verification after the Render deployment is still required before calling the issue resolved. Do not submit production test orders while investigating.

**Current rollout gates:** migration `supabase/migrations/0010_checkout_abuse_protection.sql` is merged but not applied to the live Supabase database; Turnstile environment configuration in Render and post-merge Render deployment are unverified. Until migration 0010 is applied with explicit owner approval after a verified backup, do not claim the new database RPC lockdown/rate limiting is active in production.


**Basket/checkout hardening merged:** [PR #20](https://github.com/mati-tech/nova_store/pull/20) · [merge commit `4d9c5516`](https://github.com/mati-tech/nova_store/commit/4d9c55163d93685f5efe05a4d4b917c0a4b18029). Final PR CI passed. The reported failure was not reproduced during implementation; verify the Render deployment and browser flow before considering it resolved.


**Latest merge status (2026-12-16):** PR #20 is merged to `main` with merge commit `4d9c55163d93685f5efe05a4d4b917c0a4b18029`; final PR CI run #242 passed. No live Supabase data or migration, Render environment setting, or deployment was changed/verified by the merge. Browser verification remains outstanding.


## Production readiness check — 2026-12-16

- Render production service `nova` is live on `main` at commit `2f68e06ee964a7be4985775a88b4e41e9639e63d`.
- Read-only route checks returned HTTP 200 for the homepage, basket and checkout; the protected order-admin route redirected to login. This does not replace click-driven browser/E2E testing.
- Supabase is healthy with migrations 0001–0009 applied; migration 0010 and the security rollout remain pending backup verification and explicit owner approval.
- Confirm the Turnstile keys in Render service settings or linked environment groups before enabling public checkout.
- Delivery remains disabled. The site metadata now accurately describes in-store pickup only.
- No production order, database mutation, migration, Render environment change or deployment was performed by this audit.
