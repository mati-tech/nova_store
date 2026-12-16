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
- Supabase migrations are the schema source of truth under `supabase/migrations/`; generated database types live at `src/lib/supabase/database.types.ts`.
- Application code is under `src/app/`, `src/components/`, and `src/lib/`. Trust the checked-out tree if older docs disagree.

## Next work — recommended order

1. **Finish catalog administration**
   - Product/category archive actions and product image upload have been added on `phase-4-catalog-completion` (PR #6); merge only after CI passes and review confirms the UI.
   - Still add CSV catalog import with validation, preview/error reporting, and safe handling of invalid rows. Reuse existing validation and server-side authorization patterns.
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


## Requested deliverable — Nova Market owner training video

Create a polished, practical educational video that teaches the shop owner (a non-technical user) how to operate the Nova Market platform confidently. Treat this as a required content deliverable, not merely a feature idea.

### Instructions for the video-producing AI agent

- First inspect the current checked-out application and documentation. Read `README.md`, `docs/DECISIONS.md`, this `AGENTS.md`, and the actual relevant routes, components, server actions, database schema/migrations, and admin navigation. The live code is the source of truth; do not teach features that are only planned or not implemented.
- Gather the real visual assets available in the repository and supplied project materials: the official Nova Market logo (use the exact supplied asset, preserve its aspect ratio), approved product photos, category imagery, and genuine screenshots or screen recordings of the running application. Use the actual current interface in the video. If a needed screenshot or asset is missing, capture it from a working local/staging instance or clearly flag the gap; never fabricate UI screens, data, or functionality.
- Produce a friendly, clear, step-by-step tutorial aimed at the shop owner and everyday store staff, not developers. Use French narration and on-screen labels because the customer-facing platform is French. Add accurate French subtitles/captions. Keep technical terms to a minimum and explain any that are necessary.
- Show the real admin sign-in flow, dashboard navigation, and the tasks supported by the current application. At minimum, investigate and demonstrate the following only where the feature exists and works:
  1. Opening the public store and finding the administrator login link; signing in securely.
  2. Understanding the dashboard and navigation.
  3. Finding, adding, editing, activating/deactivating, and organizing products and categories.
  4. Uploading/replacing a product photo and checking the preview; explain supported formats and size limits from the actual implementation.
  5. Updating stock availability and understanding per-store stock if exposed in the UI.
  6. Reviewing and managing orders only if order/checkout management is implemented.
  7. Updating store information, opening hours, and closures if available.
  8. Managing administrator accounts: explain who is allowed to create staff accounts, where the Administrateurs page is, and how to provide credentials safely. Do not show real passwords or personal account information.
  9. Signing out and basic account-security practices.
- For every workflow, show the exact clicks and fields, explain what to enter, save the change, and visibly confirm the result. Include common mistakes and simple recovery tips where useful. Do not imply that an action succeeded unless it is demonstrated in the current app.
- Use fictional demonstration products, prices, stock values, names, and email addresses. Never expose real customer data, real admin emails, passwords, API keys, tokens, environment variables, or private order details. Use a staging/demo database or carefully anonymized data.
- Keep the official brand identity consistent: use the supplied Nova Market logo, the site's real colors and typography, and relevant approved grocery imagery. Avoid generic stock imagery when genuine product/store assets are available. Do not distort, crop off, recolor, or recreate the logo.
- Make the result accessible and easy to follow: readable large text, deliberate cursor movement, zooms for important controls, clean transitions, balanced pacing, clear audio, subtitles, and no distracting effects. Prefer short chapters with on-screen chapter titles.
- End with a concise recap and a reminder to save changes, protect login credentials, and contact the designated owner if access is lost.

### Expected deliverables

- A polished full tutorial video in MP4 format, suitable for the shop owner to watch and share privately with staff.
- A concise chapter/timestamp list and a short quick-reference checklist for daily tasks.
- The French subtitle file in SRT format.
- A list of any features that could not be demonstrated because they are not yet implemented or the required demo data/assets were unavailable.

### Accuracy and handoff requirements

- Verify each demonstrated workflow against the current code and a working application before recording the final narration.
- Do not invent menu labels, routes, permissions, buttons, or feature behavior. If the deployed application differs from the checked-out code, call out the discrepancy and use the verified version.
- Do not deploy, change production data, create real admin users, or alter store settings as part of making the video.
- Store the source project/script and final deliverables in a clearly named folder such as `docs/training-video/` or an agreed media location. Keep large rendered video files out of Git if repository policy or size limits make that inappropriate; provide a stable owner-accessible delivery location instead.
- When complete, update this handoff with the video location, date, app version/commit recorded, and any known limitations.
