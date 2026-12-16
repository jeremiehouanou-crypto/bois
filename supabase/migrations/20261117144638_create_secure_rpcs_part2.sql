/*
# Secure RPCs part 2: guest order creation, email-token confirmation, order tracking

1. Functions
- create_guest_order(payload jsonb): the ONLY way a guest creates an order.
  Validates email/PLZ/cart server-side, recomputes every price from the products table
  (client prices are never trusted), supports optional variants, computes shipping from
  the active shipping zone matching the postal code, validates a discount code by ID,
  generates a single-use email token (raw token returned once; only its HMAC is stored),
  and creates the order with status awaiting_email_confirmation.
  Returns jsonb: order_number, token (raw, to email to the customer), expires_at.
- confirm_order_by_token(p_raw_token text): single-use, 48h expiry; sets status paid or
  pending_payment based on payment method, decrements product stock, increments
  discount usage. Returns jsonb confirmation summary.
- track_order(p_order_number, p_email): returns limited status info (no address leak).
- get_order_by_token(p_raw_token): returns a limited pending-order summary for the
  confirmation page; never exposes the token or other orders.
2. Security
- SECURITY DEFINER, fixed search_path = public, extensions (gen_random_bytes, hmac live there).
- Orders/order_items have no anon policies; these RPCs are the only guest path.
- Token stored hashed (HMAC); raw token only exists in the email link, single use, 48h expiry.
*/

CREATE OR REPLACE FUNCTION generate_order_number()
RETURNS text
LANGUAGE sql VOLATILE SET search_path = public, extensions AS $$
  SELECT 'HK-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));
$$;

REVOKE EXECUTE ON FUNCTION generate_order_number() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION create_guest_order(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_item jsonb;
  v_order_id uuid;
  v_order_number text;
  v_subtotal integer := 0;
  v_shipping integer := 0;
  v_discount integer := 0;
  v_tax integer := 0;
  v_total integer := 0;
  v_zone shipping_zones;
  v_product record;
  v_variant record;
  v_line_total integer;
  v_unit_price integer;
  v_percent integer := 0;
  v_code_id uuid;
  v_code_text text;
  v_token_raw text;
  v_email text;
  v_ip text;
  v_billing_same boolean;
  v_shipping_plz text;
  v_order_plz text;
BEGIN
  v_email := lower(trim(coalesce(payload->>'email', '')));
  v_ip := NULLIF(payload->>'ip', '');
  v_billing_same := COALESCE((payload->>'billing_same')::boolean, true);
  v_shipping_plz := COALESCE(payload->>'plz', '');
  v_order_plz := v_shipping_plz;

  -- Basic validation
  IF v_email !~ '^[^@]+@[^@]+\.[^@]+$' THEN
    RAISE EXCEPTION 'invalid_email';
  END IF;
  IF v_shipping_plz !~ '^\d{5}$' THEN
    RAISE EXCEPTION 'invalid_plz';
  END IF;
  IF COALESCE(payload->>'first_name', '') = '' OR COALESCE(payload->>'last_name', '') = '' THEN
    RAISE EXCEPTION 'invalid_name';
  END IF;
  IF COALESCE(payload->>'street', '') = '' OR COALESCE(payload->>'city', '') = '' THEN
    RAISE EXCEPTION 'invalid_address';
  END IF;
  IF jsonb_array_length(COALESCE(payload->'items', '[]'::jsonb)) = 0 THEN
    RAISE EXCEPTION 'empty_cart';
  END IF;

  -- Shipping zone lookup by PLZ prefix (longest prefix wins)
  SELECT * INTO v_zone
  FROM shipping_zones
  WHERE is_active
    AND EXISTS (
      SELECT 1 FROM unnest(plz_prefixes) AS prefix
      WHERE prefix <> '' AND v_shipping_plz LIKE prefix || '%'
    )
  ORDER BY (
    SELECT max(length(prefix)) FROM unnest(plz_prefixes) AS prefix
    WHERE prefix <> '' AND v_shipping_plz LIKE prefix || '%'
  ) DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'no_shipping_zone';
  END IF;

  -- Recompute all prices server-side (client prices never trusted)
  FOR v_item IN SELECT * FROM jsonb_array_elements(payload->'items') LOOP
    IF COALESCE(v_item->>'quantity', '') !~ '^\d+$' OR (v_item->>'quantity')::int < 1 OR (v_item->>'quantity')::int > 999 THEN
      RAISE EXCEPTION 'invalid_quantity';
    END IF;

    SELECT id, name, price_cents, stock, is_active INTO v_product
    FROM products WHERE id::text = v_item->>'product_id';

    IF NOT FOUND THEN
      RAISE EXCEPTION 'product_not_found';
    END IF;
    IF NOT v_product.is_active THEN
      RAISE EXCEPTION 'product_inactive';
    END IF;

    v_unit_price := v_product.price_cents;
    v_variant := NULL;

    IF v_item->>'variant_id' IS NOT NULL AND v_item->>'variant_id' <> '' THEN
      SELECT label, price_cents, stock INTO v_variant
      FROM product_variants
      WHERE id::text = v_item->>'variant_id' AND product_id = v_product.id;
      IF NOT FOUND THEN
        RAISE EXCEPTION 'variant_not_found';
      END IF;
      v_unit_price := v_variant.price_cents;
      IF v_variant.stock < (v_item->>'quantity')::int THEN
        RAISE EXCEPTION 'insufficient_stock';
      END IF;
    ELSIF v_product.stock < (v_item->>'quantity')::int THEN
      RAISE EXCEPTION 'insufficient_stock';
    END IF;

    v_line_total := v_unit_price * (v_item->>'quantity')::int;
    v_subtotal := v_subtotal + v_line_total;
  END LOOP;

  -- Discount code (by ID, strictly validated)
  IF COALESCE(payload->>'discount_code_id', '') <> '' THEN
    SELECT id, code INTO v_code_id, v_code_text
    FROM discount_codes WHERE id::text = payload->>'discount_code_id';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'code_invalid';
    END IF;
    v_percent := validate_discount_code(v_code_text, v_email, v_subtotal);
    v_discount := floor(v_subtotal * v_percent / 100);
  END IF;

  -- Shipping with free-from threshold
  v_shipping := v_zone.base_fee_cents;
  IF v_zone.free_from_cents IS NOT NULL AND (v_subtotal - v_discount) >= v_zone.free_from_cents THEN
    v_shipping := 0;
  END IF;

  v_total := v_subtotal - v_discount + v_shipping;
  v_tax := v_total - round(v_total / 1.19);

  -- Email token: store HMAC hash, return raw once
  v_token_raw := encode(extensions.gen_random_bytes(24), 'hex');

  INSERT INTO orders (
    order_number, status,
    customer_first_name, customer_last_name, customer_email, customer_phone,
    shipping_street, shipping_plz, shipping_city, shipping_instructions,
    billing_same_as_shipping, billing_street, billing_plz, billing_city,
    subtotal_cents, shipping_cents, discount_cents, tax_cents, total_cents,
    payment_method, payment_status,
    email_token, email_token_expires_at, user_ip
  ) VALUES (
    generate_order_number(), 'awaiting_email_confirmation',
    trim(payload->>'first_name'), trim(payload->>'last_name'), v_email, NULLIF(payload->>'phone', ''),
    trim(payload->>'street'), v_order_plz, trim(payload->>'city'), NULLIF(payload->>'instructions', ''),
    v_billing_same,
    CASE WHEN v_billing_same THEN NULL ELSE NULLIF(payload->>'billing_street', '') END,
    CASE WHEN v_billing_same THEN NULL ELSE NULLIF(payload->>'billing_plz', '') END,
    CASE WHEN v_billing_same THEN NULL ELSE NULLIF(payload->>'billing_city', '') END,
    v_subtotal, v_shipping, v_discount, v_tax, v_total,
    NULLIF(payload->>'payment_method', ''), 'unpaid',
    hash_token(v_token_raw), now() + interval '48 hours', v_ip
  )
  RETURNING id, order_number INTO v_order_id, v_order_number;

  -- Insert line items with snapshot data
  FOR v_item IN SELECT * FROM jsonb_array_elements(payload->'items') LOOP
    SELECT id, name, price_cents, stock, is_active INTO v_product
    FROM products WHERE id::text = v_item->>'product_id';

    v_unit_price := v_product.price_cents;
    v_variant := NULL;

    IF v_item->>'variant_id' IS NOT NULL AND v_item->>'variant_id' <> '' THEN
      SELECT label, price_cents, stock INTO v_variant
      FROM product_variants
      WHERE id::text = v_item->>'variant_id' AND product_id = v_product.id;
      v_unit_price := v_variant.price_cents;
    END IF;

    INSERT INTO order_items (
      order_id, product_id, product_name_snapshot, variant_label,
      unit_price_cents, quantity, line_total_cents
    ) VALUES (
      v_order_id, v_product.id, v_product.name,
      CASE WHEN v_variant IS NOT NULL THEN v_variant.label ELSE NULLIF(v_item->>'variant_label', '') END,
      v_unit_price, (v_item->>'quantity')::int,
      v_unit_price * (v_item->>'quantity')::int
    );
  END LOOP;

  -- Record discount redemption
  IF v_code_id IS NOT NULL THEN
    INSERT INTO discount_redemptions (code_id, order_id, email)
    VALUES (v_code_id, v_order_id, v_email);
  END IF;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'token', v_token_raw,
    'expires_at', now() + interval '48 hours',
    'total_cents', v_total
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION create_guest_order(jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION create_guest_order(jsonb) TO anon, authenticated;

CREATE OR REPLACE FUNCTION confirm_order_by_token(p_raw_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_order orders;
  v_item record;
BEGIN
  SELECT * INTO v_order FROM orders
  WHERE email_token = hash_token(p_raw_token)
    AND status = 'awaiting_email_confirmation'
    AND email_token_expires_at > now()
    AND email_token_used_at IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  UPDATE orders
  SET status = CASE WHEN payment_method IS NULL OR payment_method IN ('invoice','cash') THEN 'paid' ELSE 'pending_payment' END,
      payment_status = CASE WHEN payment_method IS NULL OR payment_method IN ('invoice','cash') THEN 'not_required' ELSE 'pending' END,
      email_token_used_at = now(),
      updated_at = now()
  WHERE id = v_order.id
  RETURNING * INTO v_order;

  -- Decrement stock
  FOR v_item IN
    SELECT product_id, quantity FROM order_items
    WHERE order_id = v_order.id AND product_id IS NOT NULL
  LOOP
    UPDATE products SET stock = GREATEST(stock - v_item.quantity, 0), updated_at = now()
    WHERE id = v_item.product_id;
  END LOOP;

  -- Increment discount usage
  UPDATE discount_codes dc
  SET uses_count = uses_count + 1
  WHERE dc.id IN (
    SELECT code_id FROM discount_redemptions WHERE order_id = v_order.id AND code_id IS NOT NULL
  );

  RETURN jsonb_build_object(
    'status', 'confirmed',
    'order_number', v_order.order_number,
    'order_status', v_order.status,
    'total_cents', v_order.total_cents,
    'customer_email', v_order.customer_email,
    'payment_method', v_order.payment_method
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION confirm_order_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION confirm_order_by_token(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION track_order(p_order_number text, p_email text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_order orders;
  v_email text := lower(trim(coalesce(p_email, '')));
BEGIN
  SELECT * INTO v_order FROM orders
  WHERE upper(order_number) = upper(trim(p_order_number))
    AND customer_email = v_email;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'not_found');
  END IF;

  RETURN jsonb_build_object(
    'status', 'found',
    'order_number', v_order.order_number,
    'order_status', v_order.status,
    'payment_status', v_order.payment_status,
    'total_cents', v_order.total_cents,
    'created_at', v_order.created_at
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION track_order(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION track_order(text, text) TO anon, authenticated;

-- Returns a pending order summary for the token confirmation page (limited fields)
CREATE OR REPLACE FUNCTION get_order_by_token(p_raw_token text)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_order orders;
  v_items jsonb;
BEGIN
  SELECT * INTO v_order FROM orders
  WHERE email_token = hash_token(p_raw_token)
    AND email_token_expires_at > now();

  IF NOT FOUND THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'name', product_name_snapshot,
    'variant', variant_label,
    'unit_price_cents', unit_price_cents,
    'quantity', quantity,
    'line_total_cents', line_total_cents
  )), '[]'::jsonb) INTO v_items
  FROM order_items WHERE order_id = v_order.id;

  RETURN jsonb_build_object(
    'status', CASE WHEN v_order.status = 'awaiting_email_confirmation' THEN 'pending' ELSE 'already_processed' END,
    'order_number', v_order.order_number,
    'order_status', v_order.status,
    'customer_first_name', v_order.customer_first_name,
    'customer_last_name', v_order.customer_last_name,
    'subtotal_cents', v_order.subtotal_cents,
    'shipping_cents', v_order.shipping_cents,
    'discount_cents', v_order.discount_cents,
    'tax_cents', v_order.tax_cents,
    'total_cents', v_order.total_cents,
    'payment_method', v_order.payment_method,
    'payment_status', v_order.payment_status,
    'expires_at', v_order.email_token_expires_at,
    'items', v_items
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION get_order_by_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_order_by_token(text) TO anon, authenticated;
