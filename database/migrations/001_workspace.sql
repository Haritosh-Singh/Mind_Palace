-- Run as the migration owner. The application connects as a separate non-owner login.
CREATE ROLE keypalace_app NOLOGIN NOBYPASSRLS;
CREATE SCHEMA keypalace;
REVOKE ALL ON SCHEMA keypalace FROM PUBLIC;
GRANT USAGE ON SCHEMA keypalace TO keypalace_app;
SET LOCAL search_path TO keypalace, pg_catalog;

CREATE TABLE plans (
  plan_id text PRIMARY KEY CHECK (plan_id IN ('free','premium')),
  plan_name text NOT NULL,
  price_paise integer NOT NULL CHECK (price_paise >= 0),
  currency text NOT NULL CHECK (currency = 'INR'),
  feature_limits jsonb NOT NULL,
  active boolean NOT NULL DEFAULT true
);
INSERT INTO plans VALUES
 ('free','Free',0,'INR','{"rooms":10,"aiDays":7}',true),
 ('premium','KeyPalace Premium Lifetime',29900,'INR','{"rooms":null,"aiDays":null,"standardPrice":49900}',true);

CREATE TABLE profiles (
  user_id text PRIMARY KEY,
  full_name text NOT NULL,
  email text NOT NULL,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE user_settings (
  user_id text PRIMARY KEY REFERENCES profiles ON DELETE CASCADE,
  theme text NOT NULL DEFAULT 'system' CHECK(theme IN ('system','dark','light')),
  preferences jsonb NOT NULL DEFAULT '{}',
  notification_settings jsonb NOT NULL DEFAULT '{}',
  preferred_ai_provider text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE palaces (
  palace_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES profiles ON DELETE CASCADE,
  palace_name text NOT NULL,
  description text NOT NULL DEFAULT '',
  palace_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, palace_id)
);
CREATE UNIQUE INDEX palace_names ON palaces(user_id,lower(palace_name));
CREATE TABLE rooms (
  room_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  palace_id uuid NOT NULL,
  user_id text NOT NULL,
  room_name text NOT NULL,
  code text NOT NULL,
  room_data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (user_id, palace_id) REFERENCES palaces(user_id, palace_id) ON DELETE CASCADE,
  UNIQUE (user_id, palace_id, code)
);
CREATE TABLE ai_usage (
  usage_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES profiles ON DELETE CASCADE,
  request_id uuid NOT NULL,
  provider text NOT NULL,
  feature text NOT NULL DEFAULT 'generation',
  status text NOT NULL CHECK(status IN ('reserved','completed','failed')),
  used_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE(user_id, request_id)
);
CREATE INDEX usage_window ON ai_usage(user_id, status, completed_at DESC);
CREATE UNIQUE INDEX one_generation ON ai_usage(user_id) WHERE status='reserved';
CREATE TABLE payments (
  payment_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES profiles ON DELETE CASCADE,
  razorpay_order_id text NOT NULL UNIQUE,
  razorpay_payment_id text UNIQUE,
  amount_paise integer NOT NULL CHECK (amount_paise > 0),
  currency text NOT NULL CHECK (currency='INR'),
  status text NOT NULL CHECK(status IN ('pending','failed','captured','refunded','disputed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  verified_at timestamptz,
  UNIQUE(user_id, payment_id)
);
CREATE UNIQUE INDEX open_purchase ON payments(user_id) WHERE status='pending';
CREATE INDEX payment_history ON payments(user_id, created_at DESC);
CREATE TABLE entitlements (
  user_id text PRIMARY KEY REFERENCES profiles ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'free' REFERENCES plans,
  access_type text NOT NULL DEFAULT 'free' CHECK(access_type IN ('free','lifetime')),
  status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','revoked')),
  activated_at timestamptz,
  expires_at timestamptz,
  payment_id uuid,
  FOREIGN KEY(user_id, payment_id) REFERENCES payments(user_id, payment_id),
  CHECK(plan='free' OR (access_type='lifetime' AND payment_id IS NOT NULL AND activated_at IS NOT NULL))
);
CREATE TABLE invoices (
  invoice_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  payment_id uuid UNIQUE NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(user_id, payment_id) REFERENCES payments(user_id, payment_id) ON DELETE CASCADE
);
CREATE TABLE webhook_events (
  event_id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES profiles ON DELETE CASCADE,
  event_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE audit_logs (
  log_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL REFERENCES profiles ON DELETE CASCADE,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audits ON audit_logs(user_id, created_at);
CREATE TABLE rate_limits (
  user_id text PRIMARY KEY REFERENCES profiles ON DELETE CASCADE,
  bucket timestamptz NOT NULL,
  hits int NOT NULL
);
DO $migration$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['quiz_progress','repetition_progress','walkthrough_progress'] LOOP
    EXECUTE format('CREATE TABLE %I (
      user_id text NOT NULL, palace_id uuid NOT NULL, progress jsonb NOT NULL,
      updated_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(user_id, palace_id),
      FOREIGN KEY(user_id, palace_id) REFERENCES palaces(user_id, palace_id) ON DELETE CASCADE
    )',t);
  END LOOP;
  FOREACH t IN ARRAY ARRAY['profiles','user_settings','palaces','rooms','entitlements','payments',
    'invoices','webhook_events','ai_usage','audit_logs','rate_limits','quiz_progress',
    'repetition_progress','walkthrough_progress'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY owner_only ON %I TO keypalace_app
      USING (user_id = current_setting(''keypalace.user_id'',true))
      WITH CHECK (user_id = current_setting(''keypalace.user_id'',true))', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO keypalace_app', t);
  END LOOP;
END
$migration$;
GRANT SELECT ON plans TO keypalace_app;
-- Signed webhook lookup is limited to an exact provider order and a transaction-local setting.
CREATE POLICY webhook_lookup ON payments FOR SELECT TO keypalace_app
  USING (razorpay_order_id = current_setting('keypalace.webhook_order',true));
