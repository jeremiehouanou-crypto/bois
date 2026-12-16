/*
# HOLZKRAFT DIREKT — full store schema

1. New Tables
- categories: product categories (slug, name, description, image, sort order, active flag)
- products: catalog items with pricing in cents, wood attributes, stock, delivery, flags
- product_images / product_keywords / product_variants: child tables of products
- orders: guest orders with customer/shipping fields, totals in cents, email token for finalization
- order_items: line-item snapshots attached to an order
- payments: payment records (provider, ref, amount, status)
- shipping_zones: DE delivery zones by postal-code prefixes with fees, free threshold, lead time
- discount_codes: promo codes (percent, min order, max uses, expiry, single-use-per-email)
- discount_redemptions: per-code/per-order redemption tracking
- newsletter_subscribers: double opt-in subscribers with consent, IP, confirmation status
- email_campaigns: admin-authored newsletter campaigns
- admin_users: role registry for admin users
- store_settings: key/value JSON settings

2. Security
- RLS enabled on every table.
- Public catalog tables readable by anon/authenticated when active; admin (authenticated) full CRUD.
- Orders/payments/newsletter/campaigns/admin_users/settings: no public access; admins read; guests create orders via SECURITY DEFINER RPC only.
- discount_codes: no direct public read; validation through secure RPC.
- Explicit GRANTs for anon/authenticated/service_role per table.
- Indexes on slugs, foreign keys, order numbers, tokens.
*/

-- ============ CATALOG ============

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  image_url text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  compare_price_cents integer CHECK (compare_price_cents IS NULL OR compare_price_cents >= 0),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  wood_type text,
  description_short text,
  description_long text,
  log_length_cm integer,
  volume_label text,
  moisture_rate numeric(5,2),
  stock integer NOT NULL DEFAULT 0,
  delivery_days integer,
  is_active boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  url text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS product_keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  keyword text NOT NULL
);

CREATE TABLE IF NOT EXISTS product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents >= 0),
  stock integer NOT NULL DEFAULT 0
);

-- ============ ORDERS ============

CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'awaiting_email_confirmation'
    CHECK (status IN ('awaiting_email_confirmation','pending_payment','paid','processing','shipped','in_delivery','delivered','cancelled','refunded')),
  customer_first_name text NOT NULL,
  customer_last_name text NOT NULL,
  customer_email text NOT NULL,
  customer_phone text,
  shipping_street text NOT NULL,
  shipping_plz text NOT NULL,
  shipping_city text NOT NULL,
  shipping_instructions text,
  billing_same_as_shipping boolean NOT NULL DEFAULT true,
  billing_street text,
  billing_plz text,
  billing_city text,
  subtotal_cents integer NOT NULL DEFAULT 0,
  shipping_cents integer NOT NULL DEFAULT 0,
  discount_cents integer NOT NULL DEFAULT 0,
  tax_cents integer NOT NULL DEFAULT 0,
  total_cents integer NOT NULL DEFAULT 0,
  payment_method text,
  payment_status text NOT NULL DEFAULT 'unpaid',
  email_token text,
  email_token_expires_at timestamptz,
  email_token_used_at timestamptz,
  user_ip text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name_snapshot text NOT NULL,
  variant_label text,
  unit_price_cents integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  line_total_cents integer NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider text NOT NULL,
  provider_ref text,
  amount_cents integer NOT NULL,
  status text NOT NULL,
  raw_payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============ SHIPPING / DISCOUNTS ============

CREATE TABLE IF NOT EXISTS shipping_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  plz_prefixes text[] NOT NULL DEFAULT '{}',
  base_fee_cents integer NOT NULL DEFAULT 0,
  free_from_cents integer,
  delivery_days integer,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS discount_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  percent integer NOT NULL CHECK (percent > 0 AND percent <= 100),
  min_order_cents integer,
  max_uses integer,
  uses_count integer NOT NULL DEFAULT 0,
  expires_at timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  single_use_per_email boolean NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS discount_redemptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_id uuid NOT NULL REFERENCES discount_codes(id) ON DELETE CASCADE,
  order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  email text NOT NULL
);

-- ============ NEWSLETTER / ADMIN / SETTINGS ============

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  consent boolean NOT NULL DEFAULT false,
  double_opt_in_status text NOT NULL DEFAULT 'pending'
    CHECK (double_opt_in_status IN ('pending','confirmed','unsubscribed')),
  confirmed_at timestamptz,
  ip text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS email_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject text NOT NULL,
  body text NOT NULL,
  audience text NOT NULL DEFAULT 'confirmed',
  sent_at timestamptz,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent'))
);

CREATE TABLE IF NOT EXISTS admin_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  role text NOT NULL DEFAULT 'admin' CHECK (role IN ('admin','owner'))
);

CREATE TABLE IF NOT EXISTS store_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============ INDEXES ============

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_keywords_product ON product_keywords(product_id);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_orders_email_token ON orders(email_token);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_discount_redemptions_code ON discount_redemptions(code_id);

-- ============ RLS ============

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE discount_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE newsletter_subscribers ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_settings ENABLE ROW LEVEL SECURITY;

-- Catalog: public read of active rows, admin full control
DROP POLICY IF EXISTS "Public read active categories" ON categories;
CREATE POLICY "Public read active categories" ON categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin manages categories" ON categories;
CREATE POLICY "Admin manages categories" ON categories
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public read active products" ON products;
CREATE POLICY "Public read active products" ON products
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin manages products" ON products
  ;CREATE POLICY "Admin manages products" ON products
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public read product images" ON product_images;
CREATE POLICY "Public read product images" ON product_images
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_images.product_id
        AND (p.is_active = true OR auth.role() = 'authenticated')
    )
  );

DROP POLICY IF EXISTS "Admin manages product images" ON product_images;
CREATE POLICY "Admin manages product images" ON product_images
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public read product keywords" ON product_keywords;
CREATE POLICY "Public read product keywords" ON product_keywords
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_keywords.product_id
        AND (p.is_active = true OR auth.role() = 'authenticated')
    )
  );

DROP POLICY IF EXISTS "Admin manages product keywords" ON product_keywords;
CREATE POLICY "Admin manages product keywords" ON product_keywords
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Public read product variants" ON product_variants;
CREATE POLICY "Public read product variants" ON product_variants
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM products p
      WHERE p.id = product_variants.product_id
        AND (p.is_active = true OR auth.role() = 'authenticated')
    )
  );

DROP POLICY IF EXISTS "Admin manages product variants" ON product_variants;
CREATE POLICY "Admin manages product variants" ON product_variants
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Shipping zones: public read of active zones, admin full control
DROP POLICY IF EXISTS "Public read active shipping zones" ON shipping_zones;
CREATE POLICY "Public read active shipping zones" ON shipping_zones
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin manages shipping zones" ON shipping_zones;
CREATE POLICY "Admin manages shipping zones" ON shipping_zones
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Orders & children: no public access; guests insert via RPC only; admins read/manage
DROP POLICY IF EXISTS "Admin reads orders" ON orders;
CREATE POLICY "Admin reads orders" ON orders
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin updates orders" ON orders;
CREATE POLICY "Admin updates orders" ON orders
  FOR UPDATE TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin deletes orders" ON orders;
CREATE POLICY "Admin deletes orders" ON orders
  FOR DELETE TO authenticated
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin reads order items" ON order_items;
CREATE POLICY "Admin reads order items" ON order_items
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin manages order items" ON order_items;
CREATE POLICY "Admin manages order items" ON order_items
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin reads payments" ON payments;
CREATE POLICY "Admin reads payments" ON payments
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin inserts payments" ON payments;
CREATE POLICY "Admin inserts payments" ON payments
  FOR INSERT TO authenticated
  WITH CHECK (auth.role() = 'authenticated');

-- Discount codes: no public read; admin manages; validation via RPC
DROP POLICY IF EXISTS "Admin manages discount codes" ON discount_codes;
CREATE POLICY "Admin manages discount codes" ON discount_codes
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin reads discount redemptions" ON discount_redemptions;
CREATE POLICY "Admin reads discount redemptions" ON discount_redemptions
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

-- Newsletter: guests can subscribe/update own row via RPC; admin full access
DROP POLICY IF EXISTS "Admin manages newsletter subscribers" ON newsletter_subscribers;
CREATE POLICY "Admin manages newsletter subscribers" ON newsletter_subscribers
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin manages email campaigns" ON email_campaigns;
CREATE POLICY "Admin manages email campaigns" ON email_campaigns
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin reads admin users" ON admin_users;
CREATE POLICY "Admin reads admin users" ON admin_users
  FOR SELECT TO authenticated
  USING (auth.role() = 'authenticated');

-- Store settings: public read only of a non-secret subset via RPC; admin manages
DROP POLICY IF EXISTS "Admin manages store settings" ON store_settings;
CREATE POLICY "Admin manages store settings" ON store_settings
  FOR ALL TO authenticated
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- ============ GRANTS ============

GRANT SELECT ON categories, products, product_images, product_keywords, product_variants, shipping_zones TO anon, authenticated;
GRANT SELECT, UPDATE ON orders TO authenticated;
GRANT INSERT, DELETE ON orders TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON order_items, product_images, product_keywords, product_variants, categories, products, shipping_zones, discount_codes, email_campaigns, newsletter_subscribers, store_settings TO authenticated;
GRANT SELECT ON payments, discount_redemptions, admin_users TO authenticated;
GRANT INSERT ON payments TO authenticated;
GRANT SELECT, INSERT ON orders TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON order_items, payments TO service_role;
GRANT SELECT, INSERT, UPDATE ON newsletter_subscribers TO service_role;
GRANT SELECT, INSERT ON discount_redemptions TO service_role;
GRANT SELECT, INSERT, UPDATE ON orders TO anon;
GRANT SELECT ON discount_codes TO service_role;