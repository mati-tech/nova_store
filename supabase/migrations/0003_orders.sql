-- ============================================================
-- Nova Market — 0003 orders
-- delivery_zones, orders, order_items, order_status_history, audit_log
-- ============================================================

create table delivery_zones (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  postcodes       text[] not null default '{}',
  fee_cents       int not null default 0 check (fee_cents >= 0),
  min_order_cents int not null default 0 check (min_order_cents >= 0),
  is_active       boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create trigger trg_delivery_zones_updated_at before update on delivery_zones
  for each row execute function set_updated_at();

create sequence order_number_seq start 1000;

create table orders (
  id                 uuid primary key default gen_random_uuid(),
  order_number       int not null unique default nextval('order_number_seq'),
  customer_id        uuid references auth.users(id) on delete set null,  -- null for guests
  store_id           uuid references stores(id) on delete set null,
  fulfillment        fulfillment_type not null,
  status             order_status not null default 'new',
  payment_method     payment_method not null default 'pay_at_store',
  payment_status     payment_status not null default 'unpaid',
  slot_start         timestamptz,
  delivery_address   jsonb,
  delivery_zone_id   uuid references delivery_zones(id) on delete set null,
  customer_name      text not null,
  customer_phone     text not null,
  customer_email     text,
  customer_note      text,
  staff_note         text,
  subtotal_cents     int not null default 0 check (subtotal_cents >= 0),
  delivery_fee_cents int not null default 0 check (delivery_fee_cents >= 0),
  total_cents        int not null default 0 check (total_cents >= 0),
  public_token       uuid not null default gen_random_uuid(),  -- guest access
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger trg_orders_updated_at before update on orders
  for each row execute function set_updated_at();
create index idx_orders_customer on orders(customer_id);
create index idx_orders_status on orders(status);
create index idx_orders_store on orders(store_id);
create index idx_orders_created on orders(created_at desc);
create index idx_orders_public_token on orders(public_token);

create table order_items (
  id                        uuid primary key default gen_random_uuid(),
  order_id                  uuid not null references orders(id) on delete cascade,
  product_id                uuid references products(id) on delete set null,
  name_snapshot             text not null,
  unit_type                 unit_type not null,
  unit_label                text,
  quantity                  numeric(10,3) not null check (quantity > 0),
  unit_price_cents_snapshot int not null check (unit_price_cents_snapshot >= 0),
  line_total_cents          int not null check (line_total_cents >= 0),
  final_quantity            numeric(10,3),           -- staff-entered weight (kg)
  item_note                 text,
  substitution_preference   text,
  created_at                timestamptz not null default now()
);
create index idx_order_items_order on order_items(order_id);

create table order_status_history (
  id          uuid primary key default gen_random_uuid(),
  order_id    uuid not null references orders(id) on delete cascade,
  from_status order_status,
  to_status   order_status not null,
  changed_by  uuid references auth.users(id) on delete set null,
  changed_at  timestamptz not null default now()
);
create index idx_order_status_history_order on order_status_history(order_id);

create table audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid references auth.users(id) on delete set null,
  action      text not null,
  entity      text not null,
  entity_id   text,
  diff        jsonb,
  created_at  timestamptz not null default now()
);
create index idx_audit_log_entity on audit_log(entity, entity_id);
create index idx_audit_log_created on audit_log(created_at desc);
