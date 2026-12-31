-- One active sample project per workspace (guards concurrent claim requests).
CREATE UNIQUE INDEX IF NOT EXISTS projects_sample_workspace_idx
  ON projects(workspace_id)
  WHERE is_sample = 1 AND archived_at IS NULL;
