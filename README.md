# Nova Market

A grocery store web app (website **and** installable PWA, one codebase) for **Nova Market** — an oriental / halal supermarket in Schiltigheim, France.

Customers browse products, search, fill a cart and order for **Click & Collect** or **delivery**. Staff manage orders in real time, plus products, stock and settings, from an **admin dashboard**. Everything the owner may want to change (name, logo, hours, ordering rules, colors, banners) is editable from the admin and stored in the database — nothing brand-specific is hard-coded.

- **Language:** French (single language).
- **Reference / inspiration:** taza-supermarche.fr

## Tech stack

- [Next.js](https://nextjs.org) 15 (App Router) + TypeScript (`strict`)
- Tailwind CSS + shadcn/ui components
- Supabase — Postgres, Auth, Storage, Realtime (`@supabase/ssr`)
- Zod (validation) + React Hook Form (forms)
- Serwist (PWA service worker — Phase 8)
- Stripe (online payments — Phase 10, optional)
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
`SUPABASE_SERVICE_ROLE_KEY`). Email and Stripe keys are only needed from the
phases that use them.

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
(Added in Phase 1.)

## Deployment (Render)

The app is deployed as a Render Web Service built from this repo. The three
Supabase env vars (plus `NEXT_PUBLIC_SITE_URL`) are set in the Render service.
Build command: `pnpm install && pnpm build`. Start command: `pnpm start`.
(Wired up at the end of Phase 0 / start of Phase 2.)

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
  seed.sql
tests/
  unit/           # Vitest
  e2e/            # Playwright
docs/
  DECISIONS.md    # notable decisions + assumptions
```

## Build phases

Built in phases (see `docs/DECISIONS.md` for status): scaffold → database →
auth & setup wizard → admin settings → catalog admin → storefront → cart &
checkout → realtime admin orders → PWA → Stripe (optional) → hardening.


## Project documentation and AI agent workflow

Use these documents as the project's source of guidance. Each has a distinct responsibility; do not let them become competing or duplicated specifications.

| Document | Responsibility | When to update |
| --- | --- | --- |
| `README.md` | Developer-facing project overview: what Nova Market is, stack, setup, scripts, environment variables, deployment, and links to project guidance. | When setup, dependencies, scripts, architecture overview, deployment, or actual project status changes. |
| `docs/DECISIONS.md` | Record of approved technical and business decisions, assumptions, their rationale, and unresolved owner questions. | Whenever the owner approves or changes a meaningful project decision. |
| `improvement.md` | Main implementation and code-review guide for AI coding agents: priorities, quality standards, security requirements, phased roadmap, and definition of done. | When project priorities, constraints, architecture guidance, or acceptance criteria materially change. |

### Required workflow for AI coding agents

1. Read all three documents before making substantial changes.
2. Inspect the current branch, source code, migrations, tests, and deployment configuration. Documentation describes intent; the repository determines what is actually implemented.
3. Use `improvement.md` as the main engineering and review checklist. Work in small, reviewable phases rather than rewriting the application all at once.
4. Never invent business rules. Ask the owner about unresolved decisions and record approved answers in `docs/DECISIONS.md`.
5. After implementation, update the relevant documentation so it reflects the real code. Keep the README concise and do not copy the full improvement plan into it.
6. Report files changed, migrations, security implications, tests and build results, remaining risks, and owner decisions still needed.

**Rule:** README explains how developers work with the project; DECISIONS explains why the project is designed and configured this way; improvement.md explains how an AI agent should safely improve and review it.
