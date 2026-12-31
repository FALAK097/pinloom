import {
  onboardingDay1Email,
  onboardingDay3Email,
  onboardingDay7Email,
} from './email-templates.server'
import { sendPlatformEmail, unsubscribeUrlFor } from './email.server'
import { effectivePlan } from './entitlements.server'
import { env, getAppUrl, type AppEnv } from './env.server'

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS
const MAX_SENDS_PER_RUN = 25
const LOOKBACK_WINDOW_MS = 30 * DAY_MS

type OnboardingStep = {
  template: 'onboarding_1' | 'onboarding_2' | 'onboarding_3'
  delayMs: number
}

const ONBOARDING_STEPS: readonly OnboardingStep[] = [
  { template: 'onboarding_1', delayMs: 1 * DAY_MS },
  { template: 'onboarding_2', delayMs: 3 * DAY_MS },
  { template: 'onboarding_3', delayMs: 7 * DAY_MS },
] as const

type CandidateRow = {
  id: string
  email: string
  name: string
  email_verified_at: number
  workspace_id: string | null
  w_plan: string | null
  w_subscription_status: string | null
  w_current_period_end: number | null
  w_cancel_at_period_end: number | null
  w_past_due_ends_at: number | null
  project_count: number
}

export type OnboardingRunSummary = {
  sent: number
  skipped: number
  errors: number
  purgedOtps: number
}

export async function processOnboardingEmails(
  api: AppEnv = env,
  now: number = Date.now(),
): Promise<OnboardingRunSummary> {
  const summary: OnboardingRunSummary = { sent: 0, skipped: 0, errors: 0, purgedOtps: 0 }
  const appUrl = getAppUrl(api)

  // Clean up expired OTP rows older than 24 hours.
  try {
    const purgeResult = await api.DB.prepare('DELETE FROM email_otps WHERE expires_at < ?')
      .bind(now - DAY_MS)
      .run()
    summary.purgedOtps = Number(purgeResult.meta?.changes ?? 0)
  } catch (error) {
    console.warn('otp_purge_failed', { name: error instanceof Error ? error.name : 'unknown' })
  }

  let remaining = MAX_SENDS_PER_RUN
  const earliestEligible = now - LOOKBACK_WINDOW_MS

  for (const step of ONBOARDING_STEPS) {
    if (remaining <= 0) break
    const dueBefore = now - step.delayMs
    const keyPrefix = `${step.template}:`

    let candidates: CandidateRow[] = []
    try {
      const result = await api.DB.prepare(
        `SELECT
           u.id,
           u.email,
           u.name,
           u.email_verified_at,
           m.workspace_id,
           w.plan AS w_plan,
           w.subscription_status AS w_subscription_status,
           w.current_period_end AS w_current_period_end,
           w.cancel_at_period_end AS w_cancel_at_period_end,
           w.past_due_ends_at AS w_past_due_ends_at,
           COALESCE((SELECT COUNT(*) FROM projects p WHERE p.workspace_id = w.id AND p.archived_at IS NULL AND p.is_sample = 0), 0) AS project_count
         FROM users u
         LEFT JOIN workspace_members m ON m.user_id = u.id
         LEFT JOIN workspaces w ON w.id = m.workspace_id
         LEFT JOIN email_logs el ON el.idempotency_key = (? || u.id)
         WHERE u.email_verified_at IS NOT NULL
           AND u.marketing_unsubscribed_at IS NULL
           AND u.email_verified_at <= ?
           AND u.email_verified_at >= ?
           AND el.id IS NULL
         GROUP BY u.id
         ORDER BY u.email_verified_at ASC
         LIMIT ?`,
      )
        .bind(keyPrefix, dueBefore, earliestEligible, remaining)
        .all<CandidateRow>()
      candidates = result.results ?? []
    } catch (error) {
      console.error('onboarding_query_failed', {
        template: step.template,
        name: error instanceof Error ? error.name : 'unknown',
      })
      summary.errors += 1
      continue
    }

    for (const user of candidates) {
      if (remaining <= 0) break
      const unsubscribeUrl = await unsubscribeUrlFor(user.id, user.email, api)
      const plan = user.w_plan
        ? effectivePlan(
            {
              plan: user.w_plan,
              subscription_status: user.w_subscription_status,
              current_period_end: user.w_current_period_end,
              cancel_at_period_end: Number(user.w_cancel_at_period_end ?? 0),
              past_due_ends_at: user.w_past_due_ends_at,
            },
            now,
            api,
          )
        : 'NONE'
      const isPro = plan === 'PRO' || plan === 'ENTERPRISE'

      const content =
        step.template === 'onboarding_1'
          ? onboardingDay1Email({
              name: user.name,
              appUrl,
              unsubscribeUrl,
              hasProjects: Number(user.project_count) > 0,
            })
          : step.template === 'onboarding_2'
            ? onboardingDay3Email({ name: user.name, appUrl, unsubscribeUrl })
            : onboardingDay7Email({ name: user.name, appUrl, unsubscribeUrl, isPro })

      const res = await sendPlatformEmail(api, {
        to: user.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: step.template,
        userId: user.id,
        workspaceId: user.workspace_id,
        idempotencyKey: `${keyPrefix}${user.id}`,
        headers: {
          'List-Unsubscribe': `<${unsubscribeUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      })

      if (res.skipped) {
        summary.skipped += 1
      } else if (res.ok) {
        summary.sent += 1
        remaining -= 1
      } else {
        summary.errors += 1
      }
    }
  }

  console.info('onboarding_cron_complete', summary)
  return summary
}
