-- ============================================================
-- Nova Market — 0001 core
-- Extensions, enums, shared helpers, and core tables:
-- profiles, settings, stores, store_hours, store_closures
-- ============================================================

create schema if not exists extensions;
grant usage on schema extensions to anon, authenticated, service_role;

create extension if not exists "pgcrypto";                       -- gen_random_uuid()
create extension if not exists "pg_trgm" with schema extensions;  -- fuzzy product search

-- ---------- Enums ----------
create type user_role        as enum ('owner', 'staff', 'customer');
create type unit_type        as enum ('piece', 'weight');
create type fulfillment_type as enum ('pickup', 'delivery');
create type payment_method   as enum ('pay_at_store', 'online');
create type payment_status   as enum ('unpaid', 'paid', 'refunded', 'failed');
create type order_status      as enum ('new', 'accepted', 'preparing', 'ready', 'completed', 'cancelled', 'rejected');

-- ---------- Shared updated_at trigger ----------
create or replace function set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- profiles (id = auth.users.id) ----------
create table profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text,
  phone       text,
  role        user_role not null default 'customer',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger trg_profiles_updated_at before update on profiles
  for each row execute function set_updated_at();

-- Role helpers (security definer; called from RLS policies).
create or replace function current_user_role()
returns user_role language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid();
$$;

create or replace function is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(current_user_role() in ('owner','staff'), false);
$$;

create or replace function is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(current_user_role() = 'owner', false);
$$;

-- Remove default PUBLIC execution. Migration 0007 grants the API roles the
-- explicit EXECUTE permission required to evaluate policies that call them.
revoke all on function current_user_role() from anon, authenticated, public;
revoke all on function is_staff()         from anon, authenticated, public;
revoke all on function is_owner()         from anon, authenticated, public;

-- ---------- settings ----------
create table settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  is_public   boolean not null default false,
  updated_by  uuid references auth.users(id) on delete set null,
  updated_at  timestamptz not null default now()
);
create trigger trg_settings_updated_at before update on settings
  for each row execute function set_updated_at();

-- ---------- stores ----------
create table stores (
  id               uuid primary key default gen_random_uuid(),
  name             text not null,
  address          text,
  postcode         text,
  city             text,
  lat              double precision,
  lng              double precision,
  phone            text,
  timezone         text not null default 'Europe/Paris',
  is_active        boolean not null default true,
  offers_pickup    boolean not null default true,
  offers_delivery  boolean not null default false,
  sort_order       int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger trg_stores_updated_at before update on stores
  for each row execute function set_updated_at();

-- ---------- store_hours (weekday 0=Sun .. 6=Sat) ----------
create table store_hours (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references stores(id) on delete cascade,
  weekday    smallint not null check (weekday between 0 and 6),
  opens_at   time,
  closes_at  time,
  is_closed  boolean not null default false,
  unique (store_id, weekday)
);
create index idx_store_hours_store on store_hours(store_id);

-- ---------- store_closures ----------
create table store_closures (
  id         uuid primary key default gen_random_uuid(),
  store_id   uuid not null references stores(id) on delete cascade,
  date       date not null,
  reason     text,
  unique (store_id, date)
);
create index idx_store_closures_store on store_closures(store_id);
