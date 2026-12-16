-- RLS expressions execute with the requesting Postgres role. These helper
-- functions are SECURITY DEFINER and derive the role only from auth.uid().
-- Grant only the API roles that evaluate policies; do not grant to PUBLIC.
revoke all on function public.current_user_role() from public, anon, authenticated;
revoke all on function public.is_staff() from public, anon, authenticated;
revoke all on function public.is_owner() from public, anon, authenticated;

grant execute on function public.current_user_role() to anon, authenticated;
grant execute on function public.is_staff() to anon, authenticated;
grant execute on function public.is_owner() to anon, authenticated;
