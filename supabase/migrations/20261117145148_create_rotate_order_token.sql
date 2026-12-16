/*
# Order email token rotation RPC

1. Functions
- rotate_order_email_token(p_order_id uuid): issues a NEW single-use raw email token for
  an order that is still awaiting confirmation. Stores only the HMAC hash; returns the raw
  token once (edge function emails it to the customer). Allows re-sending the
  finalization e-mail (first send + admin resend).
2. Security
- SECURITY DEFINER, fixed search_path.
- Revoked from PUBLIC/anon; granted to service_role only (edge function).
- Only works while the order is still awaiting_email_confirmation.
*/

CREATE OR REPLACE FUNCTION rotate_order_email_token(p_order_id uuid)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE
  v_status text;
  v_raw text := encode(extensions.gen_random_bytes(24), 'hex');
BEGIN
  SELECT status INTO v_status FROM orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'order_not_found';
  END IF;
  IF v_status <> 'awaiting_email_confirmation' THEN
    RAISE EXCEPTION 'order_not_awaiting_confirmation';
  END IF;

  UPDATE orders
  SET email_token = hash_token(v_raw),
      email_token_expires_at = now() + interval '48 hours',
      email_token_used_at = NULL,
      updated_at = now()
  WHERE id = p_order_id;

  RETURN v_raw;
END;
$$;

REVOKE EXECUTE ON FUNCTION rotate_order_email_token(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION rotate_order_email_token(uuid) TO service_role;
