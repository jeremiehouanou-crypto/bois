/*
# First-admin setup RPCs

1. Functions
- is_admin_setup(): returns true if at least one admin exists in admin_users. Public so the
  login page can decide between "create first admin" and "sign in".
- setup_first_admin(): registers the currently authenticated user as the first admin.
  Only works when admin_users is empty AND the caller is authenticated — so the very first
  person to create an account through the admin login page becomes the admin, and nobody
  can afterwards self-promote.
2. Security
- SECURITY DEFINER with fixed search_path; admin_users has no anon policies, these RPCs are
  the only path for bootstrapping.
*/

CREATE OR REPLACE FUNCTION is_admin_setup()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM admin_users);
$$;

REVOKE EXECUTE ON FUNCTION is_admin_setup() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_admin_setup() TO anon, authenticated;

CREATE OR REPLACE FUNCTION setup_first_admin()
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_email text;
  v_count integer;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  SELECT count(*) INTO v_count FROM admin_users;
  IF v_count > 0 THEN
    RETURN false;
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = auth.uid();
  IF v_email IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  INSERT INTO admin_users (email, role) VALUES (v_email, 'owner');
  RETURN true;
END;
$$;

REVOKE EXECUTE ON FUNCTION setup_first_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION setup_first_admin() TO authenticated;
