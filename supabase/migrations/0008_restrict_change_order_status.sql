-- Phase 7: order status changes are staff-only.
-- SECURITY DEFINER means the function must not be executable by anon or PUBLIC.

revoke all on function public.change_order_status(uuid, order_status) from public;
revoke all on function public.change_order_status(uuid, order_status) from anon;
grant execute on function public.change_order_status(uuid, order_status) to authenticated;
