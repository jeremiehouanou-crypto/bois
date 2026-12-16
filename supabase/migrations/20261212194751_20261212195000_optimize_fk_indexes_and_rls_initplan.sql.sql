/*
# Optimize database: FK indexes and RLS initplan fixes

1. New Indexes
- `discount_redemptions(order_id)` — covers the foreign key to `orders`, used by admin joins and deletes.
- `order_items(product_id)` — covers the foreign key to `products`.
- `payments(order_id)` — covers the foreign key to `orders`.
2. Modified Tables (policies only, no data changes)
- Replaced `auth.role() = 'authenticated'` with the initplan-friendly form
  `(SELECT auth.jwt()->>'role' = 'authenticated')` in every RLS policy that used it.
  This is behavior-preserving: the subquery is evaluated once per statement instead
  of once per row, which removes the `auth_rls_initplan` performance warnings.
3. Security
- No change in access: same roles, same predicates, same grants.
4. Important Notes
- Idempotent: indexes use `IF NOT EXISTS`, policies are dropped then re-created.
*/

CREATE INDEX IF NOT EXISTS idx_discount_redemptions_order_id ON public.discount_redemptions(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON public.order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);

-- categories
DROP POLICY IF EXISTS "Admin manages categories" ON public.categories;
CREATE POLICY "Admin manages categories" ON public.categories
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
CREATE POLICY "Public read active categories" ON public.categories
FOR SELECT TO anon, authenticated
USING ((is_active = true) OR (SELECT auth.jwt()->>'role' = 'authenticated'));

-- products
DROP POLICY IF EXISTS "Admin manages products" ON public.products;
CREATE POLICY "Admin manages products" ON public.products
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Public read active products" ON public.products;
CREATE POLICY "Public read active products" ON public.products
FOR SELECT TO anon, authenticated
USING ((is_active = true) OR (SELECT auth.jwt()->>'role' = 'authenticated'));

-- product_images
DROP POLICY IF EXISTS "Admin manages product images" ON public.product_images;
CREATE POLICY "Admin manages product images" ON public.product_images
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Public read product images" ON public.product_images;
CREATE POLICY "Public read product images" ON public.product_images
FOR SELECT TO anon, authenticated
USING (true);

-- product_keywords
DROP POLICY IF EXISTS "Admin manages product keywords" ON public.product_keywords;
CREATE POLICY "Admin manages product keywords" ON public.product_keywords
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Public read product keywords" ON public.product_keywords;
CREATE POLICY "Public read product keywords" ON public.product_keywords
FOR SELECT TO anon, authenticated
USING (true);

-- product_variants
DROP POLICY IF EXISTS "Admin manages product variants" ON public.product_variants;
CREATE POLICY "Admin manages product variants" ON public.product_variants
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Public read product variants" ON public.product_variants;
CREATE POLICY "Public read product variants" ON public.product_variants
FOR SELECT TO anon, authenticated
USING (true);

-- shipping_zones
DROP POLICY IF EXISTS "Admin manages shipping zones" ON public.shipping_zones;
CREATE POLICY "Admin manages shipping zones" ON public.shipping_zones
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Public read active shipping zones" ON public.shipping_zones;
CREATE POLICY "Public read active shipping zones" ON public.shipping_zones
FOR SELECT TO anon, authenticated
USING ((is_active = true) OR (SELECT auth.jwt()->>'role' = 'authenticated'));

-- orders
DROP POLICY IF EXISTS "Admin reads orders" ON public.orders;
CREATE POLICY "Admin reads orders" ON public.orders
FOR SELECT TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Admin updates orders" ON public.orders;
CREATE POLICY "Admin updates orders" ON public.orders
FOR UPDATE TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Admin deletes orders" ON public.orders;
CREATE POLICY "Admin deletes orders" ON public.orders
FOR DELETE TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- order_items
DROP POLICY IF EXISTS "Admin reads order items" ON public.order_items;
CREATE POLICY "Admin reads order items" ON public.order_items
FOR SELECT TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Admin manages order items" ON public.order_items;
CREATE POLICY "Admin manages order items" ON public.order_items
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- payments
DROP POLICY IF EXISTS "Admin reads payments" ON public.payments;
CREATE POLICY "Admin reads payments" ON public.payments
FOR SELECT TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));

DROP POLICY IF EXISTS "Admin inserts payments" ON public.payments;
CREATE POLICY "Admin inserts payments" ON public.payments
FOR INSERT TO authenticated
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- discount_codes
DROP POLICY IF EXISTS "Admin manages discount codes" ON public.discount_codes;
CREATE POLICY "Admin manages discount codes" ON public.discount_codes
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- discount_redemptions
DROP POLICY IF EXISTS "Admin reads discount redemptions" ON public.discount_redemptions;
CREATE POLICY "Admin reads discount redemptions" ON public.discount_redemptions
FOR SELECT TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- newsletter_subscribers
DROP POLICY IF EXISTS "Admin manages newsletter subscribers" ON public.newsletter_subscribers;
CREATE POLICY "Admin manages newsletter subscribers" ON public.newsletter_subscribers
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- email_campaigns
DROP POLICY IF EXISTS "Admin manages email campaigns" ON public.email_campaigns;
CREATE POLICY "Admin manages email campaigns" ON public.email_campaigns
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- admin_users
DROP POLICY IF EXISTS "Admin reads admin users" ON public.admin_users;
CREATE POLICY "Admin reads admin users" ON public.admin_users
FOR SELECT TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- store_settings
DROP POLICY IF EXISTS "Admin manages store settings" ON public.store_settings;
CREATE POLICY "Admin manages store settings" ON public.store_settings
FOR ALL TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'))
WITH CHECK ((SELECT auth.jwt()->>'role' = 'authenticated'));

-- email_outbox
DROP POLICY IF EXISTS "Admin reads email outbox" ON public.email_outbox;
CREATE POLICY "Admin reads email outbox" ON public.email_outbox
FOR SELECT TO authenticated
USING ((SELECT auth.jwt()->>'role' = 'authenticated'));