-- Password-protected review links.
-- Additive and safe on existing production data.

ALTER TABLE review_links ADD COLUMN password_hash TEXT;
