## Main branch verified state and rollout gates (2026-12-16)

- GitHub default branch is verified as `main`. Render service `nova` is configured to auto-deploy from `main`.
- Owner-approved workflow: direct, incremental commits to `main` while the store is under development. Keep changes small and verify CI/Render separately.
- Supabase project `nova` is active and healthy. All 13 public tables have RLS enabled. Current counts: 49 active products, 9 active categories, one product image, one existing order record, one owner/staff profile. Storage bucket `product-images` is public with a 5 MiB limit and JPEG/PNG/WebP/AVIF MIME restrictions.
- Database migration history currently contains 0001–0009. Migration 0010 is present in Git but not applied. The live `public.create_order()` SECURITY DEFINER RPC remains executable by `anon` and `authenticated`; this is a release blocker until the migration is reviewed, applied with explicit owner approval after a verified backup, and verified.
- Render environment variable names include Supabase credentials and site URL; Cloudflare Turnstile site/secret keys are absent. Checkout is intentionally fail-closed without them.
- Supabase Auth leaked-password protection is disabled per the security advisor. Enable it in Auth settings before launch.
- Performance advisor findings include unindexed foreign keys, auth RLS initplan warnings, unused indexes and multiple permissive policies. Review semantics and query plans before changing them; low-volume unused-index reports are not sufficient reason to drop indexes.
- Current storefront is French-only and pickup-only. Delivery and online payments remain disabled. Do not change those business rules without owner confirmation.
- No database rows, migrations, secrets, Auth configuration or Render settings were changed during this inspection.

## Storefront cart visibility and metadata accuracy (2026-12-16)

- Added a cart link indicator that reflects the number of distinct products after localStorage hydration. The count is exposed in the accessible link name; the visual badge is hidden from assistive technology to avoid duplicate announcements.
- Corrected the global French metadata description: it now describes Click & Collect pickup only and no longer advertises delivery, which is currently disabled.
- Added a regression test for the hydrated cart count.
- No pricing, order, stock, Supabase schema/data, or business fulfillment behavior changed.

## Follow-up verification — storefront cart indicator (2026-12-16)

- Commit `55ec6fe711530a2d0ea0ad0d7215d3867195afeb` adds a product-count badge and accessible count label to the cart link, and corrects global metadata so it advertises Click & Collect pickup only.
- Added a unit regression test for cart count after localStorage hydration.
- No business fulfillment, pricing, database, or order behavior changed.
- CI install/lint/typecheck/unit tests passed at the last check; build was still running. Render was building the same commit at the last check.
