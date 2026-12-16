/*
# Seed data: category names + default shipping zone + default settings

1. Seeds (names/structure only, no invented products or prices)
- categories: Brennholz, Kaminholz, Holzbriketts, Holzpellets, Anzuendholz (the spec's store routes)
- shipping_zones: one deactivated placeholder zone covering all DE postal codes — the admin
  configures real fees in the admin area before launch.
- store_settings: default keys (contact, payment flags, newsletter popup config) with
  neutral defaults, no invented business data.
2. Notes
- All idempotent via ON CONFLICT on unique slugs/keys.
*/

INSERT INTO categories (slug, name, is_active, sort_order) VALUES
  ('brennholz', 'Brennholz', true, 10),
  ('kaminholz', 'Kaminholz', true, 20),
  ('holzbriketts', 'Holzbriketts', true, 30),
  ('holzpellets', 'Holzpellets', true, 40),
  ('anzuendholz', 'Anzündholz', true, 50)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO shipping_zones (name, plz_prefixes, base_fee_cents, free_from_cents, delivery_days, is_active)
SELECT 'Deutschland (Standard)', ARRAY['0','1','2','3','4','5','6','7','8','9'], 0, NULL, NULL, false
WHERE NOT EXISTS (SELECT 1 FROM shipping_zones);

INSERT INTO store_settings (key, value) VALUES
  ('contact', jsonb_build_object(
    'company', '', 'street', '', 'plz', '', 'city', '',
    'email', '', 'phone', '',
    'hours', '', 'facebook', '', 'instagram', ''
  )),
  ('payments', jsonb_build_object(
    'stripe_enabled', false, 'paypal_enabled', false,
    'invoice_enabled', true, 'prepayment_enabled', true
  )),
  ('newsletter_popup', jsonb_build_object(
    'enabled', true, 'percent', 10,
    'title', '10 % Rabatt auf Ihre erste Bestellung!',
    'text', 'Melden Sie sich für unseren Newsletter an und sichern Sie sich Ihren persönlichen Rabattcode.',
    'delay_seconds', 20
  )),
  ('order_finalization', jsonb_build_object(
    'mode', 'email',
    'note', 'Nach dem Absenden der Bestellung erhalten Sie eine E-Mail mit einem persönlichen Link zur Fertigstellung Ihrer Bestellung.'
  )),
  ('shipping_notice', jsonb_build_object('text', ''))
ON CONFLICT (key) DO NOTHING;
