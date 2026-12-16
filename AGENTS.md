# Agent Handoff — Nova Market

This file is the working handoff for the next coding agent. Read it together with `README.md` and `docs/DECISIONS.md` before making changes.

## Repository and deployment

- Repository: `mati-tech/nova_store`
- Production/deployment branch: `main`. The catalog-admin work from `phase-4-catalog-admin` has been merged into `main` (PR #5).
- Render service: `nova` at https://nova-u7yt.onrender.com. Confirm the Render service is configured to deploy `main`; do not switch it back to an old phase branch.
- Stack: Next.js 15 App Router, React 19, TypeScript strict, Tailwind, Supabase (Postgres/Auth/Storage/Realtime), pnpm 9.12.0, Render.
- Use `pnpm` (the package manager is pinned in `package.json`). Node >=20.9.

## Product context

Nova Market is a French-language grocery store website and installable PWA for an oriental/halal supermarket in Schiltigheim, France. Customers should be able to browse/search products, add items to a cart, and place Click & Collect or delivery orders. Staff manage catalog, stock, orders, and store settings in the admin dashboard. Keep customer-facing UI in French unless the owner explicitly changes this requirement.

## Current implementation state

- Public storefront exists: homepage, category pages, product detail pages, search, product prices formatted from integer cents, and branded fallback tiles for missing images.
- Auth/setup exists: login, first-run owner setup, Supabase session middleware, and staff-protected admin layout.
- Admin settings exists: store/settings/hours/closures management with owner-only server actions and audit logging.
- Catalog admin exists: staff can create/edit categories and products; slugs are generated from French names when omitted; visibility/order, euro-entered prices (stored as integer cents), descriptions, category, unit, VAT, SKU, barcode, origin, featured/halal flags and active status are supported.
- Per-store stock availability is managed through the existing `store_stock` table, with audit-log entries.
- PWA scaffolding exists (manifest, service worker, offline route, install prompt). Private/admin routes are intended to remain network-only.
- Supabase migrations are the schema source of truth; generated database types live under `lib/supabase/database.types.ts` in the current repository layout.
- Important: repository paths currently use root-level `app/`, `components/`, and `lib/` (not the older `src/app` layout described in some early docs). Trust the checked-out tree.

## Next work — recommended order

1. **Finish catalog administration**
   - Add safe product/category deletion (consider foreign keys, order-item history, stock rows, audit history; prefer archive/deactivate where hard deletion would break history).
   - Add product image upload using the existing Supabase Storage `product-images` bucket. Enforce image MIME/type and size constraints server-side; never expose the service-role key to client code.
   - Add CSV catalog import with validation, preview/error reporting, and safe partial-failure handling. Reuse existing validation and server-side authorization patterns.
2. **Implement customer cart and checkout (planned Phase 6)**
   - Support guest checkout unless existing product decisions say otherwise.
   - Recalculate all prices, stock, delivery eligibility/fees, minimum order, and totals on the server. Never trust client-submitted prices or totals.
   - Create orders through the existing database `create_order()` RPC; it is the transactional source of truth and snapshots prices into order items.
   - Support Click & Collect and delivery according to database settings/store rules.
3. **Implement realtime staff order management (planned Phase 7)**
   - Use the existing order status transition RPC/state machine; do not update statuses through arbitrary table writes.
   - Add realtime updates and staff notifications without weakening RLS.
4. **Finish hardening and end-to-end coverage**
   - Run Playwright tests with Chromium available; prior catalog-admin CI passed lint, typecheck, unit tests and production build, but browser tests were not run because Chromium was unavailable.
   - Add coverage for auth/roles, catalog CRUD, stock, checkout, order state transitions, and PWA behavior.

Do not assume these tasks are already complete. Inspect the current `main` branch and database migrations before implementation; update this handoff and `docs/DECISIONS.md` as work lands.

## Critical implementation rules

- Security boundaries are server-side. Every server action that mutates admin data must verify the current user's role. Keep Supabase RLS enabled and treat it as a second boundary.
- Never put `SUPABASE_SERVICE_ROLE_KEY` in client code or expose it in browser bundles. It is only for trusted server-side setup/admin operations that require it.
- Prices and monetary totals are integer cents in storage and calculations. Admin inputs may be euros, but validate to at most two decimal places and convert to cents.
- Recalculate order prices and totals from database records on the server. The database order RPC is authoritative.
- Preserve audit logging for staff/admin mutations.
- Avoid destructive changes to order history. Check schema foreign keys and existing RLS policies before changing tables or deleting records.
- Keep secrets out of commits, logs, screenshots, and user-facing output.
- Do not bypass login/setup or weaken admin authorization to make preview/deployment easier. The authenticated admin shell and setup/login routes were deliberately restored.
- Update `docs/DECISIONS.md` when making meaningful schema, security, product, or deployment decisions.

## Environment and deployment notes

- Required Supabase variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- `SUPABASE_SERVICE_ROLE_KEY` must be configured as a secret in Render for the first-run setup flow. The owner must add/verify this in the Render dashboard; agents cannot infer or retrieve secret values.
- Also configure `NEXT_PUBLIC_SITE_URL` to the deployed site URL.
- Render should deploy branch `main`. After pushing/merging, verify the Render deploy actually starts and succeeds; a GitHub merge alone does not prove deployment succeeded.
- Historical Render build configuration documented in `docs/DECISIONS.md` used pnpm 9.12.0. Check the live service settings before changing build/start commands.

## Local verification

Run the relevant checks before opening a PR:

```bash
pnpm install
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

For browser tests, install Chromium if the environment permits:

```bash
pnpm test:e2e:install
pnpm test:e2e
```

Report any test that could not be run; do not claim it passed. Keep changes focused, use a feature branch, and open a PR to `main` rather than pushing unreviewed work directly to production.
