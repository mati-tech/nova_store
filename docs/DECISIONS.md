## Main branch verified state and rollout gates (2026-12-16)

- GitHub default branch is verified as `main`. Render service `nova` is configured to auto-deploy from `main`.
- Owner-approved workflow: direct, incremental commits to `main` while the store is under development. Keep changes small and verify CI/Render separately.
- Supabase project `nova` is active and healthy. All 13 public tables have RLS enabled. Current counts: 49 active products, 9 active categories, one product image, one existing order record, one owner/staff profile. Storage bucket `product-images` is public with a 5 MiB limit and JPEG/PNG/WebP/AVIF MIME restrictions.
- Migration `0010_checkout_abuse_protection` was applied on 2026-12-16 after explicit owner approval without a separate backup. The migration history records 0010. Verification confirms anon/authenticated cannot execute `create_order()`, service_role can; only service_role can execute `consume_checkout_rate_limit()`.
- Render environment variable names include Supabase credentials and site URL; Cloudflare Turnstile site/secret keys were previously absent. Re-check current values/configuration before enabling checkout. Checkout must remain fail-closed until Turnstile is configured.
- Supabase Auth leaked-password protection was previously reported disabled per the security advisor. Enable it in Auth settings before launch if supported by the project plan.
- Performance advisor findings include unindexed foreign keys, auth RLS initplan warnings, unused indexes and multiple permissive policies. Review semantics and query plans before changing them; low-volume unused-index reports are not sufficient reason to drop indexes.
- Current storefront is French-only and pickup-only. Delivery and online payments remain disabled. Do not change those business rules without owner confirmation.

## Storefront cart visibility and metadata accuracy (2026-12-16)

- Added a cart link indicator that reflects the number of distinct products after localStorage hydration. The count is exposed in the accessible link name; the visual badge is hidden from assistive technology to avoid duplicate announcements.
- Corrected the global French metadata description: it now describes Click & Collect pickup only and no longer advertises delivery, which is currently disabled.
- Added a regression test for the hydrated cart count.
- No pricing, order, stock, Supabase schema/data, or business fulfillment behavior changed.

## Checkout abuse protection rollout — migration 0010 (2026-12-16)

- Owner explicitly authorised applying migration `0010_checkout_abuse_protection` to the connected Supabase project `nova` without waiting for a separate backup.
- Applied migration successfully; Supabase migration history now records `0010_checkout_abuse_protection`.
- Verified the private rate-limit table and public RPC exist. `anon` and `authenticated` cannot execute `create_order()`; `service_role` can. Only `service_role` can execute `consume_checkout_rate_limit()`.
- No order, customer, product, or other business rows were modified by this migration.
- Recovery note: no independent full database export was obtained before applying this migration. The owner explicitly chose to proceed regardless.

## Storefront visual polish and image placeholders (2026-12-16)

- Updated the homepage with a responsive editorial-style hero, clear Click & Collect messaging, category discovery, service-benefit summaries, and a stronger store footer.
- Product cards without a verified image now show a branded neutral placeholder and a clear “Photo à venir” label. Existing valid product image URLs continue to render normally.
- No product images, product data, pricing, availability, fulfillment settings, or customer/order records were changed.
- All customer-facing copy remains French. Delivery and online payment remain disabled.


## Product detail and cart experience (2026-12-16)

- Refined product detail pages with a branded photo placeholder for products without an image, a clearer price/unit panel, and a stronger add-to-cart call to action. Existing verified product images continue to display.
- Preserved the selected store when navigating from a product page back to its category.
- Refined the cart empty state, item-image placeholders, page hierarchy, summary panel, and checkout call to action for mobile and desktop.
- Browser-displayed cart totals remain estimates only. Server/database pricing, stock, and checkout validation remain authoritative.
- No database schema, product data, pricing, stock, fulfillment, payment, or customer/order records changed.


## Checkout presentation (2026-12-16)

- Improved the Click & Collect checkout page hierarchy, explanatory copy, and pickup/payment summary presentation.
- Kept pickup-only fulfillment and pay-at-store behavior unchanged. No online payment or delivery claims were introduced.
- Preserved the fail-closed behavior when Turnstile is not configured and the existing server-side validation/rate limits.
- No database schema, product data, pricing, stock, fulfillment, payment, or customer/order records changed.


## Product image normalization standard (2026-12-16)

- Admin product-image uploads now normalize supported source images (JPEG, PNG, WebP, AVIF) in the browser to a square 800 × 800 WebP before upload.
- The complete product is contained in the frame (not cropped) on a warm neutral background, preserving consistent card/detail proportions.
- WebP quality starts at 84% and is reduced as needed to meet a 500 KiB maximum output size. Source files are limited to 10 MiB.
- The server action accepts only WebP uploads up to 500 KiB and checks the RIFF/WEBP file signature before storing under a .webp key with image/webp content type.
- Existing product image URLs are not migrated or rewritten. New uploads follow the normalized format. A future server-side image decoder/re-encoder would provide stronger enforcement against clients that bypass the admin UI; current normalization is performed by the admin browser before the server-side signature/size checks.
- The uploaded ZIP was reviewed visually (108 WebP files across 66 product folders). It contains a mix of plausible product images, unrelated/mismatched results and images with visible watermarks. No bulk product-image assignment was made because the archive metadata does not establish usage rights and several matches are not reliable. Product-specific image selection and storage import remain a separate reviewed step.


## Staff dashboard operations overview (2026-12-16)

- Reworked the admin landing page into an operational overview with counts for new, in-preparation, ready-for-pickup, and total orders.
- Added a recent-orders list showing order number, customer name, Paris-local receipt time, current status, and server-stored total. Links lead staff to the existing order-management list.
- Added quick links to orders, catalog, team, and owner-only settings. Counts and order details are read from existing Supabase tables through the session-aware server client.
- No order records, customer data, product data, schema, pricing, stock, payment, or fulfillment settings were changed. No test orders were created.


## Catalogue administration redesign (2026-12-16)

- Replaced the always-expanded product forms with a searchable, filterable catalogue manager.
- Product rows/cards now show a compact image placeholder or current image, product name, category, price/unit, and visibility/featured badges. The detailed editor opens only for the selected product.
- Added client-side search by product name, SKU, or barcode; category and visibility filters; clear-filters action; and summary counts.
- Moved category management into a collapsible section and product creation into an explicit add-product panel.
- Kept the existing server actions for product/category saves, image uploads, stock toggles, and archiving. No database schema, pricing rules, stock, order/customer data, or product records were changed by this UI update.
- The existing 250-product server-side query limit remains; pagination is a future improvement if the catalogue grows beyond that limit.


## Staff order detail workflow (2026-12-16)

- The staff order queue is a compact operational list; staff open an individual order for full customer, pickup, item, pricing, payment, and status-history details.
- The detail page reads through the session-aware Supabase client and relies on the existing staff authorization in the admin layout plus the existing RLS policies. It does not use the service-role client.
- Existing database status transitions remain authoritative through `change_order_status()`, which checks staff role, locks the order row, validates the transition, and writes status history transactionally.
- No schema or business rules changed. Pickup-only fulfillment, pay-at-store, and the existing order data remain unchanged.


## Staff order search and private notes (2026-12-16)

- The staff queue supports searching by order number, customer name, and phone, with 20 results per page. Search and status filters persist through pagination.
- Private staff notes reuse the existing nullable `orders.staff_note` field; no migration was required.
- Note changes are authorized by a server-side staff/owner role check and written through the server-only service-role client because current order RLS does not grant staff direct update access.
- Each revision is recorded in `audit_log` with previous and new note values. The detail page shows the latest 20 revisions, read server-side only after staff role validation.
- Status-change audit records are also written through the server-only admin client. Status transition authority remains in the existing database function.
- No customer/order data was changed and no test order was created.


## Inventory availability management (2026-12-16)

- Added a staff inventory page with per-store availability, product search, category/status filters, and summary counts.
- Missing store_stock rows currently mean "available" in the checkout RPC. The admin page labels this state "Non renseigné · considéré disponible" and does not silently create stock rows.
- The first inventory phase intentionally manages only in_stock. The numeric quantity column is not exposed until its unit and stock deduction/reservation policy are defined.
- Staff availability updates are server-authorized and audited through the server-only admin client. No bulk stock initialization, quantity change, schema migration, or order mutation was performed.
- Pickup capacity remains governed by the existing database order function: it serializes order creation per store and checks the configured per-slot maximum. Current settings are 30-minute slots, 60-minute lead time, and 8 orders per slot.
- The store record currently says delivery is offered, but the ordering settings disable delivery. Checkout remains pickup-only; this inconsistent store flag was not modified.


## Product image upload authorization (2026-12-16)

- Root cause: the product-images Storage INSERT/UPDATE/DELETE policies still called public.is_staff() after migration 0009 revoked execution of public RLS helper RPCs. Render logs showed PostgreSQL permission denied for function is_staff (HTTP 403).
- Approved fix: update only those three Storage policies to call private.is_staff(), the existing SECURITY DEFINER helper already granted to anon and authenticated for RLS policy evaluation. The helper resolves the signed-in profile role and returns true only for owner or staff.
- Do not expose public.is_staff() again as an authenticated RPC. Public product-image reads remain unchanged; writes remain staff/owner-only.
- Verification required: migration recorded, all three policy expressions reference private.is_staff(), helper execution grants are intact, and a real staff upload succeeds.


## Admin mobile navigation and responsive layout (2026-12-17)

- Fixed the missing mobile navigation: the desktop sidebar is shown at large breakpoints, while smaller screens receive a sticky-header menu button and an accessible modal drawer with the same route links.
- Navigation remains role-aware; the settings link is only rendered for owners. The current route is visibly highlighted.
- The shared admin shell now uses min-width-safe flex containers and smaller mobile padding. Existing admin page forms, cards, filters and product/order lists were reviewed; their responsive breakpoints were retained.
- This is a presentation/navigation-only change. No database schema, roles, permissions, orders, products, inventory, pricing, or store settings were changed.


## Logo corner treatment (2026-12-17)

- Apply rounded corners to the existing logo image in the storefront and admin headers.
- Keep the original logo artwork and colors unchanged; no redesign or source-image replacement.


## Storefront product image fallback and card controls (2026-12-17)

- Product cards now fall back to the branded category/product tile when an image URL is missing or the browser cannot load it.
- The placeholder caption and product name remain unobstructed; the open-product arrow is positioned at the top-right of the media area.
- The visibly incorrect garlic-powder logo image and the unsuitable bakery demo image were detached from their product records by setting only those two `image_url` values to NULL. Storage objects were not deleted; staff can upload correct photos later.
- Product names, prices, categories, availability, orders, customer records, and checkout behavior were not changed.


## Home delivery and online payment — implementation direction (2026-12-17)

- Owner approved development of home delivery checkout and online card payment for Nova Market, with Stripe credentials to be supplied after the merchant account is created. Live payment activation is gated until credentials, webhook secret and merchant verification are configured.
- The existing schema already includes delivery zones, postcodes, delivery fee/minimum order values, delivery address snapshots on orders, fulfillment types, online payment method and payment status. The connected database currently has no delivery-zone rows; delivery remains disabled in ordering settings.
- Existing hardened `create_order()` explicitly permits only `pay_at_store`. Keep that restriction until a separate secure online-payment lifecycle is implemented. Do not simply toggle the admin online-payment setting.
- Customer checkout direction: guest checkout by default; phone required, email optional; local browser storage may remember contact and address fields only after explicit consent. This is not account authentication. Supabase remains authoritative for orders and their immutable delivery-address snapshots.
- Preserve Click & Collect. Delivery must remain unavailable until the owner provides/approves supported postcodes, fees, minimum order, delivery schedule/capacity and driver/fulfillment workflow.
- Payment integration must use provider-hosted card entry, server-side price calculation, verified webhooks, idempotency, failed-payment handling and refunds. Never store card data or expose provider secrets in browser code.
- No delivery zone, payment setting, existing order, customer record, or stock row was changed as part of this design/status update.


## Remember customer contact details on the same device (2026-12-17)

- Added an explicit opt-in to remember customer name, phone and optional email in browser local storage for guest checkout. The values prefill on the same browser/device for future orders.
- The customer can opt out; unchecking the control clears the saved local details. If browser storage is unavailable, checkout continues without remembering details.
- This is convenience only, not an identity or authentication mechanism. No customer profile table or cross-device lookup was added. Supabase order snapshots remain authoritative.
- Delivery-address persistence will be added with the delivery address form, under the same explicit consent control.


## 2026-12-17 — Home delivery coverage and pricing fallback

**Decision:** Add home delivery alongside Click & Collect. Customers may enter any valid five-digit French postcode; a configured active delivery zone takes precedence, and all other French postcodes use store-wide default pricing.

**Pricing:** Delivery fee and minimum basket are configurable by the owner in Admin, stored in integer cents. No business price is hard-coded. Delivery remains disabled until the owner configures and explicitly enables it.

**Customer data:** Guest checkout remains available. Customers may explicitly opt in to save their name, phone, email and delivery address in browser localStorage on the same device. The database order remains authoritative and keeps an address snapshot.

**Security:** Order creation remains service-role-only and pay-at-store-only. Online card payment remains disabled until a server-side Stripe Checkout flow, verified webhook, idempotency and failure handling are implemented and tested.

**Database:** Migration `0012_delivery_default_policy.sql` applied to Supabase on 2026-12-17 after owner approval.

## Delivery operations — first implementation pass (2026-12-17)

- The owner-only settings page already contains delivery-zone create/update/delete controls. Corrected postcode tokenization so commas, semicolons and whitespace are handled as separators and each entry is validated as exactly five digits.
- Added unit coverage for empty input, malformed postcodes, duplicate postcodes, supported separators and the 100-postcode zone limit.
- Delivery order details now render address components on separate lines rather than displaying a literal escaped newline.
- Existing delivery status workflow remains mapped to the established order lifecycle: ready is shown as “En route” and completed as “Livrée”. A dedicated failed-delivery state and separate delivery capacity/scheduling are not yet implemented; adding new database statuses requires a reviewed migration.
- No delivery zones, fees, store settings, order/customer/stock records or production configuration were changed. Delivery remains disabled until the owner configures the operating policy.


## Independent delivery schedule — migration 0013 and admin/checkout implementation (2026-12-17)

- Applied Supabase migration `0013_independent_delivery_schedule` to project `nova`. It creates `delivery_hours` and `delivery_closures`, with RLS enabled and owner-only write policies. Delivery hours include `updated_at` for the shared update trigger.
- Replaced the hardened `create_order()` function so delivery orders are checked against the separate delivery weekly hours, delivery closure dates, delivery lead time, slot length and delivery per-slot capacity. Capacity is counted independently by fulfillment type; pickup continues using the existing pickup schedule and limits. The function remains server/service-role-only.
- Admin settings now include a seven-day delivery schedule editor, delivery-specific closure-date management, slot duration, minimum notice and maximum orders per slot. Existing pickup schedule controls remain separate.
- Checkout builds separate pickup and delivery slot lists, applies each schedule/closure/lead-time/slot-duration setting, and filters reservations against the capacity for the selected fulfillment type. Delivery remains disabled until the owner configures the delivery schedule and enables it.
- Migration 0013 was applied successfully and verified in Supabase. GitHub commit `89729a10f3a32e1b0f2a9cad01669f43b8fcc116` contains the migration correction; commit `019c6af034197fe5aa8c836c35f3807c38298f78` contains the admin and checkout implementation.
- Render build for `019c6af` completed successfully, including Next.js compilation, TypeScript validation and static page generation. At the last deployment check, Render was still in the update/deploy stage; do not claim the commit is live until a successful live deployment is confirmed.
- Live store check: zero delivery weekday rows are configured and `ordering.delivery_enabled` remains false. No delivery orders were created and no pickup hours/capacity or existing customer/order data were changed.
- Remaining delivery work: add and validate a dedicated failed-delivery outcome and permitted transition rules; verify slot/capacity behavior under concurrent requests; run authorized staff/customer browser tests; configure actual delivery days and operational policy before enabling delivery.


## Cloudflare Turnstile checkout protection (2026-12-17)

- Checkout already renders the Cloudflare Turnstile widget with action `guest_checkout` and submits its single-use response token with the existing guest-order server action.
- The server action calls Cloudflare Siteverify before the phone rate limit and before the service-role `create_order()` RPC. Failed, expired, missing, replayed, or unverifiable tokens block order creation. No order is created before verification succeeds.
- The server requires `success === true`, action `guest_checkout`, and an exact hostname match against the comma-separated server environment variable `TURNSTILE_HOSTNAMES`. Production is configured for `nova-u7yt.onrender.com`; local development should use `localhost,127.0.0.1` in its own local environment.
- Public widget key is configured as `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Secret remains server-only. Code accepts `TURNSTILE_SECRET_KEY` (canonical) and `TURNSTILE_SECRET` (legacy compatibility alias); do not expose either secret to the browser or commit it.
- Render environment variable names were checked without reading their values. The existing `TURNSTILE_SECRET` was preserved. `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and `TURNSTILE_HOSTNAMES=nova-u7yt.onrender.com` were added without triggering a separate deploy. Code commit `ca3d5c1241c132242a9309f21c44f611c6924501` triggers the normal Render auto-deploy from `main`.
- End-to-end verification with a fresh real token and replay rejection is still required. Do not claim checkout protection is fully validated until both behaviors are exercised against the deployed checkout. Do not create a real production order merely to test Turnstile.


## Cloudflare Turnstile — checkout protection (2026-12-17)

### Implemented
- Configured the public Turnstile Site Key in Render as `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; the key is public and is not a secret.
- Configured `TURNSTILE_HOSTNAMES=nova-u7yt.onrender.com` in Render to bind verification to the production hostname.
- Kept the existing server-only `TURNSTILE_SECRET` environment variable. Updated checkout server action to accept `TURNSTILE_SECRET_KEY` as the preferred name and `TURNSTILE_SECRET` as a backward-compatible alias.
- Hardened server-side Siteverify checks: require Cloudflare success, the expected `guest_checkout` action, and exact hostname membership in the configured allowlist before order creation.
- Documented local hostname configuration (`localhost,127.0.0.1`) in `.env.example` and setup instructions in `README.md`.
- Recorded architecture/security decisions in `docs/DECISIONS.md`.

### Verification and deployment
- Render environment variable names were inspected without reading or exposing their values. The existing secret was preserved; public site key and hostname allowlist were added.
- Changes committed to `main`; relevant implementation commit: `abde3af35d87f90f2479b07497655f20c397e5b3` (see GitHub history for subsequent documentation commits).
- At handoff, Render deployment and GitHub CI were still being checked; do not assume the latest changes are live until Render reports a successful deploy.
- Real-browser end-to-end verification with a fresh Turnstile token and replay rejection remains outstanding. Do not create a real production order solely for testing.

### Operational notes
- Never put `TURNSTILE_SECRET` or `TURNSTILE_SECRET_KEY` in client code, logs, screenshots, or Git.
- If rotating the secret, update the Render environment variable only; no source-code change is required when using either supported name.
- Checkout must fail closed if the secret is missing, Siteverify errors, the token is invalid/expired/replayed, the action differs, or the hostname is not allowlisted.


## 2026-12-17 — Customer-selectable storefront theme

**Decision:** Provide a light/dark theme toggle in the customer storefront's top bar. Persist the choice locally in the customer's browser using the `nova-theme` localStorage key; default to light when no saved preference exists. Apply a saved dark class before the first page paint to minimize theme flash. The preference is device/browser-specific, is not stored in customer accounts or the database, and does not affect the admin dashboard. Reuse the existing class-based Tailwind dark mode and CSS tokens rather than adding a theme dependency.


## 2026-12-18 — Sticky customer storefront header

**Decision:** Keep the announcement strip, storefront header actions (including the cart), and category navigation visible at the top while the customer scrolls. Implement this with a single sticky wrapper and an appropriate stacking level; do not introduce a separate floating cart or duplicate cart state. This is a presentation-only change and does not alter checkout behavior.
