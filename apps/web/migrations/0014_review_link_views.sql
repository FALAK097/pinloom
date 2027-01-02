-- Review link view tracking.
-- Additive and safe on existing production data.

ALTER TABLE review_links ADD COLUMN view_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE review_links ADD COLUMN first_viewed_at INTEGER;
ALTER TABLE review_links ADD COLUMN last_viewed_at INTEGER;
