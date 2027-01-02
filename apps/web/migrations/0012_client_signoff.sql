-- Client sign-off receipts and per-note fix verification.
-- Additive and safe on existing production data.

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
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS round_receipts_project_idx ON round_receipts(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS round_receipts_link_idx ON round_receipts(review_link_id, created_at DESC);

ALTER TABLE notes ADD COLUMN client_verification TEXT;
ALTER TABLE notes ADD COLUMN client_verified_at INTEGER;
