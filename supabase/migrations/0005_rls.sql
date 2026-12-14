-- ============================================================
-- Nova Market — 0005 row level security
-- RLS on every table (default-deny). service-role bypasses RLS.
-- ============================================================

alter table profiles             enable row level security;
alter table settings             enable row level security;
alter table stores               enable row level security;
alter table store_hours          enable row level security;
alter table store_closures       enable row level security;
alter table categories           enable row level security;
alter table products             enable row level security;
alter table store_stock          enable row level security;
alter table delivery_zones       enable row level security;
alter table orders               enable row level security;
alter table order_items          enable row level security;
alter table order_status_history enable row level security;
alter table audit_log            enable row level security;

-- profiles
create policy profiles_self_select on profiles
  for select using (id = auth.uid() or is_staff());
create policy profiles_self_update on profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and role = current_user_role());
create policy profiles_owner_all on profiles
  for all using (is_owner()) with check (is_owner());

-- settings
create policy settings_public_read on settings
  for select using (is_public or is_staff());
create policy settings_owner_write on settings
  for all using (is_owner()) with check (is_owner());

-- stores / hours / closures
create policy stores_public_read on stores for select using (is_active or is_staff());
create policy stores_owner_write on stores for all using (is_owner()) with check (is_owner());
create policy store_hours_public_read on store_hours for select using (true);
create policy store_hours_owner_write on store_hours for all using (is_owner()) with check (is_owner());
create policy store_closures_public_read on store_closures for select using (true);
create policy store_closures_owner_write on store_closures for all using (is_owner()) with check (is_owner());

-- categories / products / stock
create policy categories_public_read on categories for select using (is_active or is_staff());
create policy categories_staff_write on categories for all using (is_staff()) with check (is_staff());
create policy products_public_read on products for select using (is_active or is_staff());
create policy products_staff_write on products for all using (is_staff()) with check (is_staff());
create policy store_stock_public_read on store_stock for select using (true);
create policy store_stock_staff_write on store_stock for all using (is_staff()) with check (is_staff());

-- delivery zones
create policy delivery_zones_public_read on delivery_zones for select using (is_active or is_staff());
create policy delivery_zones_owner_write on delivery_zones for all using (is_owner()) with check (is_owner());

-- orders: customers read their own, staff read all. Writes go through RPCs only.
create policy orders_customer_read on orders
  for select using (customer_id = auth.uid() or is_staff());

create policy order_items_read on order_items
  for select using (
    exists (select 1 from orders o where o.id = order_items.order_id
            and (o.customer_id = auth.uid() or is_staff()))
  );

create policy order_status_history_read on order_status_history
  for select using (
    exists (select 1 from orders o where o.id = order_status_history.order_id
            and (o.customer_id = auth.uid() or is_staff()))
  );

create policy audit_log_owner_read on audit_log for select using (is_owner());
