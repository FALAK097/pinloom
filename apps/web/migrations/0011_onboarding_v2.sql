-- Onboarding v2 + strict paywall (additive, safe on existing production data).

-- Onboarding wizard state. `step` is one of questions | workspace | agent | plan | done.
ALTER TABLE workspace_onboarding ADD COLUMN step TEXT NOT NULL DEFAULT 'questions';
ALTER TABLE workspace_onboarding ADD COLUMN referral_source TEXT;
ALTER TABLE workspace_onboarding ADD COLUMN referral_detail TEXT;
ALTER TABLE workspace_onboarding ADD COLUMN first_site_url TEXT;
ALTER TABLE workspace_onboarding ADD COLUMN plan_interval TEXT;

-- Existing workspaces already completed the old onboarding flow; they land on
-- the locked plan/checkout step instead of replaying the questions wizard.
UPDATE workspace_onboarding
SET step = 'plan'
WHERE completed_at IS NOT NULL AND step = 'questions';

-- Track which workspace member created an API token so token auth acts as the
-- creator (falling back to the workspace owner for legacy rows).
ALTER TABLE api_tokens ADD COLUMN created_by_user_id TEXT;

-- Payment/refund id tracking used to keep lifetime purchases from being
-- re-granted by replayed webhook events after a full refund.
ALTER TABLE workspaces ADD COLUMN last_payment_id TEXT;
ALTER TABLE workspaces ADD COLUMN refunded_payment_id TEXT;
