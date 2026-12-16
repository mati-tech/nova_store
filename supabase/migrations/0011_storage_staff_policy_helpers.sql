-- Fix product image Storage policies left behind by migration 0009.
-- The old public.is_staff() helper is intentionally not executable by API roles.
-- Use the private helper that is already granted for RLS policy evaluation.

alter policy "product images staff insert" on storage.objects
  with check (
    bucket_id = 'product-images'
    and private.is_staff()
  );

alter policy "product images staff update" on storage.objects
  using (
    bucket_id = 'product-images'
    and private.is_staff()
  )
  with check (
    bucket_id = 'product-images'
    and private.is_staff()
  );

alter policy "product images staff delete" on storage.objects
  using (
    bucket_id = 'product-images'
    and private.is_staff()
  );
