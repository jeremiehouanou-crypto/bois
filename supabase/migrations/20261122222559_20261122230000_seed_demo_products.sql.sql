/*
# Seed demo firewood products

1. Purpose
- The shop currently has 5 categories (Brennholz, Kaminholz, Holzbriketts, Holzpellets, Anzündholz) but zero products, so the storefront and search are empty. This migration adds one realistic demo product per category so the shop, product pages, cart and admin screens can be exercised.

2. New Tables
- None.

3. Modified Tables
- `products`: inserts 5 rows (idempotent via stable slugs). Each product references its category by the category's stable slug, never by a hardcoded uuid.
- `product_images`: one placeholder image per product pointing to the existing local placeholder `/hero-firewood.webp`.
- `product_variants`: a 25 L / 35 L variant pair for the Kaminholz product only.
- `product_keywords`: search keywords per product (wood type and common German search terms).

4. Security
- No RLS, policy or grant changes: rows are only inserted, respecting all existing policies. Public read of active products was already granted.

5. Notes
- Prices are stored in cents, including 19% German VAT where noted in the product copy.
- Images use the existing public placeholder so nothing has to be uploaded manually.
*/

INSERT INTO products (slug, name, price_cents, compare_price_cents, category_id, wood_type, description_short, description_long, log_length_cm, volume_label, moisture_rate, stock, delivery_days, is_active, is_featured)
SELECT v.slug, v.name, v.price_cents, v.compare_price_cents, c.id, v.wood_type, v.description_short, v.description_long, v.log_length_cm, v.volume_label, v.moisture_rate, v.stock, v.delivery_days, true, v.is_featured
FROM (VALUES
  ('brennholz-buche-1-rm', 'Buchebrennholz 1 RM', 11900, 13900, 'brennholz', 'Buche', 'Ofenfertiges Buchenholz, 33 cm lang, luftgetrocknet mit ca. 18 % Restfeuchte.', 'Unser Buchenbrennholz stammt aus nachhaltiger regionaler Forstwirtschaft. Es wurde zwei Jahre luftgetrocknet und erreicht eine Restfeuchte von ca. 18 % – ideal für Kamin und Ofen. Hoher Heizwert, angenehmes Flammenbild, langes Glühen. Preis inkl. 19 % MwSt. zzgl. Versand.', 33, '1 Raummeter', 18.0, 40, 3, true),
  ('kaminholz-esche-25l', 'Eschenkaminholz 25 L', 1490, NULL, 'kaminholz', 'Esche', 'Handlicher 25-Liter-Karton Eschenkaminholz, 25 cm lang, perfekt für den Ofen zu Hause.', 'Eschenholz brennt auch leicht feucht noch sauber ab und eignet sich hervorragend für den Kamin. Der 25-Liter-Karton passt in jeden Kofferraum und lässt sich bequem im Keller lagern. Scheitlänge ca. 25 cm, Restfeuchte unter 20 %. Preis inkl. 19 % MwSt. zzgl. Versand.', 25, '25 Liter', 19.5, 120, 3, true),
  ('holzbriketts-rindebuße-960kg', 'Rindenfreie Buchen-Holzbriketts 960 kg', 34900, 37900, 'holzbriketts', 'Buche', 'Rindenfreie Buchenholzbriketts auf Palette, 960 kg, lange Brenndauer und minimale Asche.', 'Unsere Buchenholzbriketts werden ohne Rinde gepresst – ohne Klebstoff und ohne Zusätze. Sie brennen langsam, gleichmäßig und fast rückstandsfrei ab. Die Palette mit 960 kg reicht für eine ganze Heizsaison. Preis inkl. 19 % MwSt. zzgl. Versand.', NULL, '960 kg Palette', 8.0, 15, 5, true),
  ('holzpellets-6mm-750kg', 'Premium-Holzpellets 6 mm, 750 kg', 32900, NULL, 'holzpellets', 'Kiefer', 'ENplus A1 zertifizierte Holzhackschnitzel-Pellets auf Palette, 750 kg, 6 mm Durchmesser.', 'Zertifizierte Premium-Pellets (ENplus A1) aus heimischen Weichhölzern. Hoher Heizwert, geringer Ascheanteil und stabile Qualität für alle gängigen Pelletöfen und -kessel. Lieferung auf Einwegpalette bis zur Bordsteinkante. Preis inkl. 19 % MwSt. zzgl. Versand.', NULL, '750 kg Palette', 7.5, 25, 5, false),
  ('anzuendholz-fichtennadeln', 'Anzündholz mit Fichtennadeln', 690, NULL, 'anzuendholz', 'Fichte', 'Natürliches Anzündholz aus Fichtenholz mit harzreichen Nadeln – entzündet ohne chemische Hilfe.', 'Fein gespaltenes Fichtenholz mit harzreichen Ästen und Nadeln – der natürliche Weg zum schnellen Feuer. Ausreichend für ca. 20 Anzündvorgänge, komplett ohne chemische Brandbeschleuniger. Preis inkl. 19 % MwSt. zzgl. Versand.', NULL, 'Kiste ca. 3 kg', 15.0, 200, 2, false)
) AS v(slug, name, price_cents, compare_price_cents, cat_slug, wood_type, description_short, description_long, log_length_cm, volume_label, moisture_rate, stock, delivery_days, is_featured)
JOIN categories c ON c.slug = v.cat_slug
WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.slug = v.slug);

INSERT INTO product_images (product_id, url, sort_order, is_primary)
SELECT p.id, '/hero-firewood.webp', 0, true
FROM products p
WHERE p.slug IN ('brennholz-buche-1-rm','kaminholz-esche-25l','holzbriketts-rindebuße-960kg','holzpellets-6mm-750kg','anzuendholz-fichtennadeln')
  AND NOT EXISTS (SELECT 1 FROM product_images i WHERE i.product_id = p.id);

INSERT INTO product_variants (product_id, label, price_cents, stock)
SELECT p.id, v.label, v.price_cents, v.stock
FROM products p
JOIN (VALUES ('25 L Karton', 1490, 120), ('35 L Karton', 1990, 80)) AS v(label, price_cents, stock)
  ON p.slug = 'kaminholz-esche-25l'
WHERE NOT EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.label = v.label);

INSERT INTO product_keywords (product_id, keyword)
SELECT p.id, k.keyword
FROM products p
JOIN (VALUES
  ('brennholz-buche-1-rm', 'Buchenholz'),
  ('brennholz-buche-1-rm', 'Buchebrennholz'),
  ('brennholz-buche-1-rm', 'Ofenholz'),
  ('kaminholz-esche-25l', 'Eschenholz'),
  ('kaminholz-esche-25l', 'Kaminofen'),
  ('holzbriketts-rindebuße-960kg', 'Briketts'),
  ('holzbriketts-rindebuße-960kg', 'Buchenbriketts'),
  ('holzpellets-6mm-750kg', 'Pellets'),
  ('holzpellets-6mm-750kg', 'ENplus'),
  ('anzuendholz-fichtennadeln', 'Anzünder'),
  ('anzuendholz-fichtennadeln', 'WooDWool')
) AS k(prod_slug, keyword) ON p.slug = k.prod_slug
WHERE NOT EXISTS (SELECT 1 FROM product_keywords pk WHERE pk.product_id = p.id AND pk.keyword = k.keyword);