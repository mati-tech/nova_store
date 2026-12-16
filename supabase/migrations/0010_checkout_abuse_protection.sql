-- Phase 9: close direct anonymous RPC access and add durable checkout throttling.
-- The Next.js server action calls these functions with the server-only service role key.

create table private.checkout_rate_limits (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default clock_timestamp()
);

create index checkout_rate_limits_updated_at_idx
  on private.checkout_rate_limits (updated_at);

revoke all on table private.checkout_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_checkout_rate_limit(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, private, pg_temp
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_count integer;
begin
  if p_key_hash is null or p_key_hash !~ '^[0-9a-f]{64}
    raise exception 'INVALID_RATE_LIMIT_ARGUMENTS';
  end if;

  insert into private.checkout_rate_limits (
    key_hash, window_started_at, request_count, updated_at
  ) values (
    p_key_hash, v_now, 1, v_now
  )
  on conflict (key_hash) do update
  set
    request_count = case
      when private.checkout_rate_limits.window_started_at
        <= v_now - make_interval(secs => p_window_seconds)
      then 1
      else private.checkout_rate_limits.request_count + 1
    end,
    window_started_at = case
      when private.checkout_rate_limits.window_started_at
        <= v_now - make_interval(secs => p_window_seconds)
      then v_now
      else private.checkout_rate_limits.window_started_at
    end,
    updated_at = v_now
  returning request_count into v_count;

  -- Opportunistic bounded-retention cleanup; keys are HMACs, not raw IPs/phones.
  delete from private.checkout_rate_limits
  where updated_at < v_now - interval '7 days';

  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_checkout_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_checkout_rate_limit(text, integer, integer)
  to service_role;

-- Order creation must only be reachable through trusted server code. The RPC
-- continues to validate all prices, products, store settings and slot capacity.
revoke all on function public.create_order(
  uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function public.create_order(
  uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb
) to service_role;

     or p_limit is null or p_limit < 1 or p_limit > 100
     or p_window_seconds is null or p_window_seconds < 1 or p_window_seconds > 86400 then
    raise exception 'INVALID_RATE_LIMIT_ARGUMENTS';
  end if;

  insert into private.checkout_rate_limits (
    key_hash, window_started_at, request_count, updated_at
  ) values (
    p_key_hash, v_now, 1, v_now
  )
  on conflict (key_hash) do update
  set
    request_count = case
      when private.checkout_rate_limits.window_started_at
        <= v_now - make_interval(secs => p_window_seconds)
      then 1
      else private.checkout_rate_limits.request_count + 1
    end,
    window_started_at = case
      when private.checkout_rate_limits.window_started_at
        <= v_now - make_interval(secs => p_window_seconds)
      then v_now
      else private.checkout_rate_limits.window_started_at
    end,
    updated_at = v_now
  returning request_count into v_count;

  -- Opportunistic bounded-retention cleanup; keys are HMACs, not raw IPs/phones.
  delete from private.checkout_rate_limits
  where updated_at < v_now - interval '7 days';

  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_checkout_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_checkout_rate_limit(text, integer, integer)
  to service_role;

-- Order creation must only be reachable through trusted server code. The RPC
-- continues to validate all prices, products, store settings and slot capacity.
revoke all on function public.create_order(
  uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb
) from public, anon, authenticated;
grant execute on function public.create_order(
  uuid, fulfillment_type, payment_method, text, text, text, text, timestamptz, jsonb, jsonb
) to service_role;
