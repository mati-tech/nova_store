-- Manual, transaction-safe verification for migration 0010.
-- Run only after applying 0010 in a disposable/staging database or SQL editor.
-- The transaction rolls back its synthetic rate-limit bucket and creates no orders.

begin;

do $$
declare
  v_order_fn regprocedure :=
    'public.create_order(uuid,public.fulfillment_type,public.payment_method,text,text,text,text,timestamp with time zone,jsonb,jsonb)'::regprocedure;
  v_rate_fn regprocedure :=
    'public.consume_checkout_rate_limit(text,integer,integer)'::regprocedure;
begin
  if has_function_privilege('anon', v_order_fn, 'EXECUTE') then
    raise exception 'anon must not execute create_order';
  end if;
  if has_function_privilege('authenticated', v_order_fn, 'EXECUTE') then
    raise exception 'authenticated must not execute create_order directly';
  end if;
  if not has_function_privilege('service_role', v_order_fn, 'EXECUTE') then
    raise exception 'service_role must execute create_order';
  end if;
  if has_function_privilege('anon', v_rate_fn, 'EXECUTE')
     or has_function_privilege('authenticated', v_rate_fn, 'EXECUTE') then
    raise exception 'public API roles must not execute the rate-limit function';
  end if;
  if not has_function_privilege('service_role', v_rate_fn, 'EXECUTE') then
    raise exception 'service_role must execute the rate-limit function';
  end if;
  if has_table_privilege('anon', 'private.checkout_rate_limits', 'SELECT')
     or has_table_privilege('authenticated', 'private.checkout_rate_limits', 'SELECT')
     or has_table_privilege('service_role', 'private.checkout_rate_limits', 'SELECT') then
    raise exception 'rate-limit storage must not be directly readable by API roles';
  end if;
end;
$$;

set local role service_role;

do $$
declare
  v_key text := repeat('a', 64);
begin
  if not public.consume_checkout_rate_limit(v_key, 2, 60) then
    raise exception 'first rate-limit attempt should pass';
  end if;
  if not public.consume_checkout_rate_limit(v_key, 2, 60) then
    raise exception 'second rate-limit attempt should pass';
  end if;
  if public.consume_checkout_rate_limit(v_key, 2, 60) then
    raise exception 'third rate-limit attempt should be blocked';
  end if;
end;
$$;

rollback;
