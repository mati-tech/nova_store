# Nova Market

A grocery store web app (website **and** installable PWA, one codebase) for **Nova Market** — an oriental / halal supermarket in Schiltigheim, France.

Customers browse products, search, fill a cart and order for **Click & Collect** or **delivery**. Staff manage orders in real time, plus products, stock and settings, from an **admin dashboard**. Everything the owner may want to change (name, logo, hours, ordering rules, colors, banners) is editable from the admin and stored in the database — nothing brand-specific is hard-coded.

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
| 6 | Guest cart and Click & Collect checkout | 80% | Implemented; PR #15 open; browser/E2E and launch checks remain |
| 7 | Staff order queue and status management | 70% | Implemented; PR #16 open; staff-session/E2E verification remains |
| 8 | Progressive Web App and install experience | 100% | Implemented; production behavior still needs final verification |
| 9 | Security hardening, full test coverage and launch readiness | 45% | In progress — guest-order RPC lockdown, database-backed rate limiting, and server-verified Turnstile challenge implemented on the feature branch; migration and staging SQL verification pending; latest code CI passed lint, type-check, unit tests and production build |
| 10 | Stripe / online payments | Optional | Not started; requires owner approval and payment-provider setup |

**What remains before launch**

1. Complete guest-checkout abuse protection. The feature branch now routes order creation through a server-only service-role client, revokes direct anon/authenticated RPC execution, and adds atomic database-backed limits (10 per IP / 15 minutes; 3 per normalized phone / 24 hours). Migration 0010 must be reviewed and applied before this protection is active; configure the Cloudflare Turnstile site key and secret in the hosting environment, then test the challenge on the deployed preview.
2. Finish staff authorization and checkout browser/E2E tests in a safe staging environment.
3. Review and merge PR #15 (Phase 6), then PR #16 (Phase 7); both are currently draft/open and must be reviewed in dependency order.
4. Enable Supabase leaked-password protection if available on the project's plan. Add and verify Turnstile site/secret keys before enabling public checkout.
5. Finish security, accessibility, responsive and regression checks; verify the production Render deployment separately.
6. Confirm store operations and real-world fulfillment settings before accepting customer orders. Delivery remains disabled in the current live ordering configuration.
7. Produce the owner training video after the workflows are verified in a safe demo environment.

**Progress rules:** A phase is only marked complete when its implementation and acceptance checks are verified. A merged PR does not by itself prove a successful production deployment. Percentages are estimates and should be updated whenever phase scope changes or new work is verified.

**Current development PRs**
- [PR #15 — Guest cart and Click & Collect checkout](https://github.com/mati-tech/nova_store/pull/15)
- [PR #16 — Staff order queue and status management](https://github.com/mati-tech/nova_store/pull/16)
- [PR #17 — Phase 9 guest checkout security hardening](https://github.com/mati-tech/nova_store/pull/17)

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
