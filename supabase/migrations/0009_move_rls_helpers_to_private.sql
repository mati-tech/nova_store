-- Phase 8 security: keep authorization helpers out of the exposed public API schema.
-- RLS policies still need to invoke these helpers, so expose only schema usage and
-- function execution to the database roles; the private schema is not a PostgREST API schema.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated;

create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select p.role
  from public.profiles as p
  where p.id = auth.uid();
$$;

create or replace function private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select coalesce(private.current_user_role() = 'owner'::public.user_role, false);
$$;

create or replace function private.is_staff()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, pg_temp
as $$
  select coalesce(private.current_user_role() in ('owner'::public.user_role, 'staff'::public.user_role), false);
$$;

revoke all on function private.current_user_role() from public;\nrevoke all on function private.is_owner() from public;\nrevoke all on function private.is_staff() from public;\n\ngrant execute on function private.current_user_role() to anon, authenticated;
grant execute on function private.is_owner() to anon, authenticated;
grant execute on function private.is_staff() to anon, authenticated;

-- Repoint every policy that used the exposed public helpers.
alter policy audit_log_owner_read on public.audit_log
  using (private.is_owner());

alter policy categories_public_read on public.categories
  using (is_active or private.is_staff());
alter policy categories_staff_write on public.categories
  using (private.is_staff()) with check (private.is_staff());

alter policy delivery_zones_owner_write on public.delivery_zones
  using (private.is_owner()) with check (private.is_owner());
alter policy delivery_zones_public_read on public.delivery_zones
  using (is_active or private.is_staff());

alter policy order_items_read on public.order_items
  using (exists (
    select 1 from public.orders as o
    where o.id = order_items.order_id
      and (o.customer_id = auth.uid() or private.is_staff())
  ));

alter policy order_status_history_read on public.order_status_history
  using (exists (
    select 1 from public.orders as o
    where o.id = order_status_history.order_id
      and (o.customer_id = auth.uid() or private.is_staff())
  ));

alter policy orders_customer_read on public.orders
  using (customer_id = auth.uid() or private.is_staff());

alter policy products_public_read on public.products
  using (is_active or private.is_staff());
alter policy products_staff_write on public.products
  using (private.is_staff()) with check (private.is_staff());

alter policy profiles_owner_all on public.profiles
  using (private.is_owner()) with check (private.is_owner());
alter policy profiles_self_select on public.profiles
  using (id = auth.uid() or private.is_staff());
alter policy profiles_self_update on public.profiles
  using (id = auth.uid())
  with check (id = auth.uid() and role = private.current_user_role());

alter policy settings_owner_write on public.settings
  using (private.is_owner()) with check (private.is_owner());
alter policy settings_public_read on public.settings
  using (is_public or private.is_staff());

alter policy store_closures_owner_write on public.store_closures
  using (private.is_owner()) with check (private.is_owner());
alter policy store_hours_owner_write on public.store_hours
  using (private.is_owner()) with check (private.is_owner());

alter policy store_stock_staff_write on public.store_stock
  using (private.is_staff()) with check (private.is_staff());

alter policy stores_owner_write on public.stores
  using (private.is_owner()) with check (private.is_owner());
alter policy stores_public_read on public.stores
  using (is_active or private.is_staff());

-- Keep the status RPC's authorization check on the internal helper as well.
create or replace function public.change_order_status(
  p_order_id uuid,
  p_to_status public.order_status
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_from public.order_status;
begin
  if not private.is_staff() then
    raise exception 'NOT_AUTHORIZED';
  end if;

  select status into v_from
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if not public.is_valid_status_transition(v_from, p_to_status) then
    raise exception 'INVALID_TRANSITION:% -> %', v_from, p_to_status;
  end if;

  update public.orders
  set status = p_to_status
  where id = p_order_id;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by)
  values (p_order_id, v_from, p_to_status, auth.uid());
end;
$function$;

-- These helpers are no longer public RPC endpoints. RLS uses private.* instead.
revoke all on function public.current_user_role() from public, anon, authenticated;
revoke all on function public.is_owner() from public, anon, authenticated;
revoke all on function public.is_staff() from public, anon, authenticated;
