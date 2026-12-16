# Decisions & assumptions

Short log of notable choices. Newest first.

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


## Phase 1 — Premium storefront and pricing foundation (2026-12-16)

**Implemented on branch `feature/premium-storefront-phase-1`**

- The temporary landing page was replaced with a responsive French homepage using a warm neutral background, deep-green brand surfaces, clearer typography, and improved mobile layout.
- Existing logo asset is reused. No sample products, prices, stock counts, opening hours, or unsupported delivery promises are fabricated.
- Pricing validates safe integer cents, finite quantities, whole-number piece quantities, non-negative delivery fees, supported fulfillment methods, and arithmetic overflow.
- Unit tests cover the added validation paths.

**Scope boundary:** this phase does not yet implement catalog retrieval, cart persistence, checkout, order storage, Supabase migrations, admin tools, or real delivery/pickup scheduling. Those require the actual schema and confirmed store policies.
