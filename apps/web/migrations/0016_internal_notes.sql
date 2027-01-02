-- Internal-only note messages (hidden from clients and public review endpoints).
-- Additive and safe on existing production data.

ALTER TABLE note_messages ADD COLUMN visibility TEXT NOT NULL DEFAULT 'client';
