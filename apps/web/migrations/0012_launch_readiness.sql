-- Pinloom launch readiness: client sign-off & verification, MCP OAuth 2.1,
-- view tracking, analytics, internal notes, password links, mentions,
-- due dates/reminders/digests, and versioned round snapshots.
-- Additive and safe on existing production data.

-- ---------------------------------------------------------------------------
-- Client sign-off receipts, verification, and round snapshots
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS round_receipts (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  review_link_id TEXT,
  round_id TEXT,
  decision TEXT NOT NULL,
  reviewer_name TEXT,
  reviewer_email TEXT,
  comment TEXT,
  target_url TEXT,
  open_note_count INTEGER NOT NULL DEFAULT 0,
  total_note_count INTEGER NOT NULL DEFAULT 0,
  resolved_note_count INTEGER NOT NULL DEFAULT 0,
  verified_fixed_count INTEGER NOT NULL DEFAULT 0,
  device TEXT,
  user_agent TEXT,
  round_version INTEGER,
  snapshot_id TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS round_receipts_project_idx ON round_receipts(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS round_receipts_link_idx ON round_receipts(review_link_id, created_at DESC);

CREATE TABLE IF NOT EXISTS round_snapshots (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  review_link_id TEXT,
  round_id TEXT,
  version INTEGER NOT NULL,
  decision TEXT NOT NULL,
  reviewer_name TEXT,
  snapshot_json TEXT NOT NULL,
  note_count INTEGER NOT NULL DEFAULT 0,
  diff_json TEXT,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS round_snapshots_project_idx ON round_snapshots(project_id, version DESC);
CREATE INDEX IF NOT EXISTS round_snapshots_receipt_idx ON round_snapshots(id);

ALTER TABLE notes ADD COLUMN client_verification TEXT;
ALTER TABLE notes ADD COLUMN client_verified_at INTEGER;
ALTER TABLE notes ADD COLUMN due_at INTEGER;
ALTER TABLE notes ADD COLUMN due_reminded_at INTEGER;

CREATE INDEX IF NOT EXISTS notes_project_verification_idx ON notes(project_id, client_verification);
CREATE INDEX IF NOT EXISTS notes_open_due_idx ON notes(status, due_at) WHERE due_at IS NOT NULL;

ALTER TABLE workspaces ADD COLUMN last_digest_at INTEGER;
CREATE INDEX IF NOT EXISTS workspaces_digest_idx ON workspaces(last_digest_at, created_at);

-- ---------------------------------------------------------------------------
-- MCP OAuth 2.1: dynamic client registration, PKCE codes, scoped agent tokens
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS oauth_clients (
  client_id TEXT PRIMARY KEY,
  client_name TEXT NOT NULL,
  redirect_uris_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS oauth_codes (
  code_hash TEXT PRIMARY KEY,
  client_id TEXT NOT NULL REFERENCES oauth_clients(client_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  redirect_uri TEXT NOT NULL,
  code_challenge TEXT NOT NULL,
  code_challenge_method TEXT NOT NULL DEFAULT 'S256',
  scope TEXT NOT NULL,
  resource TEXT,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS oauth_codes_expires_idx ON oauth_codes(expires_at);

ALTER TABLE api_tokens ADD COLUMN oauth_client_id TEXT;
ALTER TABLE api_tokens ADD COLUMN scopes TEXT;

CREATE INDEX IF NOT EXISTS api_tokens_oauth_client_idx
  ON api_tokens(workspace_id, created_by_user_id, oauth_client_id);

-- ---------------------------------------------------------------------------
-- Review links: views, password protection
-- ---------------------------------------------------------------------------

ALTER TABLE review_links ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE review_links ADD COLUMN first_viewed_at INTEGER;
ALTER TABLE review_links ADD COLUMN last_viewed_at INTEGER;
ALTER TABLE review_links ADD COLUMN password_hash TEXT;

-- ---------------------------------------------------------------------------
-- Notes: internal note visibility, mentions
-- ---------------------------------------------------------------------------

ALTER TABLE note_messages ADD COLUMN visibility TEXT NOT NULL DEFAULT 'client';

CREATE TABLE IF NOT EXISTS note_mentions (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  note_id TEXT NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
  message_id TEXT NOT NULL REFERENCES note_messages(id) ON DELETE CASCADE,
  mentioned_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  UNIQUE(message_id, mentioned_user_id)
);

CREATE INDEX IF NOT EXISTS note_mentions_user_idx ON note_mentions(mentioned_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS note_mentions_note_idx ON note_mentions(note_id);

-- ---------------------------------------------------------------------------
-- Lightweight product analytics events (workspace-scoped, no PII)
-- ---------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS analytics_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  event_name TEXT NOT NULL,
  properties_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS analytics_events_workspace_idx ON analytics_events(workspace_id, created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_name_idx ON analytics_events(event_name, created_at DESC);

-- ---------------------------------------------------------------------------
-- Unified audit log: fast filtering by action and target in Settings
-- ---------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS audit_events_workspace_action_idx ON audit_events(workspace_id, action, created_at DESC);
CREATE INDEX IF NOT EXISTS audit_events_workspace_target_idx ON audit_events(workspace_id, target_type, created_at DESC);
