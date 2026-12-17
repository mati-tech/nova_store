# Nova Market — Improvement Plan for AI Coding Agents

> **Project goal:** Turn Nova Market into a reliable, premium online grocery store for real customers of the Nova Market supermarket in Schiltigheim, France.
>
> **Product direction:** Premium European grocery experience; mobile-first, accessible, fast, trustworthy, and easy for store staff to operate.
>
> **Primary stack:** Next.js App Router, React, TypeScript, Tailwind CSS, shadcn/ui, Supabase (PostgreSQL, Auth, Storage, Realtime), pnpm, and Render.
>
> **Important:** This document is an implementation guide, not proof that a feature already exists. Always inspect the current branch and code before changing anything. The repository may have advanced since this plan was written.

---

## 1. Instructions for the AI agent

Act as a senior full-stack engineer, product designer, security reviewer, and QA engineer.

1. **Inspect before editing.** Read `README.md`, `docs/DECISIONS.md`, `package.json`, migrations, source code, tests, and deployment configuration. Check the current `main` branch, recent commits, and working tree. The owner currently requests direct incremental commits to `main`.
2. **Establish the real state.** Compare implemented functionality with this plan. Do not assume a feature is missing just because an older document says it is planned.
3. **Preserve existing decisions** unless there is a concrete technical or business reason to change them. Document significant changes in `docs/DECISIONS.md`.
4. **Work in small, reviewable phases.** Do not attempt a massive rewrite. Complete one coherent feature at a time.
5. **Do not break working functionality.** Inspect callers and dependencies before changing interfaces, database schemas, or shared components.
6. **Never invent business rules.** If delivery areas, fees, minimum order, opening hours, pickup capacity, VAT treatment, cancellation rules, or product data are unknown, make them configurable where appropriate and record the question for the owner.
7. **Protect production data.** Never run destructive SQL, reset a database, delete records, or change production configuration without explicit authorization. Use migrations and safe defaults.
8. **Do not expose secrets.** Never commit API keys, service-role keys, passwords, private customer data, or production environment files.
9. **Test every meaningful change.** Run relevant tests, lint, typecheck, and production build. Add tests for new business logic and critical user journeys.
10. **Report honestly.** Distinguish implemented, tested, partially implemented, and not implemented. Never claim a deployment or external integration succeeded unless verified.

Before starting a phase, provide a short plan and list affected files/schema. After completing it, report changes, tests and results, migration/deployment steps, known limitations, and owner decisions still needed.

## 2. Product principles

- **Premium, not cluttered:** Strong food photography, calm layouts, clear hierarchy, consistent spacing, restrained motion, and a recognizable Nova Market identity.
- **Mobile-first:** Most shopping journeys must work comfortably on small screens.
- **Fast:** Keep pages responsive, minimize unnecessary client JavaScript, optimize images, and avoid expensive repeated queries.
- **Trustworthy:** Clear prices, availability, product information, delivery/pickup terms, and order confirmation.
- **Operationally practical:** Staff must be able to process orders and update products without developer help.
- **Accessible:** Keyboard support, visible focus, semantic HTML, readable contrast, labels, and useful error messages.
- **Maintainable:** Typed domain logic, reusable components, clear boundaries, migrations, tests, and documented decisions.

## 3. Priority order

Prioritize in this order:

1. Correctness, security, and data integrity.
2. Complete customer ordering journey.
3. Staff order processing and product/inventory management.
4. Premium responsive storefront and usability.
5. Notifications, SEO, analytics, and operational monitoring.
6. PWA enhancements, loyalty, saved lists, and other advanced features.

Do not spend time on decorative animations or advanced marketing features while ordering, stock, authorization, or payment correctness is incomplete.

## 4. Architecture and engineering standards

### Application structure

- Use Next.js App Router conventions consistently.
- Prefer Server Components for read-heavy pages; use Client Components only where interaction requires them.
- Keep database access and privileged operations on the server.
- Use Server Actions or Route Handlers with clear validation and authorization boundaries.
- Keep domain logic (pricing, order transitions, availability, delivery rules) separate from UI components.
- Avoid giant page components. Extract components and focused modules when they have a clear responsibility.
- Avoid unnecessary dependencies and premature abstraction.

### TypeScript and validation

- Keep TypeScript strict; avoid `any` unless justified and isolated.
- Validate all untrusted input on the server with Zod or an existing project-standard validator.
- Treat browser-supplied prices, totals, roles, stock values, discounts, and order statuses as untrusted.
- Use shared schemas where useful, but do not rely on client validation for security.

### Database and migrations

- PostgreSQL is the source of truth for products, prices, stock, orders, and settings.
- SQL migrations in `supabase/migrations/` are the schema source of truth.
- Use foreign keys, check constraints, unique constraints, indexes, and appropriate deletion behavior.
- Add indexes based on actual query patterns, especially product/category lookup, order history, status queues, and foreign keys.
- Use transactions or database functions for operations that must succeed or fail together.
- Store monetary amounts as integer cents (or another explicitly documented exact representation); never use floating-point arithmetic for money.
- Store timestamps consistently (UTC in the database) and convert to the store timezone, `Europe/Paris`, for display and business scheduling.
- Keep a clear audit trail for important order, payment, stock, and administrative changes.
- Make migrations safe to apply and review rollback implications. Never edit an already-applied migration as a substitute for a new migration.

### Supabase security

- Enable Row Level Security on every table exposed to client/API access.
- Write least-privilege policies and test both allowed and denied access.
- Customers may only access their own profile and orders, subject to the intended guest-checkout design.
- Staff/admin permissions must be checked server-side; hiding UI controls is not authorization.
- Keep `SUPABASE_SERVICE_ROLE_KEY` server-only. Never import the admin client into a Client Component or expose the key in browser bundles.
- Use the regular session-aware server client for normal user operations so RLS remains active.
- Validate uploaded file type, size, ownership, and storage path. Do not trust a filename or MIME type supplied by the browser alone.
- Review auth redirects, cookie handling, session refresh, account recovery, and access revocation.

## 5. Customer storefront — premium experience

### Global layout

Build a consistent responsive shell containing:

- Announcement strip for important store notices or promotions.
- Header with Nova Market logo, search, account, and cart.
- Desktop category navigation and a compact mobile navigation.
- Clear delivery/pickup information.
- Footer with store contact details, opening hours, legal pages, and customer support.
- Accessible mobile menu, dialogs, drawers, and focus management.

Use the existing brand colors as starting tokens: green `#259B07` and orange `#F5870C`. Check the actual logo and contrast before finalizing shades. Prefer a neutral warm background, readable text, and restrained accent colors. Do not use color alone to communicate status.

### Homepage

Build sections that can be managed through store settings where appropriate:

1. Hero banner with a clear shopping call to action.
2. Shop-by-category navigation.
3. Bestsellers / popular products.
4. Promotions and special offers.
5. New or seasonal products.
6. Store benefits: Click & Collect, delivery, product quality.
7. Store address, opening hours, and contact information.

Avoid making the homepage a wall of carousels. Prioritize clear product discovery and fast access to the catalog.

### Catalog and product cards

- Product listing with category navigation, search, sorting, and useful filters.
- Product cards with optimized image, name, price, unit/weight, availability, and quick-add controls.
- Show discounts transparently with valid original and current prices.
- Support quantity and unit distinctions such as piece, kg, g, litre, and ml.
- Handle products sold by variable weight explicitly; do not imply an exact final price if the final weight determines it.
- Provide useful empty, loading, and error states.
- Paginate or progressively load large result sets; do not fetch the entire catalog unnecessarily.
- Product detail pages should include descriptions, ingredients/allergens where applicable, origin where known, storage information where supplied, and verified halal claims only where substantiated.

### Search

- Search by product name and relevant synonyms.
- Debounce requests and avoid querying on every keystroke.
- Provide accessible suggestions and a clear no-results state.
- Preserve search/filter state in the URL where practical.
- Never expose private or unpublished products in public search.

### Cart and checkout

- Cart must persist appropriately across refreshes and, if supported, across sign-in.
- Show quantity, unit price, line total, subtotal, delivery/pickup fees, discounts, and final total clearly.
- Recalculate all totals on the server using current product prices and valid promotions.
- Re-check availability and price at checkout.
- Explain unavailable or changed products and let customers correct the cart.
- Collect only necessary customer information and validate it on the server.
- Make guest checkout vs account requirement an explicit business decision.
- Prevent duplicate order creation on retries (idempotency).
- Provide a clear confirmation page and order reference after successful order creation.

### Click & Collect and delivery

- Let customers choose an available fulfillment method.
- Show only valid pickup/delivery slots.
- Enforce opening hours, lead time, slot capacity, delivery zones, minimum order, and fees on the server.
- Use `Europe/Paris` for store scheduling and handle daylight-saving changes correctly.
- Prevent two customers from taking the last capacity in the same slot through race conditions.
- Make the delivery postcode/zone decision explicit and configurable.
- Do not promise delivery or pickup times until capacity has been confirmed.

### Customer account

When account functionality is implemented, include:

- Secure sign-up/sign-in and password recovery.
- Profile and contact details.
- Order history and order detail.
- Saved addresses, with appropriate privacy controls.
- Favorites and saved shopping lists as later enhancements.
- Reorder that rechecks current price and stock before adding products to cart.

## 6. Admin dashboard and store operations

The admin must be safe, efficient, and usable on tablet/desktop.

### Roles and access

Define a minimal role model, for example owner/admin and staff, based on actual business needs. Specify permissions for each role. Enforce them server-side and in database policies where applicable. Do not allow public sign-up to grant privileged roles.

### Dashboard

Show operationally useful information:

- New orders requiring attention.
- Orders being prepared and ready for pickup.
- Today's order count and sales, with clear definitions.
- Low-stock and unavailable-product alerts.
- Recent activity.

Avoid misleading metrics. Define whether sales means placed, paid, accepted, or completed orders.

### Product and category management

- Create, edit, archive, and manage products.
- Manage categories and display order.
- Upload, replace, and remove product images safely.
- Manage price, unit, stock, availability, descriptions, and product attributes.
- Validate required fields and prevent invalid negative prices or stock.
- Use archive/soft-delete behavior where historical orders need to retain product references.
- Record who changed important product or stock information when practical.

### Order management

Provide an order queue with filters and clear status labels. Support the actual operational lifecycle, for example:

`pending → confirmed → preparing → ready_for_pickup / out_for_delivery → completed`

Also define valid cancellation and failure transitions. The exact states must match the business process.

- Enforce valid transitions on the server; do not accept arbitrary status strings from clients.
- Record status history, actor, and timestamps.
- Show customer contact and fulfillment details only to authorized staff.
- Make new orders noticeable without requiring constant manual refresh.
- Realtime is a notification/update mechanism, not the only source of truth. Re-fetch authoritative order state when needed.
- Prevent accidental duplicate processing and make staff actions auditable.

### Settings and promotions

Allow authorized owners to manage store identity, logo, banners, colors, contact details, opening hours, fulfillment availability, delivery rules, pickup rules, and promotions. Validate settings and provide safe defaults. Preview changes before publishing where appropriate.

## 7. Critical business logic

These rules deserve isolated modules and focused tests.

### Pricing

- Use integer cents and explicit rounding rules.
- Calculate line totals, discounts, fees, tax display, and final totals on the server.
- Never trust totals sent by the browser.
- Snapshot product name, SKU/reference, unit, and unit price into order items so historical orders remain understandable after catalog edits.
- Define how promotions combine and whether discounts apply before or after tax with the business/accounting requirements confirmed.

### Inventory

Choose and document when stock is deducted or reserved. A robust approach may reserve stock for a limited checkout/order period and release it on expiry or cancellation, but do not implement this without a clearly defined business workflow.

- Make stock changes atomic.
- Prevent overselling under concurrent orders.
- Record stock movements with reason and reference to the relevant order/admin action.
- Handle cancellation, failed payment, refund, and order completion consistently.
- Define treatment for weighted products and substitutions with the owner.

### Payments

Stripe is optional and should only be introduced if the business chooses online payment.

If enabled:

- Create payment sessions/intents on the server.
- Verify webhook signatures.
- Treat verified webhook events, not the browser redirect, as authoritative payment confirmation.
- Store provider identifiers and payment state safely.
- Make webhook processing idempotent.
- Handle retries, delayed events, failures, refunds, and reconciliation.
- Never store card numbers or sensitive card data in the application database.

If payment is collected in-store/on delivery, model that method and its status explicitly instead of pretending an online payment occurred.

### Emails and notifications

Use Resend or the configured provider for transactional messages such as order confirmation and status updates. Send from server-side workflows, handle failures/retries, avoid duplicate messages, and do not expose provider keys. Notifications must not be the only record of an order.

## 8. Performance, SEO, and PWA

### Performance

- Use Next.js image optimization and appropriately sized modern image formats.
- Provide explicit image dimensions/aspect ratios to reduce layout shift.
- Avoid loading large original images into product grids.
- Cache public catalog data carefully and invalidate it after admin edits.
- Never accidentally cache personalized account, cart, checkout, or admin responses as public data.
- Use database query limits, pagination, and appropriate indexes.
- Minimize unnecessary client-side state and JavaScript.
- Test on a real mobile-sized viewport and a slower network profile.

### SEO and local discovery

- Unique titles and descriptions for home, category, and product pages.
- Canonical URLs and correct metadata.
- Sitemap and robots configuration.
- Open Graph/social sharing images.
- Structured data only when it accurately represents visible, current information.
- LocalBusiness information with correct store name, address, phone, and opening hours.
- Product structured data only when price and availability are accurate.
- Avoid indexing private admin, account, cart, and checkout pages.
- Create useful French content for local searches without keyword stuffing.

### PWA

Implement the service worker only after the core ordering journey is stable.

- Installability and correct app icons/manifest.
- Safe update behavior and a clear refresh prompt.
- Offline fallback for informational pages where useful.
- Do not claim checkout or stock availability works offline.
- Do not cache private customer or payment data in a way that exposes it on shared devices.
- Test install, update, and cache invalidation on supported browsers.

## 9. Security and privacy release gate

Before real customer data or payments are accepted, review:

- RLS enabled and tested on all exposed tables.
- Role checks on every privileged server operation.
- Service-role key and all secrets remain server-only.
- No secrets or personal customer data in Git history, logs, screenshots, or test fixtures.
- Server-side validation of every mutation.
- CSRF/origin protections appropriate to the chosen Next.js action/API design.
- Rate limits or abuse controls for sign-in, checkout, and public endpoints.
- Safe file upload validation and storage policies.
- Secure auth/session and password recovery behavior.
- No IDOR: users cannot access another customer's order by changing an ID.
- No unsafe HTML rendering or untrusted URL handling.
- Payment webhook signature and idempotency checks if payments are enabled.
- Privacy policy, cookie/analytics consent where required, data retention and deletion processes.
- French/EU consumer, privacy, food-information, and e-commerce obligations reviewed by the business with qualified advice. Do not invent legal compliance claims.

## 10. Testing and quality gates

For every phase:

- Run `pnpm lint` (or fix the script if incompatible with the installed Next.js version).
- Run `pnpm typecheck`.
- Run `pnpm test`.
- Run relevant Playwright tests.
- Run `pnpm build`.
- Check responsive behavior, keyboard navigation, loading/error/empty states.
- Add regression tests for every fixed bug.

Critical end-to-end scenarios should include:

1. Visitor browses categories and searches for a product.
2. Customer adds products and changes quantities.
3. Server recalculates totals correctly despite manipulated client values.
4. Customer completes the selected checkout/fulfillment flow.
5. Duplicate submit/retry does not create duplicate orders.
6. Concurrent checkouts cannot oversell the last item or slot.
7. Customer A cannot read or modify Customer B's order.
8. Staff can process an order only within their permissions.
9. Invalid order status transitions are rejected.
10. Product price/stock changes are reflected safely in an existing cart.
11. Payment webhook retries do not duplicate payment/order effects, if online payments are enabled.
12. Store settings and product changes update the public storefront correctly.

Use isolated test data and a non-production Supabase environment for automated tests. Never run destructive test cleanup against production.

## 11. Suggested implementation phases and exit criteria

### Phase 0 — Repository and risk audit

- Inspect the complete current repository and deployment configuration.
- Identify implemented, incomplete, missing, and risky areas.
- Check dependency compatibility, scripts, CI, environment variables, and current tests.
- Produce a prioritized issue list and update documentation.

**Exit:** A verified implementation inventory, risk list, and agreed next phase. No speculative rewrites.

### Phase 1 — Database, authentication, and authorization

- Review/complete schema and migrations.
- Implement RLS and role model.
- Secure server-side Supabase clients and session handling.
- Add test coverage for allowed and denied access.

**Exit:** Migrations apply cleanly in a test project; critical RLS and role tests pass.

### Phase 2 — Store settings and admin foundation

- Store profile, opening hours, fulfillment settings, brand settings.
- Admin layout and protected navigation.
- Product/category CRUD and secure image storage.

**Exit:** Authorized staff can safely manage store settings, categories, and products.

### Phase 3 — Premium storefront and catalog

- Responsive global shell and homepage.
- Category/product listing and product detail.
- Search, filters, sorting, images, and availability states.
- Metadata and basic SEO.

**Exit:** Customers can discover products on mobile and desktop with acceptable performance and accessibility.

### Phase 4 — Cart, pricing, and checkout

- Persistent cart.
- Server-authoritative pricing.
- Checkout validation and order creation.
- Idempotency and order item snapshots.

**Exit:** Complete tested order journey with correct totals and no duplicate orders.

### Phase 5 — Pickup, delivery, inventory, and order operations

- Slot/zone/fee rules.
- Atomic stock handling and movement history.
- Admin order queue and valid status transitions.
- Realtime updates and transactional notifications.

**Exit:** Staff can reliably fulfill real orders without overselling or losing order state.

### Phase 6 — Payment and production hardening

- Add online payments only if approved by the owner.
- Webhooks, retries, refunds, and reconciliation.
- Security, privacy, monitoring, backups, and incident procedures.

**Exit:** Production-readiness review completed; all critical risks resolved or explicitly accepted.

### Phase 7 — Growth features

Only after the core business works reliably:

- Favorites and saved shopping lists.
- Reorder.
- Loyalty/rewards.
- More advanced promotions.
- PWA installation and safe offline behavior.
- Analytics and conversion improvements.

**Exit:** Each enhancement has a measurable customer or operational benefit and does not compromise core reliability.

## 12. Business decisions requiring owner confirmation

Do not guess these values. Record answers in `docs/DECISIONS.md` and make them configurable when appropriate.

- Confirm store address, phone, email, and opening hours.
- Confirm delivery postcodes/zones, fees, minimum order, and delivery capacity.
- Confirm pickup lead time, slot length, and capacity.
- Confirm whether checkout requires an account or supports guests.
- Confirm accepted payment methods: online, in-store, cash on delivery, or combinations.
- Confirm cancellation, refund, substitution, and out-of-stock policies.
- Confirm stock deduction/reservation timing.
- Confirm product unit/weight handling, especially variable-weight goods.
- Confirm VAT/product tax classification with the business/accounting professional.
- Confirm which product claims and food information the store can substantiate.
- Confirm staff roles and who may change prices, stock, orders, and settings.
- Confirm privacy, retention, and customer support procedures.

The currently documented store timezone is `Europe/Paris`, and the documented initial address is 103 Route de Bischwiller, 67300 Schiltigheim. Verify these details with the owner before production use.

## 13. Definition of done

A task is not complete merely because the page renders.

A task is complete when:

- The intended user journey works.
- UI is responsive and accessible.
- Data is validated and authorized on the server.
- Database changes are migrated and safe.
- Loading, empty, error, and success states are handled.
- Relevant automated tests pass.
- Lint, typecheck, and production build pass (or any existing unrelated failure is clearly documented).
- No secrets or sensitive data are exposed.
- Documentation is updated.
- The agent reports exactly what was tested and what remains.

## 14. Required agent completion report

At the end of each task or phase, provide:

1. **Summary:** What changed and why.
2. **Files changed:** Important paths and purpose.
3. **Database:** Migration names and deployment instructions, if applicable.
4. **Security:** Authorization/RLS implications and checks performed.
5. **Tests:** Commands executed and actual pass/fail results.
6. **Build:** Production build result.
7. **Manual verification:** What still needs a human or owner to verify.
8. **Open decisions/risks:** Anything that blocks safe release.
9. **Next step:** The smallest logical next task.

---

**Final instruction:** Build a dependable supermarket operation first, then polish and extend it. Prefer secure, tested, understandable solutions over clever complexity. Never trade order correctness, customer privacy, or inventory integrity for visual effects or speed of implementation.


## 15. Repository-specific guidance (reviewed 2026-12-16)

This section reconciles the general roadmap above with the project's own documentation. If the code or newer decisions have changed, inspect the current branch and update this section rather than blindly following a stale snapshot.

### Product and language constraints

- The customer-facing product is **French-only**. Do not add English, Persian, Arabic, locale routing, RTL support, translation libraries, or translation tables unless the owner explicitly changes this decision.
- The intended business is an oriental / halal supermarket in Schiltigheim, France. Do not invent halal certification, ingredient/allergen data, product origins, or other claims. Display only information supplied and verified by the store.
- The reference website `taza-supermarche.fr` is design inspiration, not a source to copy wholesale. Create an original Nova Market identity and do not reuse third-party text, images, branding, or code without permission.
- Keep the existing logo-derived colors as initial design tokens: green `#259B07` and orange `#F5870C`. Check contrast and refine shades accessibly; keep the primary color configurable as documented.
- Respect the existing stack/version decisions in `docs/DECISIONS.md` and `package.json`. Do not upgrade Next.js, React, Tailwind, or major dependencies merely to use the newest version. Propose and test upgrades separately.

### Resolve the documented business-rule ambiguity

`docs/DECISIONS.md` currently says both pickup and delivery are offered, but its open questions still ask whether delivery should be enabled and what zones, fees, and minimum order apply. Treat delivery availability and its rules as **unconfirmed** until the owner confirms them. Do not expose a delivery option that cannot be fulfilled. Pickup is documented as free, but confirm operating hours and slot capacity before accepting live orders.

The documented defaults/assumptions are not verified production facts:
- Timezone: `Europe/Paris`.
- Initial address: 103 Route de Bischwiller, 67300 Schiltigheim.
- VAT-inclusive display and per-product VAT storage.
- Pickup slot length 30 minutes and lead time 60 minutes.
- Maximum orders per slot still requires confirmation.

Do not silently convert assumptions into hard-coded business rules. Keep appropriate values configurable and record owner confirmations in `docs/DECISIONS.md`.

### Follow the project's documented build sequence

Use the sequence in `README.md` as the project's canonical high-level order, refining it with the technical exit criteria in this file:

1. Phase 0 — Scaffold.
2. Phase 1 — Database and migrations.
3. Phase 2 — Authentication and setup wizard.
4. Phase 3 — Admin settings.
5. Phase 4 — Catalog administration.
6. Phase 5 — Customer storefront.
7. Phase 6 — Cart and checkout.
8. Phase 7 — Realtime admin orders.
9. Phase 8 — PWA.
10. Phase 9 — Hardening and production readiness.
11. Phase 10 — Optional Stripe online payments, only after the owner approves that payment model.

The README currently describes Stripe as Phase 10 (optional), and Serwist as Phase 8. Preserve those intended milestones or update README and this document together if the owner approves a different sequence. Do not make Stripe a prerequisite for accepting orders if the store chooses in-person/on-delivery payment.

### Known scaffold snapshot — do not mistake planned files for implemented features

At the time of this review, the `phase-0-scaffold` tree contained only these Markdown documents: `README.md`, `docs/DECISIONS.md`, and `improvement.md`.

The inspected tree included the initial App Router page, Supabase client/server/admin helpers, pricing utilities and tests, UI button, PWA manifest/icons, CI and Playwright/Vitest configuration. It did **not** show `supabase/migrations/`, `supabase/seed.sql`, completed settings/orders/validation modules, or an admin/storefront implementation. These may have been added after this snapshot or on another branch: always re-check before deciding work is missing.

The README's project-layout and database sections describe the intended structure; they do not prove those directories or migrations already exist. In particular:
- Verify the actual schema and migration history before designing Phase 1.
- Verify auth session refresh/middleware behavior. The server Supabase helper's comment refers to middleware handling cookie refresh; confirm the corresponding middleware/proxy implementation exists and is correct for the installed Next.js version.
- Check whether planned Serwist, Resend, and Stripe packages are actually installed before writing integration code.
- The landing page in the scaffold was explicitly temporary. Replace it only after confirming what has been implemented since the scaffold snapshot.

### Documentation maintenance

When implementation changes project reality:
- Update `README.md` so setup steps, scripts, environment variables, project structure, deployment, and phase status match the code.
- Update `docs/DECISIONS.md` for approved architectural and business decisions, including date and rationale.
- Update this `improvement.md` only when priorities, constraints, architecture, or acceptance criteria materially change. Do not turn it into a duplicate README or a daily progress log.
- Keep secrets out of all documentation and examples. Use placeholder values for environment variables.


## 16. Current implementation snapshot — verified 2026-12-16

This section supersedes the older scaffold snapshot in section 15. The live `main` branch is now a substantially implemented application; inspect the current tree before planning any feature as missing.

### Confirmed implementation
- GitHub default branch is `main`; Render service `nova` auto-deploys from `main`.
- Next.js storefront includes homepage, category/product routes, product search, a local-storage guest cart, Click & Collect checkout UI, order confirmation and a staff admin area.
- Admin features include catalog/product editing, image upload, stock availability toggles, settings, opening hours, closures, team management, and order status operations.
- PWA manifest, service worker, offline route, and install prompt exist.
- Supabase project `nova` is active. The live public schema has 13 tables and RLS enabled on all 13. It currently has 49 active products, 9 active categories, one stored product image, one existing order record, and one owner/staff profile. Do not edit or delete existing data while improving the UI.
- Storage bucket `product-images` is public, permits JPEG/PNG/WebP/AVIF, has a 5 MiB limit, and currently contains one object.
- Supabase migration history contains migrations 0001–0009. Migration `0010_checkout_abuse_protection.sql` exists in Git but is NOT applied to the connected database.
- Render service environment variable names currently include the Supabase URL, anon key, service-role key, site URL and Node version. Turnstile site/secret keys are not configured, so checkout is expected to remain blocked until configured.
- Latest checked Render deployment for commit `71c0c68d20bffe7041680a4c5ab13b5d16225b95` is live. This is a deployment check, not an end-to-end browser acceptance test.

### Current issues / priorities
1. Finish safe checkout rollout: review migration 0010, obtain explicit owner approval after a verified backup, apply and verify it, and configure both Cloudflare Turnstile variables. Until then, do not accept public orders or claim abuse protection is active.
2. Verify the complete customer flow in a browser without submitting an order; investigate any exact runtime errors.
3. Improve the customer storefront incrementally: cart visibility/count, accurate pickup-only copy, product image coverage using only verified product matches, mobile navigation, accessibility and metadata.
4. Review Supabase security findings. Public `create_order()` is still executable by anon/authenticated because migration 0010 is unapplied; the current server action uses the service-role client, but direct RPC exposure remains a release blocker. Leaked-password protection is disabled and needs owner-side Auth configuration.
5. Address query/index/RLS performance findings only after validating the policies and query plans; do not remove indexes simply because the current low-volume project has not used them yet.

### Development workflow
The owner explicitly requests small, meaningful, verified commits directly to `main` while the product is under development. Do not use feature branches or PRs for routine changes unless the owner changes this instruction. Update `AGENTS.md`, `docs/DECISIONS.md`, and this plan whenever project priorities or implementation status materially change. Do not perform destructive DB operations, create test orders, or apply migration 0010 without explicit owner approval.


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


## Product image handling — implemented upload baseline

- Admin uploads accept JPEG, PNG, WebP and AVIF source images up to 10 MiB.
- The admin browser converts each selected image to an 800 × 800 WebP, keeps the full product visible on a neutral background, and compresses output to 500 KiB or less before submission.
- The server action only stores WebP with the RIFF/WEBP signature and a 500 KiB size ceiling, using a .webp storage key and image/webp content type.
- Existing stored images are left untouched. New uploads use the standard automatically.
- Follow-up hardening: add trusted server-side decoding/re-encoding and dimension checks (e.g. with a maintained image-processing library) so API clients cannot bypass the browser conversion. Add automated tests for orientation, transparent PNGs, very wide/tall images, malformed files and size limits.
- Do not bulk-assign the supplied photo ZIP without a reviewed product-to-image mapping and rights review; the archive includes questionable/mismatched results and watermarks.


## Current implementation snapshot — staff operations dashboard (2026-12-16)

- Admin landing page now provides operational counts for new, accepted/preparing, ready, and total orders.
- Shows the six most recent orders with order number, customer, Paris-local timestamp, status, and total. Links into the existing order queue.
- Quick links expose the existing catalog, team, and owner settings pages according to the current role.
- This is a read-only dashboard improvement; it does not create or modify customer, order, stock, or payment data.


## Completed: catalogue administration usability (2026-12-16)

- Replaced the long always-open product form list with compact product cards and an on-demand editor.
- Added name/SKU/barcode search, category and visibility filters, summary counts, and a collapsible category-management area.
- Preserved existing save, upload, stock, and archive server actions.
- Next catalogue improvements: pagination/server-side search for larger catalogues, bulk category/visibility actions with confirmation, and clearer save/error feedback.


## Staff order operations — current progress (2026-12-16)

- The admin order queue now uses compact order summaries and links to a dedicated detail page.
- The detail page displays customer contact, pickup/fulfillment slot, item snapshots and optional item notes, authoritative totals, payment state, and status history.
- Status changes continue through the existing database function and staff authorization checks. No order creation or live business-data changes were performed.
- Remaining Phase 5 work: staff-only internal notes with audit logging, order search and pagination, and authorized browser verification. Inventory reservation and delivery rules require separate business-policy review.


## Staff order queue follow-up (2026-12-16)

- Added search by order number, customer name, and phone, plus server-side pagination (20 orders per page) while preserving status filters.
- Added staff-only private order notes using the existing `orders.staff_note` field, with revision history in the existing `audit_log` table.
- No schema migration or test order was required.
- Remaining: verify search/pagination edge cases, note access and audit history, and status transitions in an authorized browser session. Then review inventory/slot correctness.


## Inventory and pickup operations — first implementation (2026-12-16)

- Added /admin/inventory with per-store availability controls, product search, category and status filters, and availability summary metrics.
- Surfaces products with no store_stock row: checkout currently treats these as available. Staff can confirm availability or mark a product out of stock.
- Availability changes are staff-authorized and create audit-log records with previous and new states.
- No stock rows were bulk-created, no quantities were changed, no order was created, and no schema migration was applied.
- The existing numeric stock quantity has no agreed unit/reservation/decrement semantics; keep it out of the UI until the owner defines the policy.
- Pickup slot settings are already present and the database RPC serializes order creation per store and enforces capacity. Further work should prevent full slots from being offered in the checkout UI and verify DST/opening-hour/closure behavior.
- Owner review needed: the live store row has delivery enabled while the ordering setting disables delivery. Checkout remains pickup-only; reconcile before delivery is offered.


## Home delivery and online card payment — in progress (2026-12-17)

Owner-approved direction: add home delivery checkout and online card payment while preserving Click & Collect.

**Verified existing foundation**
- Database already has delivery zones (currently zero configured), postcode arrays, delivery fees, minimum basket values, order delivery-address JSON snapshots, fulfillment type and online payment enums.
- Store ordering configuration still disables delivery. Current checkout remains pickup-only.
- Hardened order-creation RPC currently rejects `online` payment methods; this must remain fail-closed until the payment lifecycle is implemented.

**Implementation work**
- [ ] Add delivery checkout with address validation and saved details on the same browser/device (explicit consent; editable and clearable).
- [ ] Add owner/staff management for delivery zones, postcodes, fees and minimum basket amounts.
- [ ] Add delivery date/time slot availability and capacity validation on both server and database.
- [ ] Add secure Stripe Checkout session creation, webhook signature verification, idempotent payment state updates, failed/abandoned payment handling and refunds.
- [ ] Update admin order details/queue for delivery addresses, fulfillment stages and payment status.
- [ ] Add tests for address validation, zone matching, slot capacity, payment callbacks and duplicate webhook delivery.
- [ ] Verify CI, Render deployment and a provider test-mode payment before enabling live payments.

**Owner decisions still required before delivery can be enabled**
- Supported French postcodes/communes.
- Delivery fee and free-delivery threshold (if any).
- Minimum order amount.
- Delivery days, hours, lead time and maximum orders per slot.
- Who performs deliveries and the operational status workflow.
- Policy for unavailable/substituted/weighted products and failed delivery attempts.

**Security and data rules**
- Guest checkout remains available; phone is required for delivery and email remains optional.
- Browser storage is only a convenience and is not an identity mechanism. Never use an unverified phone number to disclose saved customer data.
- Supabase order records retain the address snapshot used for each order. Apply least-privilege RLS and a documented GDPR retention/deletion policy.
- Never store card numbers/CVV. Do not enable online payments by changing a settings checkbox alone.
- No live delivery/payment setting or existing order/customer/stock record was changed in this status update.


### Completed baseline: remember guest contact details (2026-12-17)

- [x] Add opt-in same-device browser storage for customer name, phone and optional email.
- [x] Prefill contact details on the next checkout on that browser/device.
- [x] Allow customers to opt out and clear saved contact details.
- [ ] Extend the same behavior to delivery address fields when delivery checkout is implemented.


## Home delivery — implementation progress (2026-12-17)

- [x] Owner approved delivery alongside Click & Collect.
- [x] Migration 0012: active custom delivery zones override store-wide default delivery fee/minimum; other valid French postcodes use the default.
- [x] Verified order-creation RPC remains executable by service_role only (not anon/authenticated).
- [x] Checkout supports pickup/delivery selection, French delivery address validation and existing time-slot selection.
- [x] Admin ordering settings include default delivery fee and minimum basket.
- [x] Staff order detail displays the delivery address snapshot.
- [x] Customer can opt in to remember contact and delivery address details on the same device.
- [x] Resolve lint/type/build checks; GitHub CI passed and the current Render deploy is live (commit `0b55a6d`).
- [ ] Owner must set/confirm delivery fee, minimum basket, days/hours, capacity and driver workflow before enabling delivery.
- [ ] Implement Stripe Checkout and webhook only after client credentials are supplied; keep online payments disabled meanwhile.

## Phase 1 — delivery operations status (2026-12-17)

- [x] Verify existing owner-only delivery-zone CRUD in Admin settings.
- [x] Fix French postcode parsing and add unit tests for separators, invalid/duplicate values and the per-zone limit.
- [x] Render saved delivery address components on separate lines in staff order details.
- [x] Keep the current delivery workflow mapped to existing order statuses (ready = en route, completed = delivered).
- [ ] Add a dedicated failed-delivery outcome and transition rules (requires a reviewed database migration).
- [ ] Decide whether delivery needs independent daily hours and per-slot capacity instead of sharing store opening hours and the current order-slot limit.
- [ ] Confirm delivery operating days, hours, fees, minimum basket and delivery coverage before enabling delivery.


## Current implementation handoff — independent delivery scheduling (2026-12-17)

### Completed
- Supabase migration `0013_independent_delivery_schedule.sql` applied. New tables: `delivery_hours` and `delivery_closures`; owner-write RLS; delivery-specific settings are stored in the existing ordering JSON.
- Database order creation validates delivery hours, closures, lead time, slot alignment and delivery capacity separately from pickup. Pickup scheduling/capacity remains unchanged.
- Admin settings include delivery weekday hours, delivery closure dates, slot duration, minimum notice and per-slot maximum orders.
- Checkout computes independent pickup and delivery slot lists and filters active reservations separately by fulfillment type.
- Delivery remains disabled until the owner configures a real schedule and enables it.

### Verification and deployment state
- Supabase migration applied and schema/function presence verified.
- Render production build for commit `019c6af034197fe5aa8c836c35f3807c38298f78` completed compilation, TypeScript validation and static page generation. Deployment had not yet been confirmed live at the last check.
- No test orders or live business records were created/changed.

### Next work
1. Inspect order status enum and transition RPC; add a distinct failed-delivery state and safe transition/audit handling.
2. Add automated tests for delivery schedule generation, separate capacity and closed dates; exercise concurrent order attempts against database capacity.
3. Browser-test admin schedule CRUD and customer checkout for both fulfillment modes after deployment is verified.
4. Configure real delivery hours, closure policy, fees/minimums and coverage before enabling delivery.
5. Continue inventory correctness: define quantity units and reservation/deduction/release rules before implementing automatic stock movements.

### Documentation rule
Keep this file as the living implementation roadmap and handoff, and record durable architecture/business decisions and applied migration details in `docs/DECISIONS.md`. Source code and SQL migrations remain the actual implementation; Markdown documents describe status and rationale and must not be treated as proof without checking the code/database.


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


## Storefront light/dark theme (2026-12-17)

- Added a theme control to the storefront top bar. Customers can switch between light and dark appearance.
- The selected theme is saved in browser localStorage under `nova-theme` and restored on later visits on the same browser/device.
- The root layout applies a saved dark preference before the page paints to reduce a light-theme flash on reload.
- Reuses the existing Tailwind class-based dark mode and CSS design tokens in `globals.css`; no dependency or database change was needed.
- This is a customer-side preference only; it does not change admin/store settings or affect other customers.
- Verify contrast and any remaining hard-coded light-only decorative surfaces across all storefront routes during browser QA.


## Sticky storefront header (2026-12-18)

- Made the storefront announcement strip, main header (including the cart and theme controls), and category navigation sticky together at the top of the viewport.
- Added a stacking level and subtle shadow so the header remains visible and visually separated while customers scroll through the catalog and product pages.
- Presentation-only change; no checkout, cart state, database, or customer data behavior changed.
- Verify on narrow mobile screens that the sticky header does not consume excessive viewport height and that all controls remain reachable.
