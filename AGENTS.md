# Agent Handoff — Nova Market


> **Owner-approved workflow (2026-12-16):** This repository is still in development. The owner has explicitly requested that focused, verified development commits be pushed directly to `main` so they can review each Render update. This overrides older feature-branch/PR workflow notes in this handoff until the owner changes the instruction. Keep changes incremental, preserve existing functionality, and do not perform destructive Supabase migrations, create test orders, or alter live data without explicit approval. GitHub repository default branch is verified as `main`.

This file is the working handoff for the next coding agent. Read it together with `README.md` and `docs/DECISIONS.md` before making changes.

## Repository and deployment

- Repository: `mati-tech/nova_store`
- Production/deployment branch: `main`. The catalog-admin work from `phase-4-catalog-admin` has been merged into `main` (PR #5).
- Render service: `nova` at https://nova-u7yt.onrender.com. Confirm the Render service is configured to deploy `main`; do not switch it back to an old phase branch.
- Stack: Next.js 15 App Router, React 19, TypeScript strict, Tailwind, Supabase (Postgres/Auth/Storage/Realtime), pnpm 9.12.0, Render.
- Use `pnpm` (the package manager is pinned in `package.json`). Node >=20.9.

## Product context

Nova Market is a French-language grocery store website and installable PWA for an oriental/halal supermarket in Schiltigheim, France. Customers browse/search products and use guest checkout (no customer account) for Click & Collect. Delivery is currently disabled in the live ordering configuration and must not be advertised as available until explicitly enabled and verified. Staff manage catalog, stock, orders, and store settings in the admin dashboard. Keep customer-facing UI in French unless the owner explicitly changes this requirement.

## Current implementation state

- Public storefront exists: homepage, category pages, product detail pages, search, product prices formatted from integer cents, and branded fallback tiles for missing images.
- Authentication: login, Supabase session middleware, and staff-protected admin layout exist. Public self-service setup/registration is disabled: `/setup` redirects to `/login`; administrators are provisioned through the existing owner-controlled team flow or Supabase.
- Admin settings exists: store/settings/hours/closures management with owner-only server actions and audit logging.
- Catalog admin exists: staff can create/edit categories and products; slugs are generated from French names when omitted; visibility/order, euro-entered prices (stored as integer cents), descriptions, category, unit, VAT, SKU, barcode, origin, featured/halal flags and active status are supported.
- Per-store stock availability is managed through the existing `store_stock` table, with audit-log entries.
- PWA scaffolding exists (manifest, service worker, offline route, install prompt). Private/admin routes are intended to remain network-only.
- Supabase migrations are the schema source of truth under `supabase/migrations/`; generated database types live at `src/lib/supabase/database.types.ts`.
- Application code is under `src/app/`, `src/components/`, and `src/lib/`. Trust the checked-out tree if older docs disagree.

## Next work — current priority (verified 2026-12-16)

1. **Complete staff order operations.** The current order queue supports status filters and staff-validated transitions. The current increment adds a compact queue and a dedicated order detail page with customer contact, pickup slot, item snapshots, totals, and status history. Added order search by order number/name/phone, 20-item pagination, staff-only internal notes, and an audit trail for note revisions. Next: authorized browser verification of order list/details and status/note actions without creating test orders.
2. **Verify customer checkout end-to-end without submitting an order.** Inspect cart hydration, product add-to-cart, checkout form validation, Turnstile, and confirmation routing. Do not create a real order.
3. **Re-check rollout configuration.** Migration 0010 is applied and verified. Confirm current Render Turnstile site/secret configuration before enabling public checkout; keep checkout fail-closed when either is absent.
4. **Inventory and fulfillment correctness.** Review stock reservation/deduction timing and slot capacity behavior. Do not invent business policy or change delivery/payment availability; pickup-only and pay-at-store remain the approved configuration.
5. **Phase 9 hardening.** Review Supabase security/performance findings, backups, privacy/retention, monitoring, and responsive/accessibility behavior before any production-readiness claim.

No test orders have been created. Preserve all existing order/customer/product data. Verify CI and Render independently after each push.

## Critical implementation rules

- Security boundaries are server-side. Every server action that mutates admin data must verify the current user's role. Keep Supabase RLS enabled and treat it as a second boundary.
- Never put `SUPABASE_SERVICE_ROLE_KEY` in client code or expose it in browser bundles. It is only for trusted server-side setup/admin operations that require it.
- Prices and monetary totals are integer cents in storage and calculations. Admin inputs may be euros, but validate to at most two decimal places and convert to cents.
- Recalculate order prices and totals from database records on the server. The database order RPC is authoritative.
- Preserve audit logging for staff/admin mutations.
- Avoid destructive changes to order history. Check schema foreign keys and existing RLS policies before changing tables or deleting records.
- Keep secrets out of commits, logs, screenshots, and user-facing output.
- Do not bypass login or weaken admin authorization to make preview/deployment easier. Public `/setup` is intentionally disabled; do not restore public self-service registration without an explicit product/security decision.
- Update `docs/DECISIONS.md` when making meaningful schema, security, product, or deployment decisions.

## Environment and deployment notes

- Required Supabase variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`.
- `SUPABASE_SERVICE_ROLE_KEY` is required only for trusted server-side admin operations that use the Supabase Auth Admin API (such as staff account provisioning). Keep it secret; the owner must configure/verify it in Render.
- Also configure `NEXT_PUBLIC_SITE_URL` to the deployed site URL.
- Guest checkout additionally requires `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (public) and `TURNSTILE_SECRET_KEY` (server-only). Checkout intentionally fails closed if the Turnstile configuration is missing.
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

Report any test that could not be run; do not claim it passed. Keep changes focused and commit directly to `main` as the owner requested while the application remains in development. Verify CI and Render after each meaningful push.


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


---

## Mandatory agent progress and commit handoff protocol

**This section is mandatory for every coding agent and every phase.** `AGENTS.md` is the canonical, continuously maintained handoff for the project.

### Before starting any task
1. Read this file, `README.md`, `docs/DECISIONS.md`, and inspect the current `main` branch and relevant implementation.
2. Reconcile this handoff with the actual code, migrations, tests, and deployment state. If anything here is stale or contradictory, verify the repository and correct the handoff as part of your work.
3. Identify the current phase, the requested task, dependencies, and acceptance criteria before changing code.

### Required update on every application/configuration commit
For **each commit that changes application code, configuration, migrations, tests, infrastructure, or user-facing assets**, update this `AGENTS.md` in that same commit. Do not wait until the end of a phase, and do not leave progress notes only in a PR description or chat.

Each update must:
- Refresh the **Current project snapshot** below: current phase, what is complete/in progress/not started, and the next recommended task.
- Add a dated entry to **Progress and change log**, identifying the commit (or the commit being created), phase, concise summary, changed files/areas, behavior or schema changes, verification actually run and its result, and remaining risks or follow-up work.
- Update **Next agent handoff** with concrete, ordered tasks and relevant files/routes/migrations or dependencies.
- Record meaningful architectural, security, database, product, or deployment decisions in `docs/DECISIONS.md` as well.
- Preserve earlier log entries. Never erase or rewrite history to make incomplete work look complete.

If the commit is documentation-only, update this handoff as appropriate; do not create noisy duplicate log entries for edits that merely correct typos. If work is split into multiple commits, every commit must carry its own accurate handoff update. A commit must not claim tests, deployment, uploads, or runtime behavior that were not actually verified.

### Direct-to-main commits and phase completion
- The owner has explicitly requested incremental commits directly to `main` while Nova Market remains under development. Follow this workflow unless the owner changes it.
- Every application/configuration/migration/test commit must include the updated `AGENTS.md`; meaningful decisions must also update `docs/DECISIONS.md`.
- At phase boundaries, add a clear phase summary: delivered scope, acceptance criteria met/not met, test/deployment status, known gaps, and the next phase.
- A successful GitHub CI run or Render deployment is not proof of browser-level acceptance or production readiness.
- If an agent cannot update this file, it must stop before declaring the task complete and explain the blocker.

## Current project snapshot — verified handoff (2026-12-16)

This snapshot supersedes older progress statements elsewhere in this document where they conflict. Always re-check `main` before relying on it.

### Repository state and completed work
- Repository: `mati-tech/nova_store`; production branch: `main`.
- Stack and product context are described above. Keep customer-facing content in French.
- Catalog/admin foundations and product image uploader were merged in earlier work (PR #6). The uploader supports JPEG, PNG, WebP, and AVIF with a 5 MB limit, previews selected images, and updates product image URLs through the server action.
- Public self-service setup/registration was removed (PR #8): `/setup` redirects to `/login`; public visitors cannot register administrator accounts through the setup wizard.
- Admin account management and the storefront administrator-login link were added in PR #9. Re-verify the actual current routes, role checks, server-side account creation, and UI before extending them.
- Official NOVA MARKET logo/branding changes were merged in PR #10. Use the exact repository logo asset; do not recreate or distort it.
- The owner training-video brief was added to this file in PR #11. The actual training video has **not** been produced.
- PR links: #6 https://github.com/mati-tech/nova_store/pull/6; #8 https://github.com/mati-tech/nova_store/pull/8; #9 https://github.com/mati-tech/nova_store/pull/9; #10 https://github.com/mati-tech/nova_store/pull/10; #11 https://github.com/mati-tech/nova_store/pull/11.

### Current known gaps — do not assume complete
- Product image archive contains 108 candidate images, but some are incorrect or unrelated matches. Do not bulk-attach unreviewed images.
- The latest known database check found 49 active products and no product image URLs. Re-check the database before acting; no claim that archive images have been uploaded to Supabase Storage is authorized by this handoff.
- Customer cart/checkout and full order management were previously identified as unfinished/placeholders. Inspect the current code before planning or claiming progress.
- PWA scaffolding exists, but production behavior and offline/admin boundaries still require verification.
- The PR #8, #9, #10 and #11 merges are known from the project handoff; CI and live Render deployment must be checked independently. Do not imply the latest `main` is deployed until verified.

### Current phase and recommended sequence
Use the actual code and acceptance criteria to confirm phase labels; do not treat phase numbers as proof of completion.

1. **Catalogue completion:** review product data and candidate images, match only exact/credible products, upload approved images to Supabase Storage using a supported method, and verify resulting public URLs in the storefront. Add safe CSV import only if still needed after inspection.
2. **Customer ordering (next major feature):** cart and checkout, with server-authoritative prices, stock, delivery rules/fees, minimum order, and totals. Use the existing transactional `create_order()` RPC and order-item price snapshots if confirmed in the current migrations.
3. **Staff order operations:** implement/review order queue, valid status transitions, realtime updates/notifications, and role/RLS protections using the existing database state machine if present.
4. **Store operations and launch configuration:** verify opening hours, closures, delivery zones/fees, collection options, minimum order, and payment-at-store behavior against actual requirements.
5. **Hardening and launch:** automated unit/integration/e2e coverage, accessibility and responsive checks, security review, production build, and a verified Render deployment.
6. **Optional online payments:** only after the owner confirms the required payment flow and provider.
7. **Owner training video:** produce only after the workflows being taught are implemented and verified in a safe demo environment.

### Next agent handoff
- First inspect the current `main` tree and Supabase migrations; reconcile stale statements earlier in this file (notably first-run public setup and any claim that catalog image upload remains unimplemented).
- Verify deployment and CI status independently; report merge, checks, and production deployment as separate facts.
- For the next product-catalogue task, inspect the actual 108-image archive and product records, produce a reviewed product-to-image manifest, reject ambiguous/mismatched photos, then determine a supported Storage upload path. Do not modify production product image URLs until matches are approved and uploads are verified.
- After each implementation commit, update this file and `docs/DECISIONS.md` where a meaningful decision was made, following the mandatory protocol above.


## Verified state refresh — Phase 6 kickoff (2026-12-16)

This section records a fresh inspection after PR #12. It supersedes conflicting older progress notes above; preserve the historical entries but do not rely on stale claims.

### Repository and CI
- `main` currently points to `5a9d8ba4512a96c03bcd0ec7b20b2053dff6d05a` (PR #12 merge).
- GitHub Actions CI run #95 for that exact `main` commit completed successfully. This confirms the configured CI workflow only; it does not prove a Render deployment.
- Render production deployment was not verified during this inspection.

### Catalogue and images
- The live `public.products` table currently contains 49 products; the latest query found one non-null `image_url` and 48 null `image_url` values. Recheck before any future bulk operation.
- Apify dataset `Qg6SrKKXgRQyoVGuO` remains readable and contains 113 candidate result records. A sample review showed unsuitable matches (including recipe imagery for packaged products and generic/unrelated Red Bull imagery). Do not upload or attach these without per-product visual and source/licensing review.
- The historical actor run ID could not be resolved in the connected Apify account during this inspection. The dataset itself was accessible.
- No Supabase Storage binary-upload action was exposed by the currently connected tools during this inspection. Do not claim files were uploaded. The existing admin product image uploader remains the supported manual in-app route.

### Customer ordering — verified starting point
- No customer `/cart` or `/checkout` route exists in the current `src/app` tree. The storefront header still displays “Panier bientôt”, and product detail pages state that online ordering is not yet available.
- `src/app/admin/orders/page.tsx` is still a placeholder (“Bientôt disponible”).
- Migrations `0003_orders.sql` and `0004_functions.sql` already define orders/order_items and the transactional `create_order()` RPC. It recalculates product prices, checks active products and out-of-stock flags, applies delivery-zone fee/minimum rules, and snapshots item names/prices. Review and harden its store/fulfillment/slot validation before exposing checkout; do not trust browser totals.
- Live ordering setting currently has `pickup_enabled: true`, `delivery_enabled: false`, 60-minute lead time, 30-minute slot length, and 8 orders per slot. The live store row has pickup and delivery offers enabled, but there are no active delivery zones. Treat delivery as unavailable until settings and zones are explicitly configured and verified.
- Store hours currently show Monday–Saturday 09:00–20:00 and Sunday closed. Recheck live settings before deriving available pickup slots.
- Phase 6 should begin with a guest-friendly cart and Click & Collect checkout using pay-at-store only. Keep delivery and online payment disabled until their operational rules/providers are confirmed. Ensure the database enforces slot capacity and store/fulfillment eligibility transactionally before accepting orders.

### Next agent handoff — ordered tasks
1. Inspect `src/lib/storefront/queries.ts`, root layout, auth/server-client patterns, all relevant migrations and current RLS policies before implementation.
2. Implement a persistent client cart and accessible add/remove/quantity controls; preserve selected store context and show accurate server-derived product names/prices on checkout.
3. Implement a server-validated pickup checkout that calls `create_order()` only; use guest checkout and `pay_at_store`, and never accept client-supplied prices or totals.
4. Before enabling slot selection, harden the RPC in a new migration to validate active store, pickup eligibility, opening hours/closures, lead time and max orders per slot under concurrency. Keep delivery disabled while no active delivery zones exist.
5. Add confirmation page using order number and an appropriately protected public token; avoid exposing customer data through guessable identifiers.
6. Add tests for cart math/state, checkout validation, RPC failure mapping, slot capacity/concurrency and RLS. Update this file and `docs/DECISIONS.md` in every implementation commit.
7. Build staff order operations only after customer order creation is verified; the current admin orders page is a placeholder.


## Phase 6 implementation progress — 2026-12-16

- PR #13 (documentation handoff) was merged to `main` as `e751fb6f410a90a6fea668f1792c8f1b4d1e7d8e`; its pull-request CI run #98 passed. This does not verify Render deployment.
- Phase 6 branch: `phase-6-click-collect`, based on that merge.
- Live database review confirmed the existing `create_order()` function did not enforce store activity, fulfillment/payment settings, opening hours, closures, lead time, slot alignment, or concurrent slot capacity. The live store has pickup enabled in ordering settings, delivery disabled, 60-minute lead time, 30-minute slots, and capacity 8. Store hours are Mon–Sat 09:00–20:00, Sunday closed.
- First implementation slice adds `supabase/migrations/0007_harden_create_order.sql`: server-side eligibility checks, pay-at-store-only, store-hour/closure/lead-time/slot checks, serialized capacity validation via a store-row lock, product-active/quantity checks, and server-side price calculation. This migration is committed for review only; it has **not** been applied to the live database. No customer checkout UI is implemented yet.
- Verification: inspected live schema, RLS policies, current function definition, store settings/hours, and GitHub CI run #98. No SQL execution test, application test, or deployment has been run for this migration.

### Next agent handoff — Phase 6
1. Review and test migration `0007_harden_create_order.sql` against a disposable Supabase branch/database before applying it to production. In particular test DST/timezone slots, closures, slot capacity under concurrent calls, malformed JSON, quantity bounds, and order rollback.
2. Build the guest cart with persisted state, store context, accessible quantity controls, and checkout form; add `/cart`, `/checkout`, and protected confirmation handling.
3. Add a server action that validates contact fields and calls only `create_order()`; force `pickup` + `pay_at_store` in server code and never accept browser prices/totals.
4. Implement server-derived pickup slot availability from the same hours, closures, lead-time and capacity rules; the RPC remains the final authority.
5. Add unit/integration/e2e tests, update generated Supabase types only if signatures change, and keep the admin order queue as a separate follow-on.
6. Include this handoff in every implementation commit, update `docs/DECISIONS.md`, and verify CI and Render separately.


## Phase 6 implementation update — customer checkout (2026-12-16)

- **Branch:** `phase-6-customer-checkout`, based on merged PR #14 / commit `0998dbe7a01543a03125c3323cbb26720bf8be74`.
- **Scope in progress:** guest cart, product add-to-cart controls, checkout form, pickup slot generation from live store hours/closures/settings, transactional `create_order()` submission, and order confirmation page.
- **Database:** migration `0007_harden_create_order` is recorded as applied in Supabase project `nova`. Existing data was preserved. No test order was created.
- **Live checkout constraints:** pickup is enabled; delivery is globally disabled; pay-at-store only. Known opening hours are Monday–Saturday 09:00–20:00, Sunday closed, Europe/Paris timezone, 60-minute lead time and 30-minute slots. Re-check live settings before opening orders.
- **Security design:** cart prices are display-only; checkout submits product IDs and quantities. The database RPC is authoritative for prices, stock, slot eligibility and capacity. The form never accepts client-supplied totals.
- **Verification:** GitHub Actions run #108 passed dependency installation, ESLint, TypeScript, the existing unit-test suite, and production build. No local run, checkout-specific unit/E2E coverage, browser test, live order test, or Render deployment has been run. Do not mark production-ready until those are addressed.

### Next agent handoff — Phase 6
1. Review cart persistence, checkout server action, timezone conversion and accessibility/quantity edge cases.
2. Verify malformed IDs/quantities, stale store IDs and unavailable slots are rejected; verify cart clears only after successful order confirmation.
3. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build`; add cart/checkout unit and E2E coverage. Do not create a real order in the connected database without explicit test authorization.
4. Check GitHub Actions for the feature branch, fix failures, then open a PR to `main`. Do not merge or deploy without review.
5. Keep delivery disabled and online payments out of scope until delivery zones/rules and payment provider are confirmed.


- **CI follow-up (2026-12-16):** First push run #105 failed during ESLint only (prefer-const in checkout slot array and unescaped apostrophes in two French text nodes). These lint findings are being corrected in the next commit; typecheck, unit tests and build were skipped by the workflow and remain unverified.

- **CI follow-up #106 (2026-12-16):** ESLint passed. TypeScript found two RPC argument nullability mismatches (generated function types require strings) and four possibly-undefined time components. These are being corrected; unit tests and build were skipped and remain pending.


## Phase 6 checkout hardening follow-up (2026-12-16)

- Extracted timezone-safe pickup date conversion into `src/lib/storefront/pickup-time.ts`. Non-existent spring-forward local times are rejected; repeated autumn times resolve consistently to the earlier occurrence.
- Added strict server-side UUID, UTC timestamp, numeric quantity and precision validation in `src/lib/checkout-validation.ts`. Duplicate product IDs are combined before the database RPC call.
- Added unit coverage for DST transitions, invalid calendar values, malformed cart input, precision limits and duplicate lines. Run CI before treating this follow-up as verified.
- Supabase migration `0007_harden_create_order` was rechecked in project `nova` and is present in migration history. No test order was created.


## Phase 6 hardening verification update (2026-12-16)

- **Current branch head:** `a01c8210cfc58b649c3a9c463d2794306067890a` on `phase-6-customer-checkout`.
- Added automated unit coverage for Paris timezone conversion across winter/summer and DST gaps/overlaps, strict UUID/UTC timestamp/email validation, quantity precision, duplicate cart lines and quantity limits.
- GitHub Actions push run #49784979355 and PR run #49784988357 passed: dependency install, ESLint, TypeScript, unit tests and production build.
- No Playwright/browser checkout run, real Supabase order, rate-limiting implementation, or Render deployment has been completed. Do not treat checkout as launch-ready.
- Reconfirmed Supabase migration `0007_harden_create_order` exists in project `nova` migration history; no order was created.
- Supabase security advisor still reports SECURITY DEFINER RPC exposure warnings (including the intended public `create_order`, staff-guarded status/role helpers) and disabled leaked-password protection. Review function grants/guards and enable password protection before public launch; add order abuse/rate limiting before opening checkout.


## Phase 7 implementation update — staff order management (2026-12-16)

- **Branch:** `phase-7-staff-orders`, stacked on Phase 6 checkout branch `phase-6-customer-checkout` at `79dc87c297cb4c3e0c7d77d5a70c721d2facc9c5`.
- Replaced the admin orders placeholder with a staff-only queue showing customer/contact details, pickup/delivery slot, line items, payment summary and status filters.
- Status updates are submitted through a server action that independently verifies staff role and calls the existing `change_order_status()` RPC. The database remains authoritative for allowed transitions.
- The UI only offers transitions defined by the database state machine; terminal statuses have no further actions. No order data was created or modified during implementation.
- Next: verify typecheck/CI, add server-action/UI tests if practical, and review order queue pagination and error states. This PR must target Phase 6 until PR #15 is merged; do not merge/deploy without review.


## Phase 7 security hardening update — 2026-12-16

This entry supersedes the earlier Phase 7 handoff above where the security status differs. It records work completed on the `phase-7-staff-orders` branch and the live Supabase project `nova`.

### Completed in this security slice

- Added `supabase/migrations/0008_restrict_change_order_status.sql`:
  - Revoked execution of `public.change_order_status(uuid, order_status)` from `PUBLIC` and `anon`.
  - Granted execution to `authenticated`; the function retains its internal staff authorization guard.
- Added `supabase/migrations/0009_move_rls_helpers_to_private.sql`:
  - Created a non-public `private` schema and moved the RLS helper implementations to `private.current_user_role()`, `private.is_owner()`, and `private.is_staff()`.
  - Updated all 23 RLS policies to use the private helpers.
  - Updated `public.change_order_status()` to use `private.is_staff()`.
  - Revoked execution of the old `public.*` helper RPCs from `PUBLIC`, `anon`, and `authenticated`.
- Both migrations 0008 and 0009 were applied to the live Supabase project `nova`; migration history was checked.
- Live privilege checks confirmed anonymous callers cannot execute the public helper functions or `change_order_status()`; authenticated callers can execute the status RPC. Anonymous callers retain schema usage and execution rights for the private helper functions required by RLS policy evaluation.
- Anonymous RLS smoke test returned `private.is_staff() = false` and preserved public catalog access (49 active products visible).
- Updated PR #16 description with the migrations and verification notes. PR #16 remains draft/open and targets `phase-6-customer-checkout`; merge Phase 6 first.
- CI run #49788247759 passed on the recorded PR #16 head `56c6e9952c5fdd4db22b920639a9a710d10765c9`.

### Not completed / remaining risks

- No authenticated staff browser/session test or Playwright E2E test has been performed. The staff authorization path still needs verification in a safe staging session.
- Guest `create_order()` remains callable by `anon` for guest checkout. This is intentional for the current design but has no robust abuse/rate limiting yet. A Turnstile check in the Next.js action alone would not prevent direct anonymous RPC calls; close that bypass before relying on CAPTCHA (for example, revoke direct anon RPC execution and route order creation through a trusted server/Edge Function that verifies the challenge and enforces durable limits).
- Supabase leaked-password protection remains disabled and must be enabled in the Auth dashboard if supported by the project's plan.
- The security advisor may still flag intentional SECURITY DEFINER order/status RPCs. Review each warning against actual grants and internal authorization rather than broadly removing required execution.
- No orders or other business records were modified. No Render deployment was triggered or verified.

### Progress and change log

- **2026-12-16 — Phase 7 security hardening:** migrations 0008 and 0009 added to `supabase/migrations/` and applied to live Supabase project `nova`; RLS helper exposure reduced and staff status RPC grants narrowed. Verification: migration history, role privilege checks, anonymous RLS/catalog smoke test, and GitHub Actions run #49788247759 passed. No staff-session E2E, abuse protection, leaked-password setting change, or deployment was performed. Remaining work: close the guest RPC abuse path, enable leaked-password protection, and run staff authorization/browser tests.

### Next agent handoff — ordered security tasks

1. Inspect the current checkout server action and `create_order()` grants/function before changing the guest-order trust boundary.
2. Design and implement anti-abuse enforcement that cannot be bypassed by calling the anonymous RPC directly. Do not rely on a CAPTCHA enforced only in the Next.js UI/server action while `anon` can still call the RPC.
3. Add durable rate-limit storage/enforcement using the actual visitor IP at a trusted ingress (avoid limiting on Render's shared outbound IP), plus server-side challenge verification if using Cloudflare Turnstile. Keep all secrets server-side.
4. Enable Supabase Auth leaked-password protection in project settings if available; record whether the plan supports it and verify the resulting setting.
5. Run authenticated staff authorization tests and checkout/order security tests in a safe staging environment. Do not create real orders or deploy without explicit authorization.
6. Keep `AGENTS.md` updated in every implementation commit and update `docs/DECISIONS.md` for meaningful security/design decisions.


## README project progress tracker update — 2026-12-16

- Updated `README.md` with a visible all-phase progress bar, a Phase 0–10 table, current PR links, and a prioritized remaining-before-launch checklist.
- The displayed 75% is explicitly labeled an estimate of core application build progress, not production readiness; optional Stripe/online payments are excluded. Individual phase estimates and outstanding verification work are shown so the owner can see what remains.
- README update commit: `ad1f973f4ca9bc6a18b0020870c7e75460abc8b0`.
- Verified the updated README content on `phase-7-staff-orders`. This was documentation-only; no application code, database, orders, or deployment were changed.
- Keep the README tracker synchronized whenever phase scope/status changes. Revisit the estimates after Phase 6/7 review and E2E verification, security hardening, and deployment checks.


## Phase 9 — Guest checkout abuse protection (2026-12-16)

### Implemented on `phase-9-security-hardening`

- Inspected the actual guest checkout server action and live Supabase security findings. The action previously called `public.create_order()` through the anonymous server client, and the live advisor confirmed anonymous and authenticated execution of that SECURITY DEFINER RPC.
- Added migration `supabase/migrations/0010_checkout_abuse_protection.sql`:
  - Creates private `private.checkout_rate_limits` storage with HMAC-only keys and a seven-day cleanup window.
  - Adds an atomic, concurrency-safe `public.consume_checkout_rate_limit()` function. Only `service_role` can execute it; the backing table is not accessible to API roles.
  - Revokes direct `create_order()` execution from `PUBLIC`, `anon`, and `authenticated`; grants it only to `service_role`.
- Updated `src/app/checkout/actions.ts` to validate phone digits, read the first `x-forwarded-for` IP (Render documents this as the originating client IP), HMAC the IP and normalized phone using the server-only service-role secret, consume both database counters, then call `create_order()` through `createAdminClient()`.
- Limits implemented: 10 checkout attempts per IP per 15 minutes and 3 per normalized phone per 24 hours. Limits are atomic and shared across Render instances; missing production IP metadata or rate-limit DB errors fail closed.
- Added `src/lib/orders/checkout-rate-limit.ts`, generated-type declaration for the new RPC, and unit tests covering trusted ingress parsing, fail-closed behavior, HMAC domain separation, and phone normalization.
- No raw IP or phone number is persisted in the rate-limit table. The HMAC secret is the server-only Supabase service-role key; rotating that key resets active rate-limit buckets.
- Supabase migrations 0010 has **not** been applied to the live database. Until migration 0010 is reviewed and applied, direct anonymous RPC access remains possible in the live project. No orders were created/changed and no deployment was performed.

### Remaining Phase 9 security work

- Add server-side Cloudflare Turnstile verification and client widget before public launch; rate limiting is a baseline control, not a complete bot defense. Configure the site key in the browser and the secret only in server-side environment variables.
- Apply migration 0010 only after review, then verify grants as `anon`, `authenticated`, and `service_role`; verify both rate-limit windows with controlled database tests that do not create orders.
- Enable Supabase leaked-password protection if supported by the project plan.
- Run staff-session authorization and checkout E2E tests in a safe staging environment. Do not create real orders or deploy without explicit authorization.
- Update the README progress tracker as the implementation and verification gates are completed.


### Phase 9 Turnstile implementation follow-up — 2026-12-16

- Added `src/components/storefront/turnstile-field.tsx` with explicit Cloudflare Turnstile rendering and a hidden `cf-turnstile-response` form field. The widget action is `guest_checkout`; users can refresh a one-time token before retrying.
- The checkout page passes only `NEXT_PUBLIC_TURNSTILE_SITE_KEY` to the client component. The server action reads `TURNSTILE_SECRET_KEY` only on the server and calls Cloudflare Siteverify with the token and trusted client IP, with an eight-second timeout and no-store behavior.
- Production accepts the token only when Siteverify reports success and both the hostname matches `NEXT_PUBLIC_SITE_URL` and the action matches `guest_checkout`. Development still requires Siteverify success but skips the production hostname/action comparison to support Cloudflare's documented test credentials.
- Checkout is not rendered when the public site key is absent; the server action also fails closed if the secret or token is absent. Add both values in Render environment settings before preview checkout testing. Never expose `TURNSTILE_SECRET_KEY` as a `NEXT_PUBLIC_*` variable.
- Added the two variables to `.env.example` and a unit test for the submitted token field. Cloudflare's official docs require Siteverify; the client widget alone is not protection.
- Updated README progress estimate to 78% overall and Phase 9 to 45%. These remain estimates; the migration and full CI/staging verification are still pending.


### Phase 9 SQL verification script — 2026-12-16

- Added `supabase/tests/0010_checkout_abuse_protection.sql`, a transaction-safe manual verification script. It asserts that `anon` and `authenticated` cannot execute `create_order()` or the rate-limit RPC, `service_role` can execute both, API roles cannot read the private rate-limit table, and the database rate limiter allows the first two attempts and blocks the third. The script ends with `ROLLBACK` and creates no orders.
- The script has not been run because migration 0010 has not been applied to a staging database. Do not run it against the live project until the migration is reviewed and a safe staging target is available.
- Migration 0010 SQL was manually re-read and corrected after an initial malformed edit; the current branch file is complete. Require the latest CI run and a staging SQL run before marking this slice verified.


### Phase 9 rate-limit ordering review — 2026-12-16

- Adjusted the checkout sequence so the IP counter is consumed before Siteverify (10 per IP / 15 minutes), but the phone counter is consumed only after a successful Turnstile response (3 per normalized phone / 24 hours).
- Reason: an attacker should not be able to lock a customer's phone number out of checkout simply by submitting repeated invalid CAPTCHA tokens while naming that phone number.
- The rate-limit counters remain atomic, shared across app instances, and fail closed on database errors. This change is covered by the latest branch CI run; no live migration was applied.


### Phase 9 progress tracker correction — 2026-12-16

- Corrected the README progress note to refer to the current 78% estimate (the older 75% wording was stale).
- The latest checkout implementation changes have a fresh CI run in progress. Migration 0010 and the transaction-safe SQL verification script remain unexecuted because no staging database branch has been provisioned; production was intentionally left untouched.
- The Phase 9 SQL test file is `supabase/tests/0010_checkout_abuse_protection.sql`. It checks the role grants and rate-limit behavior in a rollback transaction without creating orders.


### Phase 9 CI result — 2026-12-16

- Latest CI run on the current checkout code passed all workflow stages: dependency install, lint, type check, unit tests, and production build. The code changes in the rate-limit ordering refinement are included in this run.
- CI passing does not validate migration 0010 against Postgres. The migration and rollback-only SQL verification script still require a safe staging database before rollout. The live project remains unchanged.


---

## Authoritative project status refresh — 2026-12-16 (after PRs #15–#17 merged)

This section is the current handoff and supersedes older statements above that describe Phases 6, 7, or 9 as planned, open, or not implemented. Historical entries are retained for audit context.

### Main branch and merged implementation

- Repository: `mati-tech/nova_store`; production branch: `main`.
- Verified `main` HEAD at refresh: `c5621464d08deb63765cd27ca4ef196ada2bd6f1`.
- PR #15 (Phase 6 guest cart and Click & Collect checkout) merged with merge commit `e71c2b7d05826f285b5947b56e25d9581ea8c1e1`.
- PR #16 (Phase 7 staff order queue/status management) merged with merge commit `5e741faee3ad155804243f15922794db7ae5d9e2`.
- PR #17 (Phase 9 checkout abuse protection and Turnstile application code) merged with merge commit `c5621464d08deb63765cd27ca4ef196ada2bd6f1`.
- Merges used merge commits; feature commits were preserved. Merged PRs are not evidence of successful Render deployment.

### Customer journey — implemented design, not yet launch-verified

- Customers do **not** create accounts or sign in. The ordering journey is guest-only.
- Product browsing and add-to-cart are implemented. Cart state is stored in browser `localStorage` under `nova-cart`.
- Basket route: `/cart`. It shows items, quantity controls, remove controls, and an estimated total. “Continuer” navigates to `/checkout`.
- Checkout route: `/checkout`. It asks for customer name and phone (required), email and note (optional), and a pickup slot. Payment is at the store; there is no online payment in this flow.
- Checkout requires a configured Cloudflare Turnstile site key in the browser and a server-side secret. Missing public site key intentionally prevents checkout rendering; server verification also fails closed.
- The server action sends product IDs and quantities only. Database `create_order()` is intended to remain authoritative for prices, stock, slot rules/capacity and order snapshots.
- Success redirects to `/order-confirmation?number=...`; that page displays the order number and clears the browser cart. It does not currently establish a customer account or provide a customer order-history portal.
- Staff use the admin order queue to review orders and update permitted statuses.
- Live ordering configuration previously checked: Click & Collect enabled; delivery disabled; payment at store. Re-check before launch.

### Owner-reported issue — OPEN, NOT YET REPRODUCED OR FIXED

The owner reports that some product/cart interactions display errors and that clicking “Continuer” in the basket does not navigate to checkout. Treat this as the next engineering task. No root cause has been established and no fix is claimed.

Inspect these current files first:
- `src/components/storefront/ordering.tsx` — `CartProvider`, `AddToCartButton`, `CartPage`, `CheckoutForm`, `ClearCartOnMount`.
- `src/app/cart/page.tsx`, `src/app/checkout/page.tsx`, `src/app/checkout/actions.ts`, `src/app/order-confirmation/page.tsx`.
- `src/app/layout.tsx` and `src/components/storefront/storefront-header.tsx` — verify provider placement and cart navigation.
- Product cards/detail pages — verify add-to-cart receives valid product fields and images use supported URLs.

Reproduction checklist:
1. Run the app locally with safe demo/test data and correct non-production environment variables.
2. Open a product detail and a category listing; add one product from each path.
3. Open `/cart`, reload, change quantity, remove an item, and confirm localStorage persistence.
4. Click “Continuer”; confirm the browser reaches `/checkout` and the cart context remains available.
5. Check browser console, Next.js server logs and network responses for the exact failure.
6. Verify missing Turnstile configuration produces a clear, actionable message rather than a broken-looking form.
7. Do not submit a real order or mutate production records during debugging.

### Phase and rollout status

- Phase 6: implementation merged; **not launch-ready**. Owner-reported basket/checkout navigation issue remains open; dedicated browser/E2E coverage and successful checkout verification remain outstanding.
- Phase 7: implementation merged; **not fully verified**. Staff-session authorization/browser testing and order-queue E2E remain outstanding.
- Phase 9: application code merged; **production security rollout incomplete**. Migration `0010_checkout_abuse_protection.sql` has not been applied to the live Supabase project. Until it is applied, the live database still permits the older direct anonymous/authenticated `create_order()` RPC path. Do not describe the new rate limiting/RPC lockdown as active in production.
- Turnstile environment values in Render have not been verified. Missing configuration will block checkout by design.
- Supabase leaked-password protection was previously found disabled; verify and enable if available before launch.
- Render deployment after the three merges has not been verified in this handoff.
- No production test order was created as part of these merges.

### Next agent handoff — ordered tasks

1. Review the open fix PR for the owner-reported basket/product/Continue issue. A focused branch now hardens persisted cart validation, image URL handling, cart hydration/clear timing, checkout slot generation, and navigation; regression tests have been added. Do not mark the issue resolved until CI passes and the flow is verified in a browser using a safe non-production setup.
2. Run lint, typecheck, unit tests and production build; add Playwright coverage for cart persistence, product add-to-cart, navigation to checkout, empty-cart behavior, Turnstile missing-config behavior and validation errors.
3. Verify staff role/status behavior with an authorized staff session and automated tests.
4. Before migration 0010: create and verify a manual export/backup of the existing Supabase project. The owner has prohibited new staging infrastructure; do not create a branch or new project. Obtain explicit approval before applying migration 0010 to production. Never create test orders.
5. Configure and verify Turnstile environment values, then verify Render deployment separately from GitHub merge/CI.
6. Update README phase statuses and this handoff whenever acceptance criteria change. Update `docs/DECISIONS.md` for meaningful architecture/security/product decisions.

### Progress and change log

- **2026-12-16 — Documentation reconciliation after PR #15/#16/#17 merges:** refreshed the canonical handoff to reflect the merged main branch, guest-only customer flow, current route/file map, owner-reported basket issue, and incomplete production rollout gates. Documentation-only update; no application code, database, customer/order data, or deployment changed. No browser reproduction or application tests were run as part of this documentation refresh.


### Documentation merge follow-up — PR #18 (2026-12-16)

- Documentation reconciliation PR #18 was merged into `main` with merge commit `261a98a418eb06f769d8a73ff82bcad039257758`.
- Files delivered: `AGENTS.md`, `README.md`, and `docs/DECISIONS.md`.
- The merge updates the authoritative handoff after PRs #15–#17, documents the guest-only Click & Collect customer flow, records the owner-reported basket/Continue issue as open and unreproduced, and makes the Phase 9 production rollout gates explicit.
- Verification: GitHub confirms PR #18 merged and `main` HEAD is the merge commit above. This was documentation-only; no application tests, database changes, customer/order data changes, or deployment were performed.


### Guest basket / checkout defect — implementation branch opened (2026-12-16)

- Owner asked to fix product/basket errors and the basket “Continuer” navigation problem.
- Branch: `fix/guest-cart-checkout-navigation`; review PR [#20](https://github.com/mati-tech/nova_store/pull/20).
- Code changes on this branch:
  - Added `src/lib/storefront/cart.ts` to validate persisted `nova-cart` entries, constrain quantities and price metadata, and reject unsafe/malformed image sources instead of allowing an invalid Next Image `src` to crash a product/basket view.
  - Refactored `src/components/storefront/ordering.tsx` to safely hydrate/persist the cart when browser storage is unavailable, constrain quantity updates, disable speculative prefetch for the checkout link, and clear the cart only after localStorage hydration (avoids a race that could restore the basket on the confirmation page).
  - Applied the same image URL validation to product cards and product detail pages.
  - Hardened checkout pickup-slot generation against invalid timezone/settings values, cached Intl formatters/timezone validation, and added a clear return-to-basket path when no pickup slots can be generated.
  - Added unit/component tests for cart storage validation, unsafe images, checkout link rendering, confirmation clear timing and invalid timezone fallback.
- Important limitation: GitHub file inspection showed that the basket already contained a real `Link href="/checkout"`; no source evidence yet proves that the link itself was the root cause. The exact owner-reported production error has not been reproduced. These changes address plausible crash/race paths and add regression checks, but the issue remains **unverified** until CI and browser testing pass.
- No production orders, Supabase data, migrations, secrets, or Render settings were changed. No deployment was triggered.


## Latest verified handoff — PR #20 merged (2026-12-16)

This entry supersedes earlier statements in this file that describe PR #20 as open or its implementation as pending review.

- PR [#20](https://github.com/mati-tech/nova_store/pull/20) is merged into `main` with merge commit `4d9c55163d93685f5efe05a4d4b917c0a4b18029`; the merge preserved the PR commit history.
- Final pull-request CI run #242 completed successfully on PR head `08fb5fda6db60a82418a041b46f0040327955821` (install, lint, typecheck, unit tests and production build as defined by the workflow).
- Delivered: persisted basket validation, safe product image URL handling, cart storage/hydration safeguards, checkout navigation prefetch adjustment, confirmation cart-clear timing fix, resilient pickup-slot/timezone handling, and regression tests. Changed areas include `src/lib/storefront/cart.ts`, `src/components/storefront/ordering.tsx`, product card/detail rendering, checkout page and pickup-time helpers, plus unit tests.
- The original owner-reported browser failure was not reproduced during this work. The merged fix addresses plausible failure paths; do not state that the production symptom is definitively resolved until the deployed app is browser-tested.
- No Supabase migration, live database/order/customer data, secrets, Render environment settings or deployment were changed by this merge. Migration 0010 remains unapplied to live Supabase; Turnstile Render configuration and Render deployment outcome remain unverified.

### Next agent handoff — ordered tasks
1. Verify the Render deployment triggered by the merge, if any, and confirm its result without changing service settings.
2. Browser-test product listing/detail → add to basket → reload → edit/remove → **Continuer** → checkout, using safe non-production settings and without submitting an order. Capture console/server errors if the issue persists.
3. Keep Phase 9 rollout gated: obtain a verified export/backup and explicit owner approval before applying migration 0010; verify both Turnstile environment variables in Render before enabling public checkout.
4. Verify staff workflows with an authorized staff session and complete the remaining E2E/accessibility checks. Do not create production test orders or mutate live data.


## Progress update — 2026-12-16 (main-branch audit)

- Re-inspected the actual `main` branch at `2f68e06ee964a7be4985775a88b4e41e9639e63d`; it contains the full app implementation (storefront, catalog/admin, guest pickup checkout, order operations, PWA scaffolding, ten migrations, and unit tests).
- Latest observed GitHub Actions push run for that HEAD (#49813132155) completed successfully. This confirms CI only; it does not prove a Render deployment or browser-level checkout verification.
- Found that `tests/e2e/home.spec.ts` still asserted that `/admin`, `/setup`, and `/login` redirect to the public homepage. That assertion is stale: `/setup` redirects to `/login`, and login/admin routes are implemented.
- Corrected the stale E2E assertion to test the actual public `/setup` redirect without requiring an authenticated Supabase session. Browser E2E was not run in this environment; the next CI push should validate lint/typecheck/unit/build only unless the workflow is extended.
- Confirmed migration `0010_checkout_abuse_protection.sql` is present in Git but documented as not yet applied to the connected Supabase project. Do not apply it without a verified backup and explicit owner approval. Turnstile Render configuration and deployed browser flow remain unverified.
- At the time of this initial audit, GitHub still reported `phase-0-scaffold` as the default branch. The owner subsequently changed the repository default to `main`; rechecked with GitHub repository metadata on 2026-12-16.
- No Supabase data, migrations, secrets, Render configuration, or deployment were changed.

### Next agent handoff
1. Continue using `main`; GitHub default branch and Render auto-deploy branch are both verified as `main`.
2. Browser-test product → basket → reload → edit/remove → Continue → checkout without submitting an order; capture console/server errors if any.
3. Verify Turnstile site/secret configuration and review migration 0010. Back up Supabase, verify the backup, and obtain explicit owner approval before applying it.
4. Continue with staff authorization, accessibility, responsive and full E2E coverage.


## Progress and change log — 2026-12-16

### Main-branch review and storefront usability increment
- Verified repository default branch `main`, Render service `nova` configured for automatic deploys from `main`, and the current deployed commit.
- Reconciled the improvement plan from the earlier scaffold branch with the current main implementation; restored `improvement.md` on main and added a current implementation snapshot so the old scaffold checklist is not mistaken for current reality.
- Supabase inspection: project `nova` is healthy; 13/13 public tables have RLS enabled; 49 active products, 9 active categories, one image object, one existing order and one owner/staff profile. No data was changed.
- Migration 0010 is not applied. The current live database still permits anon/authenticated execution of the SECURITY DEFINER `public.create_order()` RPC; the application server action now expects the rate-limit RPC from migration 0010. This is a security and checkout rollout blocker. Do not apply without a verified backup and explicit owner approval.
- Turnstile variables are absent from Render configuration; checkout correctly fails closed until configured.
- Supabase security advisor also reports leaked-password protection disabled. Performance advisor reports five unindexed foreign keys, five auth RLS initplan warnings, twelve unused indexes and multiple permissive policy warnings. Do not remove indexes or rewrite policies blindly; assess query patterns and policy semantics first.
- Render error logs include historical missing-admin-env and `permission denied for function is_staff` messages from earlier deploys. The latest deploy is live; re-check fresh logs before treating historical errors as current.
- Current implementation increment: add an accessible product-count indicator to the cart link, correct metadata that incorrectly advertises delivery, and add regression coverage. No database or secret changes.
- Verification: GitHub CI and Render deployment for the new commit must be checked after push. Browser-based cart and checkout verification remains outstanding; no test order created.

### Next handoff
1. Review fresh Render app/request logs and verify public routes on the live service.
2. Test browse → add to cart → refresh → quantity edit/remove → checkout route, without submitting an order.
3. Get owner approval after a verified Supabase backup before applying migration 0010; configure Turnstile keys in Render.
4. Review Auth leaked-password protection and RLS findings; retain historical order/customer data.
5. Improve real product image coverage only with confirmed product-to-image matches.


### Follow-up verification — cart indicator commit 55ec6fe (2026-12-16)
- Commit: `55ec6fe711530a2d0ea0ad0d7215d3867195afeb`.
- Added the accessible hydrated cart product count in the shared storefront header, corrected metadata to avoid advertising disabled delivery, restored the improvement plan to main, and added a cart-count regression test.
- GitHub Actions run #49836589984: dependency installation, lint, typecheck and unit tests passed; production build was still running at the last check.
- Render deployed the new commit and was still building at the last check; no live deployment success is claimed yet.
- No Supabase data/schema/configuration or Render environment variables were changed.


## Verified order-management progress (2026-12-16)

- Current live Supabase migration history includes `0010_checkout_abuse_protection`; migration 0010 was applied after the owner's explicit approval. The current order-status function checks `private.is_staff()`, locks the target order row, validates transitions, updates the order, and inserts `order_status_history` in the same transaction.
- Live RLS policies allow order, item, and status-history reads only to the owning customer or staff; the admin layout also requires an authenticated staff role.
- Added a dedicated staff order-detail route at `/admin/orders/[id]`. It displays customer contact, pickup/fulfillment slot, item snapshots and item notes, authoritative totals, payment state, and the recorded status timeline.
- Changed the order queue to a compact summary with a clear link to the full detail page. Existing status transitions and server-side staff checks are preserved.
- No migration, order/customer/product data mutation, test order, payment, delivery, or stock change was performed.
- Verification at commit time: inspected the live migration history, `change_order_status()` definition, and relevant RLS policies. Local lint/typecheck/test/build were not run in this environment; GitHub Actions and Render must be checked after the push.
- Next: verify the new page against an authorized staff session, then add order search/pagination and staff-only internal notes with audit logging.


## Order queue search, pagination and internal notes (2026-12-16)

- Added order search by order number, customer name, and phone, with 20 results per page. Search terms and status filters persist through pagination.
- Search text is normalized and stripped to letters, digits, and whitespace before being used in the PostgREST OR filter.
- Staff can save private order notes (maximum 2,000 characters) on the order detail page. The server action checks the signed-in staff/owner role and uses the server-only service-role client because current order RLS is read-only.
- Each note revision records previous and new values in `audit_log`; the detail page displays the latest 20 revisions after a staff-role check.
- Status-change audit entries now use the server-only admin client because normal audit-log RLS does not grant staff insert access. The database status RPC remains authoritative.
- No migration, test order, or live customer/order mutation was performed. CI and Render checks remain required; authorized browser verification is outstanding.


## Inventory availability screen (2026-12-16)

- Added a staff inventory page at /admin/inventory with product search, category/status filters, per-store selection, and counts for confirmed available, out of stock, and unconfigured products.
- The live store has 49 active products and zero store_stock rows. The checkout database function treats a missing stock row as available; the admin UI labels that fallback and requires a staff action to create a stock record.
- The screen manages only the existing boolean availability field. It does not edit the optional numeric quantity because the business has not defined its unit/meaning or stock deduction policy. No stock rows are bulk-created or changed.
- Availability updates are staff-authorized and write audit entries with previous/new values using the server-only admin client.
- Live pickup configuration: 30-minute slots, 60-minute lead time, maximum 8 orders per slot. The order RPC serializes new orders for a store and checks capacity transactionally. No order/slot records were changed.
- The live store row has offers_delivery=true, while the ordering setting has delivery_enabled=false; checkout remains pickup-only because the setting is false. This mismatch is documented for owner review and was not changed.


## Product image upload authorization fix (2026-12-16)

- Render logs identified the upload failure as PostgreSQL permission denied for function is_staff (HTTP 403), not an image conversion or file-size error.
- Migration 0011_storage_staff_policy_helpers.sql updates the three product-images Storage write policies to call private.is_staff(), matching helper migration 0009. The private helper is executable by API roles for RLS evaluation and returns true only for staff/owner sessions.
- Do not re-grant the old public.is_staff() RPC to authenticated users: migration 0009 intentionally revoked public helper execution. Keep Storage upload, update and delete restricted to staff/owners.
- Verify migration history, policy expressions, and function privileges after applying. Then test one real admin photo upload with an authorized staff session; no business rows should be changed other than the selected product image URL and its Storage object.


## Admin mobile navigation and responsive layout (2026-12-17)

- The admin navigation is shared by every `/admin` route. Desktop uses a persistent left sidebar; smaller screens use an accessible menu button in the sticky header that opens a modal navigation drawer.
- The mobile drawer uses the current route for active-link styling, exposes the same role-aware menu (owner-only settings remain owner-only), closes through route navigation or the close control, and supports dialog focus management.
- The admin content area now has a zero-minimum-width flex layout and responsive spacing so wide page content is less likely to force the viewport horizontally.
- Admin pages were reviewed for responsive grid and flex breakpoints. No database or business data changes were made.
- Manual verification on physical mobile devices remains required; CI/build checks are the automated verification gate.


## Logo corner treatment (2026-12-17)

- Rounded the displayed Nova Market logo corners in both the storefront header and admin header.
- The original logo artwork, colors, proportions, and source image remain unchanged; this is a presentation-only clipping treatment.


### Storefront product image fallback — 2026-12-17

- Product cards use a shared responsive image area. If a product has no image or its image request fails, show the branded category/product placeholder rather than a broken image.
- Keep the product-detail image and admin-upload workflows unchanged unless separately reviewed. Move the card's open-product arrow to the top-right so it cannot cover the placeholder caption.
- When a product photo is visibly mismatched or unsuitable, remove only that product's image URL association; do not delete the Storage object. Staff can upload the correct replacement later.


## Delivery and online payment implementation — in progress (2026-12-17)

- Owner requested the next development phase: home delivery checkout, remembering customer details locally on the customer's device, delivery scheduling, online card payment, and staff delivery operations. Continue with focused direct commits to `main`.
- Verified current Supabase schema already includes `delivery_zones`, delivery fields on `orders`, `fulfillment_type` values `pickup`/`delivery`, `payment_method` values including `online`, and delivery fee/minimum-order snapshots. Current delivery_zones table has zero rows.
- Store configuration currently has delivery disabled in ordering settings; checkout currently exposes pickup only. Do not enable delivery until the owner confirms the delivery postcodes, delivery fee, minimum basket, operating schedule, slot capacity, and dispatch model.
- Existing `create_order()` hardening migration explicitly rejects payment methods other than `pay_at_store`. Do not bypass or weaken this restriction. Implement a dedicated, auditable online-payment lifecycle with provider checkout and verified webhooks before accepting online payments.
- Stripe credentials are not yet available. Never commit secrets or ask for secret keys in chat. Configure Stripe secret/webhook secrets only as server-side Render environment variables after the merchant account is verified.
- Agreed customer experience direction: guest checkout; phone required for delivery; email optional; browser-local storage may remember customer-entered contact/address details only with explicit consent; customers can edit/clear saved details. Local storage is convenience, not identity or authentication. Supabase order records remain authoritative.
- Each order must retain an immutable delivery-address snapshot. Do not create a customer profile or expose saved personal information based solely on a phone number. Cross-device retrieval requires a future verified identity flow.
- Preserve Click & Collect. Do not create test orders or change existing orders/customer data.
- Payment provider callbacks must be verified server-side; never trust a success redirect. Never store card numbers/CVV. Handle idempotency, failed/abandoned payments, refunds, and reconciliation.
- Database schema already contains delivery support; inspect existing RLS, RPC and constraints before adding migrations. Any new migration must be additive, committed to `supabase/migrations`, and reviewed before applying to the connected Supabase project.


### Customer detail convenience — implemented baseline (2026-12-17)

- Guest checkout now offers an explicit opt-in to remember name, phone and optional email in browser local storage on the same device. Saved values are prefilled on subsequent visits.
- Unchecking the consent option removes the saved local details. Storage failures do not block checkout.
- Browser storage is not authentication and is not synced across devices. The server still validates submitted data and Supabase order records remain authoritative.
- Delivery addresses are not yet stored locally; implement address fields together with delivery checkout so the same consent and clear behavior covers the full delivery address.


## 17. Delivery rollout — owner confirmation (2026-12-17)

- The owner approved home delivery as an additional fulfillment option; preserve Click & Collect.
- Accept valid five-digit French postcodes. A matching active delivery zone overrides the store-wide default fee and minimum basket; otherwise use `ordering.delivery_fee_cents` and `ordering.min_delivery_order_cents`.
- Delivery is still opt-in in both store and ordering settings. Do not enable it until the owner has reviewed the fee, minimum basket, delivery schedule and operational capacity in Admin.
- Checkout must snapshot the complete delivery address on the order. The customer may opt in to remember contact/address details in localStorage on that device; this is convenience only, not account identity.
- Order creation remains server-only, service-role-only, and pay-at-store only. Never grant direct anon/authenticated execution or enable online payments before the full Stripe payment lifecycle and verified webhook exist.
- Migration `0012_delivery_default_policy.sql` is applied to the connected Supabase project. It replaces the hardened `create_order` function while retaining its security and stock/price/slot checks.
