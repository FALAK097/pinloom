ALTER TABLE notes ADD COLUMN due_at INTEGER;
ALTER TABLE notes ADD COLUMN due_reminded_at INTEGER;
ALTER TABLE workspaces ADD COLUMN last_digest_at INTEGER;
