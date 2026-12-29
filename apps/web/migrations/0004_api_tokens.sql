-- Store the short display prefix of each API token (for example "plm_abcd").
-- Only the prefix is stored in clear text. The full token is never stored, only its SHA-256 hash.
ALTER TABLE api_tokens ADD COLUMN prefix TEXT;

CREATE INDEX IF NOT EXISTS idx_api_tokens_workspace ON api_tokens(workspace_id);
