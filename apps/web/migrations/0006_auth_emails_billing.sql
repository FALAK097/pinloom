-- Pinloom auth verification, platform email logs, onboarding drip, and payment tracking
-- Additive and safe on existing production data.

ALTER TABLE users ADD COLUMN email_verified_at INTEGER;
UPDATE users SET email_verified_at = created_at WHERE email_verified_at IS NULL;
ALTER TABLE users ADD COLUMN marketing_unsubscribed_at INTEGER;

ALTER TABLE workspaces ADD COLUMN first_paid_at INTEGER;
ALTER TABLE workspaces ADD COLUMN last_payment_at INTEGER;

CREATE TABLE IF NOT EXISTS email_otps (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  purpose TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS email_otps_lookup_idx ON email_otps(email, purpose, created_at);
CREATE INDEX IF NOT EXISTS email_otps_expires_idx ON email_otps(expires_at);

CREATE TABLE IF NOT EXISTS email_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  workspace_id TEXT REFERENCES workspaces(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  template TEXT NOT NULL,
  idempotency_key TEXT UNIQUE,
  status TEXT NOT NULL,
  provider TEXT,
  provider_ref TEXT,
  error_message TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS email_logs_user_template_idx ON email_logs(user_id, template);
CREATE INDEX IF NOT EXISTS email_logs_workspace_idx ON email_logs(workspace_id, created_at);
