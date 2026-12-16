/*
# Secure RPCs part 1: helpers, public settings, discount validation, newsletter double opt-in

1. Functions
- get_secret_key(): internal HMAC secret (stored in store_settings), not executable publicly.
- get_public_settings(): returns only non-secret store settings.
- validate_discount_code(p_code, p_email, p_subtotal): validates an active code (expiry, min order, max uses, single use per email) and returns its percent only.
- newsletter_subscribe(p_email, p_consent, p_ip): idempotent subscribe creating pending status.
- newsletter_confirm(p_raw_token): HMAC-signed double opt-in confirmation; generates a personal discount code on first confirmation.
- newsletter_unsubscribe(p_raw_token): HMAC-signed unsubscribe.
- newsletter_create_optin_token(p_email): internal; creates double opt-in token, called by edge function via service role.
2. Security
- All SECURITY DEFINER with fixed search_path = public, extensions.
- EXECUTE revoked from PUBLIC on internals; public RPCs granted to anon, authenticated.
- Discount codes are never directly readable by anon; only the percent is returned by validation.
*/

INSERT INTO store_settings (key, value)
VALUES ('_secret_key', jsonb_build_object('key', encode(gen_random_bytes(32), 'hex')))
ON CONFLICT (key) DO NOTHING;

CREATE OR REPLACE FUNCTION get_secret_key()
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT (value->>'key') FROM store_settings WHERE key = '_secret_key';
$$;

REVOKE EXECUTE ON FUNCTION get_secret_key() FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION hash_token(p_raw text)
RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
  SELECT encode(extensions.hmac(p_raw, get_secret_key(), 'sha256'), 'hex');
$$;

REVOKE EXECUTE ON FUNCTION hash_token(text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION get_public_settings()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(jsonb_object_agg(key, value), '{}'::jsonb)
  FROM store_settings
  WHERE NOT (key LIKE '\_%' ESCAPE '\');
$$;

REVOKE EXECUTE ON FUNCTION get_public_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION get_public_settings() TO anon, authenticated;

CREATE OR REPLACE FUNCTION validate_discount_code(p_code text, p_email text, p_subtotal integer)
RETURNS integer
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_code discount_codes;
  v_email text := lower(coalesce(p_email, ''));
BEGIN
  SELECT * INTO v_code FROM discount_codes WHERE upper(code) = upper(trim(p_code));
  IF NOT FOUND THEN
    RAISE EXCEPTION 'code_invalid';
  END IF;
  IF NOT v_code.is_active THEN
    RAISE EXCEPTION 'code_inactive';
  END IF;
  IF v_code.expires_at IS NOT NULL AND v_code.expires_at < now() THEN
    RAISE EXCEPTION 'code_expired';
  END IF;
  IF v_code.max_uses IS NOT NULL AND v_code.uses_count >= v_code.max_uses THEN
    RAISE EXCEPTION 'code_exhausted';
  END IF;
  IF v_code.min_order_cents IS NOT NULL AND p_subtotal < v_code.min_order_cents THEN
    RAISE EXCEPTION 'code_min_order';
  END IF;
  IF v_code.single_use_per_email AND EXISTS (
    SELECT 1 FROM discount_redemptions r
    WHERE r.code_id = v_code.id AND lower(r.email) = v_email
  ) THEN
    RAISE EXCEPTION 'code_already_used';
  END IF;
  RETURN v_code.percent;
END;
$$;

REVOKE EXECUTE ON FUNCTION validate_discount_code(text, text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION validate_discount_code(text, text, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION newsletter_subscribe(p_email text, p_consent boolean, p_ip text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_email text := lower(trim(p_email));
  v_status text;
BEGIN
  IF v_email !~ '^[^@]+@[^@]+\.[^@]+$' THEN
    RAISE EXCEPTION 'invalid_email';
  END IF;
  IF NOT p_consent THEN
    RAISE EXCEPTION 'consent_required';
  END IF;

  SELECT double_opt_in_status INTO v_status
  FROM newsletter_subscribers WHERE email = v_email;

  IF FOUND THEN
    IF v_status = 'unsubscribed' THEN
      UPDATE newsletter_subscribers
      SET double_opt_in_status = 'pending', consent = true, ip = p_ip
      WHERE email = v_email;
      RETURN 'pending';
    END IF;
    RETURN v_status;
  END IF;

  INSERT INTO newsletter_subscribers (email, consent, double_opt_in_status, ip)
  VALUES (v_email, true, 'pending', p_ip);
  RETURN 'pending';
END;
$$;

REVOKE EXECUTE ON FUNCTION newsletter_subscribe(text, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION newsletter_subscribe(text, boolean, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION newsletter_confirm(p_raw_token text)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_token_hash text := hash_token(p_raw_token);
  v_email text;
  v_code text;
  v_existing text;
BEGIN
  SELECT replace(key, '_newsletter_token_', '') INTO v_email
  FROM store_settings
  WHERE key LIKE '\_newsletter\_token\_%' ESCAPE '\'
    AND value->>'token' = v_token_hash;

  IF v_email IS NULL THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  UPDATE newsletter_subscribers
  SET double_opt_in_status = 'confirmed', confirmed_at = now()
  WHERE email = v_email AND double_opt_in_status = 'pending';

  DELETE FROM store_settings WHERE key = '_newsletter_token_' || v_email;

  -- Personal discount code derived deterministically from email
  v_code := 'NEWS-' || upper(substr(encode(extensions.hmac(v_email, get_secret_key(), 'sha256'), 'hex'), 1, 8));

  SELECT code INTO v_existing FROM discount_codes WHERE code = v_code;
  IF v_existing IS NULL THEN
    INSERT INTO discount_codes (code, percent, single_use_per_email, is_active)
    VALUES (v_code, 10, true, true);
  END IF;

  RETURN jsonb_build_object('status', 'confirmed', 'code', v_code);
END;
$$;

REVOKE EXECUTE ON FUNCTION newsletter_confirm(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION newsletter_confirm(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION newsletter_unsubscribe(p_raw_token text)
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_token_hash text := hash_token(p_raw_token);
  v_email text;
BEGIN
  SELECT replace(key, '_newsletter_token_', '') INTO v_email
  FROM store_settings
  WHERE key LIKE '\_newsletter\_token\_%' ESCAPE '\'
    AND value->>'token' = v_token_hash;
  IF v_email IS NULL THEN
    RETURN false;
  END IF;
  UPDATE newsletter_subscribers
  SET double_opt_in_status = 'unsubscribed'
  WHERE email = v_email;
  DELETE FROM store_settings WHERE key = '_newsletter_token_' || v_email;
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION newsletter_unsubscribe(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION newsletter_unsubscribe(text) TO anon, authenticated;

-- Internal: creates the double opt-in token for a subscriber (edge function, service role)
CREATE OR REPLACE FUNCTION newsletter_create_optin_token(p_email text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_email text := lower(trim(p_email));
  v_raw text := encode(gen_random_bytes(24), 'hex');
BEGIN
  INSERT INTO store_settings (key, value)
  VALUES (
    '_newsletter_token_' || v_email,
    jsonb_build_object('token', hash_token(v_raw), 'created_at', now())
  )
  ON CONFLICT (key) DO UPDATE SET value = jsonb_build_object('token', hash_token(v_raw), 'created_at', now());
  RETURN v_raw;
END;
$$;

REVOKE EXECUTE ON FUNCTION newsletter_create_optin_token(text) FROM PUBLIC, anon, authenticated;
