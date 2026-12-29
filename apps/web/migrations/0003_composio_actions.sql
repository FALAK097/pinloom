-- Per-app settings for Composio round actions.
-- Additive: existing rows keep an empty object and stay inert until configured.
ALTER TABLE composio_connections ADD COLUMN config_json TEXT NOT NULL DEFAULT '{}';
