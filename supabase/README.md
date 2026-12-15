# Supabase — Nova Market

**Project:** `nova` (org "mati-tech's Org"), region `eu-central-1`
**Project ref:** `qulvbwqyzuojasojselh`
**API URL:** `https://qulvbwqyzuojasojselh.supabase.co`

## Applying the schema to a fresh project

Run the migrations in order, then the seed:

```
supabase/migrations/0001_core.sql
supabase/migrations/0002_catalog.sql
supabase/migrations/0003_orders.sql
supabase/migrations/0004_functions.sql
supabase/migrations/0005_rls.sql
supabase/migrations/0006_storage.sql
supabase/migrations/0007_role_helper_execute.sql
supabase/seed.sql
```

Via the Supabase SQL editor (copy-paste each file), or with the Supabase CLI
(`supabase db push`). The live `nova` project has migrations `0001`–`0006`
applied; apply later migrations there as they are added.

## Fixing role-helper permission errors

The role helper functions are used inside RLS policies and need `EXECUTE`
permission for the `anon` and `authenticated` roles. Apply
`0007_role_helper_execute.sql` to an existing database if requests fail with
`permission denied for function is_staff`, `is_owner`, or `current_user_role`.

## Regenerating types after a schema change

```
supabase gen types typescript --project-id qulvbwqyzuojasojselh --schema public \
  > src/lib/supabase/database.types.ts
```

## Tables (13)

profiles, settings, stores, store_hours, store_closures, categories, products,
store_stock, delivery_zones, orders, order_items, order_status_history, audit_log

## Key functions

- `create_order(...)` — the only way orders are created; recomputes prices server-side.
- `change_order_status(order_id, to_status)` — staff-only; enforces the status state machine.
- `is_staff()` / `is_owner()` / `current_user_role()` — used inside RLS policies.
  Their `SECURITY DEFINER` bodies derive identity only from `auth.uid()`; they
  accept no caller-supplied user id.
