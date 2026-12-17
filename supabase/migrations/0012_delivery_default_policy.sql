-- Delivery default pricing for French postcodes outside explicitly configured zones.
-- Keeps the hardened guest-order validation and pay-at-store-only restriction.
-- Phase 6: harden guest order creation before enabling customer checkout.
-- Locking the store row serializes slot-capacity checks for a store.

create or replace function public.create_order(
  p_store_id uuid,
  p_fulfillment fulfillment_type,
  p_payment_method payment_method,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text,
  p_customer_note text,
  p_slot_start timestamptz,
  p_delivery_address jsonb,
  p_items jsonb
)
returns table (order_id uuid, order_number int, public_token uuid)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_order_id uuid;
  v_item jsonb;
  v_product products%rowtype;
  v_stock store_stock%rowtype;
  v_qty numeric;
  v_line_total bigint;
  v_subtotal bigint := 0;
  v_delivery_fee int := 0;
  v_min_delivery_order int := 0;
  v_default_delivery_fee int := 0;
  v_default_min_order int := 0;
  v_zone delivery_zones%rowtype;
  v_store stores%rowtype;
  v_hours store_hours%rowtype;
  v_postcode text;
  v_customer_id uuid := auth.uid();
  v_ordering jsonb;
  v_pickup_enabled boolean;
  v_delivery_enabled boolean;
  v_lead_minutes int;
  v_slot_length int;
  v_max_per_slot int;
  v_slot_local timestamp;
  v_slot_date date;
  v_slot_time time;
  v_weekday smallint;
  v_slot_count int;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if jsonb_array_length(p_items) > 100 then
    raise exception 'TOO_MANY_ITEMS';
  end if;
  if coalesce(length(trim(p_customer_name)), 0) not between 2 and 120
     or coalesce(length(trim(p_customer_phone)), 0) not between 6 and 40 then
    raise exception 'MISSING_CONTACT';
  end if;
  if p_customer_email is not null and length(trim(p_customer_email)) > 254 then
    raise exception 'INVALID_EMAIL';
  end if;
  if p_customer_note is not null and length(p_customer_note) > 1000 then
    raise exception 'NOTE_TOO_LONG';
  end if;
  if p_payment_method is distinct from 'pay_at_store'::payment_method then
    raise exception 'PAYMENT_METHOD_UNAVAILABLE';
  end if;
  if p_slot_start is null then
    raise exception 'PICKUP_SLOT_REQUIRED';
  end if;

  -- Serialize all new orders for this store while checking slot capacity.
  select * into v_store from public.stores where id = p_store_id for update;
  if not found or not v_store.is_active then
    raise exception 'STORE_UNAVAILABLE';
  end if;

  select value into v_ordering from public.settings where key = 'ordering';
  v_pickup_enabled := coalesce((v_ordering->>'pickup_enabled')::boolean, false);
  v_delivery_enabled := coalesce((v_ordering->>'delivery_enabled')::boolean, false);
  v_default_delivery_fee := coalesce(nullif(v_ordering->>'delivery_fee_cents', '')::int, 0);
  v_default_min_order := coalesce(nullif(v_ordering->>'min_delivery_order_cents', '')::int, 0);
  if v_default_delivery_fee < 0 or v_default_min_order < 0 then
    raise exception 'INVALID_DELIVERY_PRICING';
  end if;
  v_lead_minutes := greatest(coalesce((v_ordering->>'lead_time_minutes')::int, 60), 0);
  v_slot_length := coalesce((v_ordering->>'slot_length_minutes')::int, 30);
  v_max_per_slot := coalesce((v_ordering->>'max_orders_per_slot')::int, 0);
  if v_slot_length < 1 or v_slot_length > 240 or v_max_per_slot < 1 then
    raise exception 'ORDERING_NOT_CONFIGURED';
  end if;

  if p_fulfillment = 'pickup' then
    if not v_pickup_enabled or not v_store.offers_pickup then
      raise exception 'PICKUP_UNAVAILABLE';
    end if;
  elsif p_fulfillment = 'delivery' then
    if not v_delivery_enabled or not v_store.offers_delivery then
      raise exception 'DELIVERY_UNAVAILABLE';
    end if;
    if p_delivery_address is null
       or jsonb_typeof(p_delivery_address) <> 'object'
       or coalesce(length(trim(p_delivery_address->>'line1')), 0) not between 3 and 160
       or coalesce(length(trim(p_delivery_address->>'city')), 0) not between 2 and 100 then
      raise exception 'INVALID_DELIVERY_ADDRESS';
    end if;
    v_postcode := nullif(trim(p_delivery_address->>'postcode'), '');
    if v_postcode is null or v_postcode !~ '^[0-9]{5}  else
    raise exception 'FULFILLMENT_UNAVAILABLE';
  end if;

  if p_slot_start < now() + make_interval(mins => v_lead_minutes) then
    raise exception 'SLOT_TOO_SOON';
  end if;
  v_slot_local := p_slot_start at time zone v_store.timezone;
  v_slot_date := v_slot_local::date;
  v_slot_time := v_slot_local::time;
  v_weekday := extract(dow from v_slot_local)::smallint;

  if exists (select 1 from public.store_closures
             where store_id = p_store_id and date = v_slot_date) then
    raise exception 'STORE_CLOSED';
  end if;
  select * into v_hours from public.store_hours
  where store_id = p_store_id and weekday = v_weekday;
  if not found or v_hours.is_closed or v_hours.opens_at is null or v_hours.closes_at is null then
    raise exception 'STORE_CLOSED';
  end if;
  if v_slot_time < v_hours.opens_at
     or v_slot_time + make_interval(mins => v_slot_length) > v_hours.closes_at then
    raise exception 'OUTSIDE_OPENING_HOURS';
  end if;
  if mod((extract(epoch from (v_slot_time - v_hours.opens_at)) / 60)::int, v_slot_length) <> 0 then
    raise exception 'INVALID_SLOT_ALIGNMENT';
  end if;

  select count(*) into v_slot_count from public.orders
  where store_id = p_store_id and slot_start = p_slot_start
    and status not in ('cancelled', 'rejected');
  if v_slot_count >= v_max_per_slot then raise exception 'SLOT_FULL'; end if;

  -- Validate every item and calculate authoritative totals before writing.
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' or coalesce(v_item->>'product_id', '') = '' then
      raise exception 'INVALID_CART_ITEM';
    end if;
    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid and is_active for share;
    if not found then raise exception 'PRODUCT_UNAVAILABLE:%', v_item->>'product_id'; end if;
    if coalesce(v_item->>'quantity', '') !~ '^([0-9]+)([.][0-9]{1,3})?$' then
      raise exception 'INVALID_QUANTITY';
    end if;
    v_qty := (v_item->>'quantity')::numeric;
    if v_qty <= 0 or v_qty > 10000
       or (v_product.unit_type = 'piece' and v_qty <> trunc(v_qty)) then
      raise exception 'INVALID_QUANTITY';
    end if;
    select * into v_stock from public.store_stock
    where store_id = p_store_id and product_id = v_product.id for share;
    if found and not v_stock.in_stock then
      raise exception 'OUT_OF_STOCK:%', v_product.name;
    end if;
    v_line_total := round(v_product.price_cents * v_qty);
    if v_line_total > 2147483647 or v_subtotal + v_line_total > 2147483647 then
      raise exception 'ORDER_TOTAL_TOO_LARGE';
    end if;
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  if p_fulfillment = 'delivery' and v_subtotal < v_min_delivery_order then
    raise exception 'BELOW_MINIMUM_ORDER:%', v_min_delivery_order;
  end if;

  insert into public.orders (
    customer_id, store_id, fulfillment, payment_method,
    customer_name, customer_phone, customer_email, customer_note,
    slot_start, delivery_address, delivery_zone_id, status, payment_status,
    subtotal_cents, delivery_fee_cents, total_cents
  ) values (
    v_customer_id, p_store_id, p_fulfillment, p_payment_method,
    trim(p_customer_name), trim(p_customer_phone),
    nullif(trim(p_customer_email), ''), nullif(trim(p_customer_note), ''),
    p_slot_start, p_delivery_address,
    case when p_fulfillment = 'delivery' then v_zone.id else null end,
    'new', 'unpaid', v_subtotal::int, v_delivery_fee, (v_subtotal + v_delivery_fee)::int
  ) returning id into v_order_id;

  -- The product rows remain locked from the validation pass until commit.
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::numeric;
    v_line_total := round(v_product.price_cents * v_qty);
    insert into public.order_items (
      order_id, product_id, name_snapshot, unit_type, unit_label,
      quantity, unit_price_cents_snapshot, line_total_cents,
      item_note, substitution_preference
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.unit_type, v_product.unit_label,
      v_qty, v_product.price_cents, v_line_total::int,
      left(v_item->>'item_note', 500), left(v_item->>'substitution_preference', 80)
    );
  end loop;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by)
  values (v_order_id, null, 'new', v_customer_id);

  return query select o.id, o.order_number, o.public_token
  from public.orders o where o.id = v_order_id;
end;
$$;

revoke all on function public.create_order(uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb) from public;
grant execute on function public.create_order(uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb) to anon, authenticated;
 then
      raise exception 'INVALID_DELIVERY_POSTCODE';
    end if;
    select * into v_zone from public.delivery_zones
    where is_active and v_postcode = any(postcodes)
    order by fee_cents asc limit 1;
    if found then
      v_delivery_fee := v_zone.fee_cents;
      v_min_delivery_order := v_zone.min_order_cents;
    else
      -- A store-wide default covers French postcodes not assigned to a custom zone.
      v_delivery_fee := v_default_delivery_fee;
      v_min_delivery_order := v_default_min_order;
    end if;
  else
    raise exception 'FULFILLMENT_UNAVAILABLE';
  end if;

  if p_slot_start < now() + make_interval(mins => v_lead_minutes) then
    raise exception 'SLOT_TOO_SOON';
  end if;
  v_slot_local := p_slot_start at time zone v_store.timezone;
  v_slot_date := v_slot_local::date;
  v_slot_time := v_slot_local::time;
  v_weekday := extract(dow from v_slot_local)::smallint;

  if exists (select 1 from public.store_closures
             where store_id = p_store_id and date = v_slot_date) then
    raise exception 'STORE_CLOSED';
  end if;
  select * into v_hours from public.store_hours
  where store_id = p_store_id and weekday = v_weekday;
  if not found or v_hours.is_closed or v_hours.opens_at is null or v_hours.closes_at is null then
    raise exception 'STORE_CLOSED';
  end if;
  if v_slot_time < v_hours.opens_at
     or v_slot_time + make_interval(mins => v_slot_length) > v_hours.closes_at then
    raise exception 'OUTSIDE_OPENING_HOURS';
  end if;
  if mod((extract(epoch from (v_slot_time - v_hours.opens_at)) / 60)::int, v_slot_length) <> 0 then
    raise exception 'INVALID_SLOT_ALIGNMENT';
  end if;

  select count(*) into v_slot_count from public.orders
  where store_id = p_store_id and slot_start = p_slot_start
    and status not in ('cancelled', 'rejected');
  if v_slot_count >= v_max_per_slot then raise exception 'SLOT_FULL'; end if;

  -- Validate every item and calculate authoritative totals before writing.
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' or coalesce(v_item->>'product_id', '') = '' then
      raise exception 'INVALID_CART_ITEM';
    end if;
    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid and is_active for share;
    if not found then raise exception 'PRODUCT_UNAVAILABLE:%', v_item->>'product_id'; end if;
    if coalesce(v_item->>'quantity', '') !~ '^([0-9]+)([.][0-9]{1,3})?$' then
      raise exception 'INVALID_QUANTITY';
    end if;
    v_qty := (v_item->>'quantity')::numeric;
    if v_qty <= 0 or v_qty > 10000
       or (v_product.unit_type = 'piece' and v_qty <> trunc(v_qty)) then
      raise exception 'INVALID_QUANTITY';
    end if;
    select * into v_stock from public.store_stock
    where store_id = p_store_id and product_id = v_product.id for share;
    if found and not v_stock.in_stock then
      raise exception 'OUT_OF_STOCK:%', v_product.name;
    end if;
    v_line_total := round(v_product.price_cents * v_qty);
    if v_line_total > 2147483647 or v_subtotal + v_line_total > 2147483647 then
      raise exception 'ORDER_TOTAL_TOO_LARGE';
    end if;
    v_subtotal := v_subtotal + v_line_total;
  end loop;

  if p_fulfillment = 'delivery' and v_subtotal < v_zone.min_order_cents then
    raise exception 'BELOW_MINIMUM_ORDER:%', v_zone.min_order_cents;
  end if;

  insert into public.orders (
    customer_id, store_id, fulfillment, payment_method,
    customer_name, customer_phone, customer_email, customer_note,
    slot_start, delivery_address, delivery_zone_id, status, payment_status,
    subtotal_cents, delivery_fee_cents, total_cents
  ) values (
    v_customer_id, p_store_id, p_fulfillment, p_payment_method,
    trim(p_customer_name), trim(p_customer_phone),
    nullif(trim(p_customer_email), ''), nullif(trim(p_customer_note), ''),
    p_slot_start, p_delivery_address,
    case when p_fulfillment = 'delivery' then v_zone.id else null end,
    'new', 'unpaid', v_subtotal::int, v_delivery_fee, (v_subtotal + v_delivery_fee)::int
  ) returning id into v_order_id;

  -- The product rows remain locked from the validation pass until commit.
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    select * into v_product from public.products
    where id = (v_item->>'product_id')::uuid;
    v_qty := (v_item->>'quantity')::numeric;
    v_line_total := round(v_product.price_cents * v_qty);
    insert into public.order_items (
      order_id, product_id, name_snapshot, unit_type, unit_label,
      quantity, unit_price_cents_snapshot, line_total_cents,
      item_note, substitution_preference
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.unit_type, v_product.unit_label,
      v_qty, v_product.price_cents, v_line_total::int,
      left(v_item->>'item_note', 500), left(v_item->>'substitution_preference', 80)
    );
  end loop;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by)
  values (v_order_id, null, 'new', v_customer_id);

  return query select o.id, o.order_number, o.public_token
  from public.orders o where o.id = v_order_id;
end;
$$;

revoke all on function public.create_order(uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb)
  from public, anon, authenticated;
grant execute on function public.create_order(uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb)
  to service_role;
