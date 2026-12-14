-- ============================================================
-- Nova Market — 0006 storage
-- Public bucket for product & category images; staff-only writes.
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images', 'product-images', true,
  5242880,  -- 5 MB
  array['image/jpeg','image/png','image/webp','image/avif']
)
on conflict (id) do nothing;

create policy "product images public read"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "product images staff insert"
  on storage.objects for insert
  with check (bucket_id = 'product-images' and public.is_staff());

create policy "product images staff update"
  on storage.objects for update
  using (bucket_id = 'product-images' and public.is_staff());

create policy "product images staff delete"
  on storage.objects for delete
  using (bucket_id = 'product-images' and public.is_staff());
