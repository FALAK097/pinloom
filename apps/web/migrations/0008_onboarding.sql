-- Post-signup onboarding state (additive, safe on existing data).
CREATE TABLE IF NOT EXISTS workspace_onboarding (
  workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT,
  role TEXT,
  focus TEXT,
  team_size TEXT,
  channels_json TEXT NOT NULL DEFAULT '[]',
  completed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Existing workspaces already went through signup before onboarding existed.
INSERT OR IGNORE INTO workspace_onboarding
  (workspace_id, user_id, role, focus, team_size, channels_json, completed_at, created_at, updated_at)
SELECT id, NULL, NULL, NULL, NULL, '[]', created_at, created_at, created_at
FROM workspaces;
