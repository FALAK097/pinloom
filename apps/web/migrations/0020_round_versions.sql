-- Round versioning: immutable per-signoff note snapshots and receipt linkage.
-- Additive and safe on existing production data; legacy receipts keep NULL version/snapshot fields.

ALTER TABLE round_receipts ADD COLUMN round_version INTEGER;
ALTER TABLE round_receipts ADD COLUMN snapshot_id TEXT;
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
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS round_snapshots_project_idx ON round_snapshots(project_id, version DESC);
CREATE INDEX IF NOT EXISTS round_snapshots_receipt_idx ON round_snapshots(id);
