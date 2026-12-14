-- ============================================================
-- Nova Market — 0004 functions
-- Trusted server-side order logic (security definer):
--   is_valid_status_transition(), create_order(), change_order_status()
-- create_order is the ONLY path that writes order_items prices.
-- ============================================================

create or replace function is_valid_status_transition(from_s order_status, to_s order_status)
returns boolean language sql immutable set search_path = public as $$
  select case from_s
    when 'new'       then to_s in ('accepted','rejected','cancelled')
    when 'accepted'  then to_s in ('preparing','cancelled')
    when 'preparing' then to_s in ('ready','cancelled')
    when 'ready'     then to_s in ('completed','cancelled')
    else false
  end;
$$;

-- items: jsonb array of { product_id (uuid), quantity (numeric), item_note?, substitution_preference? }
create or replace function create_order(
  p_store_id         uuid,
  p_fulfillment      fulfillment_type,
  p_payment_method   payment_method,
  p_customer_name    text,
  p_customer_phone   text,
  p_customer_email   text,
  p_customer_note    text,
  p_slot_start       timestamptz,
  p_delivery_address jsonb,
  p_items            jsonb
)
returns table (order_id uuid, order_number int, public_token uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_order_id     uuid;
  v_item         jsonb;
  v_product      products%rowtype;
  v_qty          numeric;
  v_line_total   int;
  v_subtotal     int := 0;
  v_delivery_fee int := 0;
  v_zone         delivery_zones%rowtype;
  v_postcode     text;
  v_customer_id  uuid := auth.uid();
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'EMPTY_CART';
  end if;
  if coalesce(trim(p_customer_name),'') = '' or coalesce(trim(p_customer_phone),'') = '' then
    raise exception 'MISSING_CONTACT';
  end if;

  if p_fulfillment = 'delivery' then
    v_postcode := p_delivery_address->>'postcode';
    if v_postcode is null then raise exception 'MISSING_DELIVERY_POSTCODE'; end if;
    select * into v_zone from delivery_zones
      where is_active and v_postcode = any(postcodes)
      order by fee_cents asc limit 1;
    if not found then raise exception 'DELIVERY_ZONE_NOT_COVERED'; end if;
    v_delivery_fee := v_zone.fee_cents;
  end if;

  insert into orders (
    customer_id, store_id, fulfillment, payment_method,
    customer_name, customer_phone, customer_email, customer_note,
    slot_start, delivery_address, delivery_zone_id, status, payment_status
  ) values (
    v_customer_id, p_store_id, p_fulfillment, p_payment_method,
    trim(p_customer_name), trim(p_customer_phone), p_customer_email, p_customer_note,
    p_slot_start, p_delivery_address, v_zone.id, 'new', 'unpaid'
  ) returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    select * into v_product from products
      where id = (v_item->>'product_id')::uuid and is_active;
    if not found then raise exception 'PRODUCT_UNAVAILABLE:%', v_item->>'product_id'; end if;

    v_qty := (v_item->>'quantity')::numeric;
    if v_qty is null or v_qty <= 0 then raise exception 'INVALID_QUANTITY'; end if;

    if exists (
      select 1 from store_stock
      where store_id = p_store_id and product_id = v_product.id and in_stock = false
    ) then
      raise exception 'OUT_OF_STOCK:%', v_product.name;
    end if;

    v_line_total := round(v_product.price_cents * v_qty);
    v_subtotal := v_subtotal + v_line_total;

    insert into order_items (
      order_id, product_id, name_snapshot, unit_type, unit_label,
      quantity, unit_price_cents_snapshot, line_total_cents,
      item_note, substitution_preference
    ) values (
      v_order_id, v_product.id, v_product.name, v_product.unit_type, v_product.unit_label,
      v_qty, v_product.price_cents, v_line_total,
      v_item->>'item_note', v_item->>'substitution_preference'
    );
  end loop;

  if p_fulfillment = 'delivery' and v_subtotal < v_zone.min_order_cents then
    raise exception 'BELOW_MINIMUM_ORDER:%', v_zone.min_order_cents;
  end if;

  update orders set
    subtotal_cents = v_subtotal,
    delivery_fee_cents = v_delivery_fee,
    total_cents = v_subtotal + v_delivery_fee
  where id = v_order_id;

  insert into order_status_history (order_id, from_status, to_status, changed_by)
  values (v_order_id, null, 'new', v_customer_id);

  return query
    select o.id, o.order_number, o.public_token from orders o where o.id = v_order_id;
end;
$$;

create or replace function change_order_status(p_order_id uuid, p_to_status order_status)
returns void language plpgsql security definer set search_path = public as $$
declare v_from order_status;
begin
  if not is_staff() then raise exception 'NOT_AUTHORIZED'; end if;
  select status into v_from from orders where id = p_order_id for update;
  if not found then raise exception 'ORDER_NOT_FOUND'; end if;
  if not is_valid_status_transition(v_from, p_to_status) then
    raise exception 'INVALID_TRANSITION:% -> %', v_from, p_to_status;
  end if;
  update orders set status = p_to_status where id = p_order_id;
  insert into order_status_history (order_id, from_status, to_status, changed_by)
  values (p_order_id, v_from, p_to_status, auth.uid());
end;
$$;

grant execute on function create_order(uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb) to anon, authenticated;
grant execute on function change_order_status(uuid, order_status) to authenticated;
