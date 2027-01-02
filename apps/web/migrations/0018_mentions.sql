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
