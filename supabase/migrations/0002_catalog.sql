-- ============================================================
-- Nova Market — 0002 catalog
-- categories, products, store_stock (French-only names)
-- ============================================================

create table categories (
  id          uuid primary key default gen_random_uuid(),
  parent_id   uuid references categories(id) on delete set null,
  slug        text not null unique,
  name        text not null,
  image_url   text,
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create trigger trg_categories_updated_at before update on categories
  for each row execute function set_updated_at();
create index idx_categories_parent on categories(parent_id);
create index idx_categories_active on categories(is_active);

create table products (
  id                 uuid primary key default gen_random_uuid(),
  category_id        uuid references categories(id) on delete set null,
  slug               text not null unique,
  name               text not null,
  description        text,
  sku                text,
  barcode            text,
  image_url          text,
  unit_type          unit_type not null default 'piece',
  price_cents        int not null check (price_cents >= 0),  -- per piece, or per kg for weight
  unit_label         text,                                    -- "pièce","kg","500ml","6x1.5L"
  vat_rate           numeric(5,2) not null default 5.50,
  is_active          boolean not null default true,
  is_featured        boolean not null default false,
  is_halal_certified boolean not null default false,
  origin_country     text,
  sort_order         int not null default 0,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create trigger trg_products_updated_at before update on products
  for each row execute function set_updated_at();
create index idx_products_category on products(category_id);
create index idx_products_active on products(is_active);
create index idx_products_featured on products(is_featured) where is_featured;
create index idx_products_name_trgm on products using gin (name extensions.gin_trgm_ops);

create table store_stock (
  store_id    uuid not null references stores(id) on delete cascade,
  product_id  uuid not null references products(id) on delete cascade,
  in_stock    boolean not null default true,
  quantity    numeric(10,3),
  updated_at  timestamptz not null default now(),
  primary key (store_id, product_id)
);
create trigger trg_store_stock_updated_at before update on store_stock
  for each row execute function set_updated_at();
create index idx_store_stock_product on store_stock(product_id);
