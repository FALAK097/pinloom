-- Pay-at-send preview mode: mark the claimable sample project (additive).
ALTER TABLE projects ADD COLUMN is_sample INTEGER NOT NULL DEFAULT 0;
