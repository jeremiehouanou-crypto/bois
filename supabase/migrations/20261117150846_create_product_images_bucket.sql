/*
# Create product image storage bucket

1. Storage
- Bucket `product-images` (public read) for product photos uploaded in the admin.
2. Security
- Public SELECT (read) on objects so shop visitors can see product images.
- INSERT/UPDATE/DELETE only for `authenticated` admins, gated by membership
  in `admin_users` (checked by email against the authenticated user's email).
3. Notes
- Bucket is created only if missing; existing data untouched.
*/

INSERT INTO storage.buckets (id, name, public)
SELECT 'product-images', 'product-images', true
WHERE NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'product-images');

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
CREATE POLICY "Admins upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.admin_users au
    WHERE lower(au.email) = lower((SELECT email FROM auth.users WHERE id = auth.uid()))
  )
);

DROP POLICY IF EXISTS "Admins update product images" ON storage.objects;
CREATE POLICY "Admins update product images"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.admin_users au
    WHERE lower(au.email) = lower((SELECT email FROM auth.users WHERE id = auth.uid()))
  )
);

DROP POLICY IF EXISTS "Admins delete product images" ON storage.objects;
CREATE POLICY "Admins delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (
    SELECT 1 FROM public.admin_users au
    WHERE lower(au.email) = lower((SELECT email FROM auth.users WHERE id = auth.uid()))
  )
);
