## PR #20 merge — guest basket and checkout hardening (2026-12-16)

- Owner approved merging PR #20. GitHub merged it into `main` using a merge commit: `4d9c55163d93685f5efe05a4d4b917c0a4b18029`; the PR's individual commits were preserved.
- Final PR CI run #242 completed successfully on head `08fb5fda6db60a82418a041b46f0040327955821`.
- The merged implementation validates persisted cart lines and product image URLs, protects cart hydration/storage behavior, adjusts checkout-link prefetching, waits for hydration before clearing the cart, and hardens pickup-slot/timezone handling. Regression tests were added.
- The original browser runtime issue was not reproduced. The merge is not proof of a production fix until Render deployment and browser behavior are verified.
- No Supabase migrations/data/orders, secrets, Render environment variables or deployment were changed by this merge. Migration 0010 remains unapplied to the live database; Turnstile configuration remains a rollout gate.
- Next: verify Render deployment, then browser-test the customer flow without submitting an order. Keep production database changes gated by a verified backup and explicit approval.

## Guest basket fix PR tracking — 2026-12-16

- The in-progress implementation is tracked in [PR #20](https://github.com/mati-tech/nova_store/pull/20), branch `fix/guest-cart-checkout-navigation`.
- CI must pass on the final PR head. Browser verification remains outstanding; no production test orders or deployment are authorized by this change.

## Guest basket / checkout hardening — implementation in progress (2026-12-16)

- Owner-reported issue: product/basket interactions sometimes error and the basket “Continuer” action reportedly does not reach checkout. Source review confirms the basket already renders a Next.js link to `/checkout`; the original runtime failure has not yet been reproduced, so do not claim a definitive root cause.
- Branch `fix/guest-cart-checkout-navigation` hardens `nova-cart` parsing and browser storage access, validates product image URLs before passing them to Next Image, constrains cart quantities, disables checkout-link prefetch, and waits for cart hydration before clearing it on confirmation.
- Product listing and product detail image rendering now share the same URL validation.
- Pickup slot generation now validates/falls back from invalid store timezones and malformed numeric settings, and caches Intl formatters/timezone validation to reduce repeated server work.
- Added tests for persisted cart validation, unsafe image values, quantity normalization, checkout link rendering, confirmation hydration timing and invalid timezone fallback. CI/browser execution is still required.
- No production database, migration, order/customer data, environment secret, or Render deployment was changed. Do not create test orders.
- Follow-up: run CI; then verify product listing/detail → add to basket → reload → edit/remove → Continue → checkout with safe non-production environment settings and browser console/server logs. If the reported failure persists, capture its exact runtime error before making further changes.

## Documentation merge follow-up — PR #18 (2026-12-16)

- PR #18 merged the refreshed `AGENTS.md`, `README.md`, and this decision log into `main` with merge commit `261a98a418eb06f769d8a73ff82bcad039257758`.
- This was documentation-only. No application behavior, database schema/data, customer orders, environment configuration, or Render deployment changed.

## Documentation reconciliation — merged guest ordering and open checkout defect (2026-12-16)

- PR #15, #16 and #17 are merged to `main` with merge commits `e71c2b7d05826f285b5947b56e25d9581ea8c1e1`, `5e741faee3ad155804243f15922794db7ae5d9e2`, and `c5621464d08deb63765cd27ca4ef196ada2bd6f1` respectively. These merges do not prove a Render deployment or production database rollout.
- Customer ordering is designed as guest-only: no customer registration/login. Browser cart state is stored in localStorage; the checkout collects name and phone, optional email/note, a pickup slot and Turnstile; payment is at the store. Successful submission redirects to the order confirmation page and clears the browser cart there.
- Delivery is disabled in the live ordering configuration checked previously. Do not advertise delivery or online payment as available until separately configured and verified.
- Owner reports errors interacting with products in the basket and that the basket “Continuer” link does not navigate to checkout. This is an open, untriaged defect. No cause has been established and no fix is claimed. Next work must reproduce with browser console/server logs and add regression tests before changing behavior.
- Migration `0010_checkout_abuse_protection.sql` and Turnstile server/client implementation are merged in GitHub, but migration 0010 has not been applied to live Supabase. Therefore the database-backed rate-limit table and revocation of direct anonymous/authenticated `create_order()` execution are not active in production. Do not represent the merged code as live protection.
- Do not create a staging project/branch or test orders. Before any production migration, export the existing database, verify the export, and obtain explicit owner approval. Verify Render environment values and deployment separately.

## Phase 6 checkout — CI verification (2026-12-16)

- GitHub Actions run #108 passed for commit `adf335a3cf389168953752348ba6752740a953bb`: dependency installation, ESLint, TypeScript, existing unit tests and production build.
- The existing unit suite does not yet include dedicated cart/checkout coverage. No Playwright/browser checkout test or real Supabase order test was run. Render deployment is not verified.
- PR #15 remains a draft pending code review and safe staging checkout validation.

## Phase 6 checkout — second CI feedback (2026-12-16)

- GitHub Actions run #106 passed ESLint and failed TypeScript: generated Supabase RPC types require string values for customer email/note, and strict indexed access flagged possibly undefined hour/minute array values. The server action now sends empty strings for optional contact fields (the SQL function normalizes them to null) and the slot parser supplies numeric defaults. Unit tests and build did not run; rerun CI.

## Phase 6 checkout — initial CI feedback (2026-12-16)

- GitHub Actions run #105 for the first checkout commit installed dependencies successfully but failed at ESLint: one `prefer-const` finding and two unescaped French apostrophes. Typecheck, unit tests and build were skipped. A follow-up commit fixes the reported lint issues; the workflow must be rerun before the feature is review-ready.

## Phase 6 — Customer cart and guest Click & Collect checkout (2026-12-16)

- Implementation started on feature branch `phase-6-customer-checkout`, based on merged PR #14 / commit `0998dbe7a01543a03125c3323cbb26720bf8be74`.
- Initial scope is guest checkout for Click & Collect with payment in store. Delivery and online payments remain disabled/out of scope until the owner configures delivery zones and confirms a payment provider.
- Cart contents are stored in the visitor's browser. The browser sends product IDs and quantities only; the database `create_order()` RPC is authoritative for prices, stock, slot eligibility, capacity and order-item snapshots.
- Pickup slot choices use the selected store timezone, opening hours, closure records, lead time and slot length. Capacity is finally enforced by the database when submitting; a displayed slot may become full before submission.
- No test order has been submitted to the connected database. CI, local checks and Render deployment remain unverified for this branch.

# Decisions & assumptions

Short log of notable choices. Newest first.

## Phase 6 kickoff — Customer ordering scope (2026-12-16)

- A fresh inspection confirms that customer cart/checkout routes are not implemented and the admin orders page is still a placeholder. The order schema and `create_order()` RPC already exist, but the RPC must be reviewed and hardened before public checkout is exposed.
- Initial customer ordering scope is guest checkout for Click & Collect with payment at the store. This matches the current `ordering` setting (`pickup_enabled: true`, `delivery_enabled: false`) and avoids advertising delivery while no active delivery zones exist. Online payment remains optional and out of scope.
- Pickup slot selection must use the live store hours, closure records, lead-time and capacity settings. The database must enforce eligibility and capacity transactionally; a client-only availability check is insufficient.
- Live inspection on 2026-12-16 found 49 products and one non-null product image URL. The Apify dataset has 113 candidates, but sampled results include incorrect/generic matches. No unreviewed image will be attached to production products.
- CI run #95 passed for `main` at `5a9d8ba4512a96c03bcd0ec7b20b2053dff6d05a`; Render deployment was not verified.

## Phase 4 — Catalog administration (2026-12-16)

- Staff-only server actions create and update categories and products; the role is checked on the server and Supabase RLS remains a second boundary.
- Product prices are entered in euros in the admin form, validated to two decimal places, and persisted as integer cents.
- Product and category URLs are generated from French names when no explicit slug is supplied.
- Product visibility, featured status, halal certification, VAT rate, unit type, SKU, barcode, origin and sort order are editable.
- Per-store availability is managed through the existing `store_stock` table.
- The admin layout and login/setup pages have been restored from the earlier authenticated implementation. Setup requires `SUPABASE_SERVICE_ROLE_KEY` to be configured in the hosting environment; do not treat the admin as production-ready until this is verified.
- This phase is on `phase-4-catalog-admin`; it is not deployed by Render until the service's configured branch is updated or this work is merged into that branch.

## Phase 5 — Customer storefront (2026-12-15)

- The home page, category pages and product detail pages read active catalog
  data from Supabase using the public server client and existing RLS policies.
- Search uses product names, money is formatted from integer cents, and missing
  product photos use category-colored branded tiles instead of remote hotlinks.
- Store selection and category navigation are represented in page URLs so
  browsing is shared and works without client-side state.
- Cart, checkout, stock-by-store availability and online ordering remain out of
  scope until their planned phases.

## Public preview mode (2026-12-15; superseded in part by Phase 4)

- The homepage was made available without completing Supabase setup so the storefront
  preview could be viewed while deployment credentials were being configured.
- Admin, login and setup routes temporarily redirected to the public homepage.
  Phase 4 restores the authenticated admin shell and the login/setup pages.
- The root layout still uses default brand CSS tokens instead of querying Supabase;
  runtime appearance settings have not yet been reconnected to the public layout.
- The first-run setup flow still requires `SUPABASE_SERVICE_ROLE_KEY` in the hosting
  environment. Confirm that secret before relying on setup.

## Phase 3 — Admin settings (2026-12-15)

**Decisions**

- **Owner-only settings writes.** Every settings, store, hours and closure server
  action verifies the current owner role and uses RLS-protected server clients.
- **Public settings cache.** Public settings are read through `getSettings()` with
  a Next.js cache tag; all writes revalidate the `settings` tag.
- **Runtime appearance.** The public primary and accent HSL values are injected
  into the root layout, keeping the CSS variable approach without a redeploy.
- **Dynamic root layout and local system fonts.** Settings are rendered at
  request time, and the system font stack avoids build-time network access to
  Google Fonts.
- **Audit trail.** Settings, store, hours and closure writes create audit-log
  entries with the actor and entity identifier.

## Phase 8 — PWA (2026-12-15)

**Decisions**

- **Serwist service worker.** The app uses `@serwist/next` and `serwist` with
  precaching for public app assets and a navigation fallback to `/offline`.
- **Private routes stay network-only.** `/admin`, `/login`, `/setup`, `/api`,
  and cross-origin requests are never placed in the runtime cache.
- **Install prompt.** The layout provides a lightweight install prompt for
  browsers that support `beforeinstallprompt`; private routes do not opt into
  offline caching.
- **Manifest.** The install manifest declares the app identity, route scope,
  standalone display mode, French locale and brand theme.

## Deployment — Render (2026-12-14)

- **Live service:** `nova` → https://nova-u7yt.onrender.com (Render Web Service,
  free plan, Frankfurt region, service id `srv-dcg29td9fdbs73c6h3n0`), auto-deploys
  on push to the current branch.
- **Build command:** `npm install -g pnpm@9.12.0 && pnpm install --no-frozen-lockfile && pnpm build`.
  Start: `pnpm start -p $PORT`. Node 20.18.1.
- **First attempt failed** on `corepack enable` (corepack's "latest pnpm" fetch hit a
  signature-verification bug). Fixed by installing pnpm via npm instead of corepack.
  The first (broken) service `nova-market` was suspended; delete it from the dashboard.
- **Env vars set:** NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
  NEXT_PUBLIC_SITE_URL, NODE_VERSION. **Still needed before the setup wizard works:**
  `SUPABASE_SERVICE_ROLE_KEY` (secret; owner to add in Render dashboard).
- First real build compiled with no TypeScript errors; app started "Ready in 3.9s".

## Phase 2 — Auth, roles, setup wizard (2026-12-14)

**Decisions**

- **Streamlined setup wizard.** The original 7-step wizard is condensed to a single
  screen that creates the owner account + confirms the shop name, because the store,
  hours, delivery rules, catalog and other settings are already seeded (Phase 1) and
  are all editable in `/admin/settings` (Phase 3). This gets the owner logged in fast
  without re-entering seeded data.
- **Owner account** is created via the Supabase Auth Admin API with `email_confirm: true`
  (no email verification step for the owner), then a `profiles` row with `role = 'owner'`,
  then `settings.setup.completed = true`. On profile-insert failure the auth user is rolled
  back so setup can be retried.
- **Server-side locks everywhere.** `/setup` refuses if any owner exists (checked on the
  server, not the UI). `/admin/*` is guarded in the admin layout: not-signed-in → `/login`,
  signed-in-but-not-staff → `/`. `/` and `/login` redirect to `/setup` on a fresh install.
- **Sessions** are refreshed by middleware on every request (`@supabase/ssr`), which also
  replaced the earlier i18n middleware.
- Auth forms use React 19 `useActionState` + server actions; errors are generic
  ("e-mail ou mot de passe incorrect") to avoid leaking which field was wrong.

**Verified:** DB confirms 0 owners + setup flag false, so the wizard will run on first
visit. The Auth user-creation path runs at runtime and will be confirmed on deploy.

## Phase 1 — Database (2026-12-14)

**Decisions**

- **Supabase project `nova`** created in org "mati-tech's Org", region `eu-central-1`
  (project ref `qulvbwqyzuojasojselh`). The older paused project was left untouched.
- **Schema** built as 6 migrations in `supabase/migrations/` (core, catalog, orders,
  functions, RLS, storage) — the source of truth. `supabase/seed.sql` loads the store,
  hours, settings, categories and products. Generated TS types in
  `src/lib/supabase/database.types.ts`, wired into all three Supabase clients.
- **RLS on all 13 tables**, default-deny. Public reads active catalog + public settings;
  customers read their own orders; staff manage catalog/orders; owner-only for sensitive
  settings. Verified with the Supabase security advisor (clean except the two intentional
  public RPCs below).
- **Orders are created only via `create_order()`** (security definer) which re-reads prices
  from the DB, snapshots them into `order_items`, checks stock + delivery zone + minimum,
  and writes everything in one transaction. Status changes go through
  `change_order_status()` which enforces the state machine. Both verified with a live test
  order (#1000: 3×baguette + 1 coca = 4.06 € computed server-side) — correct.
- `create_order` / `change_order_status` are intentionally callable by anon/authenticated
  (guests must order; the status fn checks `is_staff()` internally). The advisor flags
  these by default; they are by design.
- **Images:** product `image_url` is nullable; storefront will show a branded
  category-colored tile with the product name when empty. A public `product-images`
  Storage bucket (5 MB, image types only, staff-only writes) is ready. Admin (Phase 4)
  will get a "find image on the web → upload to bucket" button so real photos are one tap.

**Catalog loaded:** 9 categories, 49 products (all French, prices in cents).
Red Bull Pistache had no price given → set to 2.19 € (same as the other new flavor); flag
to confirm. "Lait Viva 1.49L" read as price 1.49 €.

**Note:** a leftover test order (#1000) remains in the DB because the delete confirmation
kept auto-cancelling on mobile; harmless, will clear from the admin screen in Phase 7.

## Phase 0 — Scaffold (2026-12-14)

**Decisions**

- **Single language: French.** The original multi-language plan (fr/en/fa/ar +
  RTL) was dropped at the owner's request. No `[locale]` routing, no next-intl,
  no translation tables. The schema keeps a `locale` column default `'fr'` where
  it's cheap, so multi-language could be re-added later without a rewrite, but
  the app and UI are French-only.
- **Backend: Supabase** (Postgres + Auth + Storage + Realtime), per the original
  prompt. Provisioned via a dedicated project for this app.
- **Hosting: Render.** Web Service built from the repo (`pnpm build` / `pnpm start`).
- **Stack versions pinned** in `package.json` (Next 15.1, React 19, Tailwind 3.4,
  shadcn/ui via Radix). Pinned rather than `latest` so builds are reproducible.
- **Money as integer cents** everywhere (`price_cents`, `*_cents`). Pricing lives
  in `src/lib/pricing` as pure, unit-tested functions; the server is always the
  source of truth for totals.
- **Brand color is a CSS variable** (`--primary`), so admin settings can override
  it at runtime. Defaults from the logo: green `#259B07`, orange `#F5870C`.
- **shadcn/ui components are hand-added** (not via the CLI) and live in
  `src/components/ui`.

**Assumptions (defaults, changeable from settings later)**

- Store timezone: `Europe/Paris`.
- First store address: 103 Route de Bischwiller, 67300 Schiltigheim.
- Both pickup (Click & Collect) and delivery are offered; pickup is free.
- Prices are shown VAT-included (French retail convention); VAT rate is stored
  per product.
- Default pickup slot length 30 min, lead time 60 min, max orders per slot: a
  sensible default to be confirmed — stored in settings.

**Open questions for the owner (not blocking)**

- Exact opening hours per weekday.
- Delivery: zones (postcodes), fee, and minimum order — or delivery off for now?
- Default VAT rate for food items (5.5% in France for most groceries).


## Phase 6 implementation — order RPC hardening (2026-12-16)

- PR #13 was merged as `e751fb6f410a90a6fea668f1792c8f1b4d1e7d8e`; GitHub Actions pull-request CI run #98 passed. Render deployment remains unverified.
- Added a migration draft to harden `create_order()` before checkout is exposed. It requires an active store, checks store-level and global fulfillment flags, restricts payment to pay-at-store, validates pickup/delivery slots against local opening hours and closure dates, enforces lead time and slot alignment, serializes capacity checks with a row lock, validates item quantities/products, and recalculates totals from current database prices.
- The migration is in the feature branch for review and has not been applied to the production Supabase project. Customer cart/checkout UI and order confirmation are still not implemented.
- Important current-state mismatch: the store row advertises delivery, but the global ordering setting disables it. The RPC must honor both, so delivery remains unavailable.


## Phase 6 checkout hardening follow-up (2026-12-16)

- Review found the original wall-clock-to-UTC conversion did not verify round-trip local time and could silently shift a nonexistent DST time. Conversion now tests timezone offsets, rejects spring-forward gaps and resolves autumn overlaps to the earlier instant.
- Server action now accepts canonical UUIDs, UTC ISO timestamps and numeric quantities with at most three decimal places (matching the database quantity format); repeated product IDs are aggregated before RPC submission.
- Added unit tests for timezone conversion and malformed cart payloads. These tests are pending CI execution; no live checkout or order was submitted.
- Confirmed Supabase project `nova` migration history contains `0007_harden_create_order` (version `20261216102714`).


## Phase 6 hardening verification (2026-12-16)

- Added pure timezone conversion that rejects nonexistent spring-forward wall-clock times and deterministically selects the earlier autumn overlap. Added strict server-side cart, UUID, UTC timestamp and optional-email validation; duplicate product quantities are combined and rounded to the database's three-decimal quantity precision.
- CI runs #49784979355 (push) and #49784988357 (pull request) passed install, ESLint, TypeScript, unit tests and production build on commit `a01c8210cfc58b649c3a9c463d2794306067890a`.
- Supabase migration `0007_harden_create_order` is present in project `nova` history. No test order was created. No browser checkout, live order, or Render deployment was performed.
- Security advisor warnings remain: exposed SECURITY DEFINER functions (the guest `create_order` RPC is intentionally callable by anon; staff status and role helpers contain authorization checks but should be reviewed) and disabled leaked-password protection. Public-order rate limiting/abuse protection remains outstanding.


## Phase 7 — Staff order management (2026-12-16)

- Started the staff order queue on stacked branch `phase-7-staff-orders`, based on the Phase 6 checkout branch rather than `main` so the dependency is explicit.
- Admin queue reads orders and item snapshots through the authenticated Supabase server client under existing RLS. Status updates require a staff/owner session in the server action and call `change_order_status()`; the SQL function enforces its own staff check and transition state machine.
- UI transitions mirror the SQL rules (`new` → accepted/rejected/cancelled; accepted → preparing/cancelled; preparing → ready/cancelled; ready → completed/cancelled). Terminal states are not editable.
- No real order was changed or inserted. CI and review are pending.


## Phase 9 — Guest checkout abuse protection (2026-12-16)

- **Trust boundary:** Guest order creation is moved from the anonymous Supabase client to a Next.js server action using the server-only service-role client. Migration 0010 revokes direct `anon` and `authenticated` execution of `public.create_order()` and grants it only to `service_role`. The database RPC remains responsible for product, price, stock flag, store, opening-hours and slot-capacity validation.
- **Distributed rate limiting:** A private Postgres table stores HMAC digests, not raw client IPs or phone numbers. A SECURITY DEFINER RPC with a fixed search path performs atomic fixed-window upserts and is executable only by `service_role`. Initial thresholds: 10 attempts per IP per 15 minutes and 3 attempts per normalized phone per 24 hours.
- **Client IP source:** On Render, use the first `x-forwarded-for` entry as the originating client IP per Render's DDoS/rate-limiting guidance. Production fails closed if this metadata is missing or malformed. Local development uses loopback.
- **Privacy:** HMAC keys are derived using the server-only Supabase service-role secret, so raw IP/phone identifiers are not written to the database. Service-key rotation resets active buckets.
- **Bot defense:** Database-backed rate limits reduce repeated submissions but do not replace a challenge. Cloudflare Turnstile verification remains required before public launch.
- **Rollout:** Migration 0010 is committed to the feature branch only and has not been applied to the live Supabase database. The live guest RPC remains anonymous-callable until the migration is reviewed and applied. No orders were created or modified and no deployment was triggered.


## Phase 9 — Cloudflare Turnstile challenge verification (2026-12-16)

- Checkout renders a Turnstile widget using the public `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; the secret `TURNSTILE_SECRET_KEY` is read only in the server action.
- The server action calls Cloudflare Siteverify for each submission, sends the trusted visitor IP, uses an eight-second timeout, and requires success. In production it also checks the returned hostname against `NEXT_PUBLIC_SITE_URL` and action against `guest_checkout`.
- Missing site key, secret, token, failed verification, or Siteverify timeout blocks order creation. Users can refresh the single-use token before retrying.
- Official reference: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/ (server-side validation is mandatory; tokens expire after five minutes and are single-use).


### SQL verification

- Added `supabase/tests/0010_checkout_abuse_protection.sql` as a manual transaction-safe script to check role grants and exercise the rate-limit counter without inserting orders. It must be run only after migration 0010 has been applied to a staging database; it ends with `ROLLBACK`.


### Rate-limit ordering refinement — 2026-12-16

Consume the visitor-IP limit before Turnstile verification to bound challenge traffic, but consume the phone-number limit only after Siteverify succeeds. This prevents unauthenticated invalid-token requests from exhausting another person's phone-number bucket. The order-write RPC remains after both checks.


## 2026-12-16 — Pickup-only marketing metadata and production launch gates

- The live store is configured for in-store pickup; delivery is disabled. Public metadata must not claim delivery is available. The root metadata description is therefore updated to describe online ordering and in-store pickup only.
- A live Render deployment is not proof of checkout readiness. Before public orders, confirm both Turnstile keys (including linked environment groups), run click-driven E2E tests without submitting production orders, and verify staff workflows with an authorized session.
- Migration `0010_checkout_abuse_protection` must not be applied to production until a full export/backup is verified and the owner explicitly approves the migration. The security findings on `create_order()` and `change_order_status()` remain open until the migration and subsequent advisor checks are complete.
