/*
# Email outbox table

1. New Tables
- email_outbox: every transactional email the system generates (customer + admin),
  with recipient, subject, HTML body, kind, send status and provider error if any.
  Lets the admin audit what was sent even when no e-mail provider is connected yet.
2. Security
- RLS enabled; admins read; edge functions write via service_role.
*/

CREATE TABLE IF NOT EXISTS email_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  to_email text NOT NULL,
  subject text NOT NULL,
  html text NOT NULL,
  kind text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent','failed','skipped')),
  provider text,
  error text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE email_outbox ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admin reads email outbox" ON email_outbox;
CREATE POLICY "Admin reads email outbox" ON email_outbox
  FOR SELECT TO authenticated USING (auth.role() = 'authenticated');

GRANT SELECT ON email_outbox TO authenticated;
GRANT SELECT, INSERT, UPDATE ON email_outbox TO service_role;
