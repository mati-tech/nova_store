# Nova Market — Improvement Plan for AI Coding Agents

> **Project goal:** Turn Nova Market into a reliable, premium online grocery store for real customers of the Nova Market supermarket in Schiltigheim, France.
>
> **Product direction:** Premium European grocery experience; mobile-first, accessible, fast, trustworthy, and easy for store staff to operate.
>
> **Primary stack:** Next.js App Router, strict TypeScript, Tailwind/shadcn, Supabase, Render.

## Working rules

1. Read `README.md`, `docs/DECISIONS.md`, and this file before substantial work.
2. Inspect the current branch and source code; documentation is intent, code is reality.
3. Work in small, reviewable phases. Never rewrite the whole app without a clear need.
4. Never invent business policies, products, prices, stock, delivery coverage, opening hours, or legal claims.
5. Never expose secrets. Keep service-role Supabase access server-only and enforce authorization with server checks and RLS.
6. Money is integer cents. The server recalculates order totals from current database prices.
7. Update tests and docs with implementation changes. Report what was tested and what remains unverified.

## Product and design standards

- French-only interface unless the owner explicitly changes that decision.
- Premium, warm, modern grocery identity; preserve the approved Nova Market logo and green/orange brand roots.
- Mobile-first layouts, accessible contrast, keyboard focus, semantic landmarks, clear empty/loading/error states.
- Avoid fake product cards, reviews, discounts, stock levels, delivery promises, and unconfirmed business hours.
- Keep pages fast: optimize images, avoid unnecessary client components, and minimize dependencies.

## Business and data integrity

- Product prices and order totals are authoritative on the server.
- Store all money as safe integer cents; never use floating-point currency arithmetic.
- Validate quantity according to unit type: whole quantities for pieces and finite non-negative fractional quantities for weight.
- Pickup is free only where the current documented policy says so. Delivery must use configured fees/zones/minimums, not browser-submitted values.
- Validate product availability and price again at checkout.
- Preserve order item name, SKU, unit, and unit price snapshots so historical orders remain accurate after catalog edits.
- Store timestamps in UTC and display them in Europe/Paris.
- Use database constraints and transactions for stock and order transitions.

## Security standards

- Enable RLS on every customer-facing table.
- Public users may read only active/published catalog data.
- Customers may read their own profile and orders; staff/admin access must be checked server-side and mirrored in RLS.
- Never trust client-supplied role, price, order total, stock, or fulfillment eligibility.
- Service-role key is server-only; never import its client into browser code.
- Refresh Supabase sessions in Next middleware, but do not mistake session refresh for route authorization.
- Validate inputs with Zod at every server boundary; rate-limit sensitive public endpoints.
- Protect uploads by MIME type, size, ownership, and storage policies.

## Customer experience

- Homepage should clearly communicate the store and direct visitors to useful next steps.
- Catalog: categories, search, filters, product details, unit/weight labels, availability, and clear empty states.
- Cart: persistent state, quantity controls, remove/undo, price summary, and clear fulfillment choice.
- Checkout: contact details, fulfillment validation, slot capacity, authoritative price recheck, and explicit confirmation.
- Order confirmation and status should be understandable in French.
- Do not expose ordering UI until a real catalog and checkout backend exist.

## Staff experience

- Role-aware admin dashboard for orders, catalog, stock, and store settings.
- Order workflow must use explicit allowed transitions and an audit trail.
- Product edits should validate price, unit, VAT category, SKU uniqueness, and publication state.
- Settings changes must be validated and audited; owner-editable branding must not permit unsafe CSS/HTML injection.

## Engineering quality gates

- `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` pass.
- Unit tests cover pricing, validation, and state transitions.
- E2E tests cover mobile navigation, catalog discovery, cart, checkout validation, and admin access.
- CI uses the exact pnpm version pinned in `package.json`.
- Never claim production-ready until security, data integrity, monitoring, backups, and operational workflows are checked.

## Phased roadmap

1. **Scaffold and foundations:** repository setup, CI, pricing primitives, brand tokens.
2. **Premium storefront:** homepage, responsive shell, trustworthy store information.
3. **Supabase security foundation:** session refresh, server-only admin client, schema and RLS.
4. **Catalog management:** categories, products, images, publication and stock controls.
5. **Customer catalog:** search, category browsing, product details and availability.
6. **Cart and checkout:** validated cart, fulfillment rules, authoritative totals, order creation.
7. **Staff operations:** secure order dashboard, status transitions, catalog/stock management.
8. **Notifications and operations:** email, audit logs, monitoring, backups.
9. **PWA and SEO:** installability, offline-safe shell, metadata and structured data.
10. **Optional payments:** integrate Stripe only after owner confirms payment requirements.

## Current implementation status — 2026-12-16

### Phase 1: premium storefront and pricing foundation

- Replaced the temporary landing page with a responsive French homepage and premium visual direction.
- Hardened integer-cent pricing validation, unit quantity rules, fulfillment validation, and overflow handling.
- Added pricing unit tests.
- Fixed duplicate pnpm version configuration in GitHub Actions.

### Phase 1.5: Supabase security foundation

- Added `src/middleware.ts` to refresh Supabase auth cookies with `auth.getUser()`.
- Marked `src/lib/supabase/admin.ts` with `server-only` to prevent accidental client-side imports.
- Middleware refresh is not authorization. Protected routes still need server-side role checks and database RLS.

### Remaining work and owner input

- No product catalog, cart, checkout, order persistence, schema migrations, admin dashboard, or live fulfillment workflow is implemented yet.
- Confirm opening hours, catalog source, pickup workflow/capacity, delivery enablement/zones/fees/minimum, payment methods, and customer checkout requirements.
- Run and verify CI, typecheck, unit tests, and production build before merging.
