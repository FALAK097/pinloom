import type { SessionContext } from './auth.server'
import { recordAuditEvent } from './audit.server'
import type { WorkspaceRow } from './db.server'
import { onboardingAbandonedEmail, paymentAbandonedEmail } from './email-templates.server'
import { sendPlatformEmail, unsubscribeUrlFor } from './email.server'
import { effectivePlan } from './entitlements.server'
import { env, getAppUrl, isSelfHosted, type AppEnv } from './env.server'

const HOUR_MS = 3_600_000
const ONBOARDING_ABANDON_MS = 1 * HOUR_MS
const PAYMENT_ABANDON_MS = 1 * HOUR_MS
const CHECKOUT_ABANDON_MS = 30 * 60_000
const MAX_SENDS_PER_RUN = 25

type OnboardingCandidateRow = {
  workspace_id: string
  workspace_name: string
  created_at: number
  user_id: string
  email: string
  name: string
}

type PaymentCandidateRow = {
  workspace_id: string
  workspace_name: string
  plan: string
  subscription_status: string | null
  current_period_end: number | null
  cancel_at_period_end: number | null
  past_due_ends_at: number | null
  onboarding_completed_at: number
  last_checkout_at: number | null
  user_id: string
  email: string
  name: string
}

type UserContactRow = {
  email: string
  name: string
  email_verified_at: number | null
  marketing_unsubscribed_at: number | null
}

export type DropoffRunSummary = {
  onboardingSent: number
  paymentSent: number
  skipped: number
  errors: number
}

function unsubscribeHeaders(unsubscribeUrl: string): Record<string, string> {
  return {
    'List-Unsubscribe': `<${unsubscribeUrl}>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  }
}

async function apiFirst<T>(api: Pick<AppEnv, 'DB'>, sql: string, ...params: Array<string | number | null>): Promise<T | null> {
  const row = await api.DB.prepare(sql)
    .bind(...params)
    .first<T>()
  return row ?? null
}

async function apiAll<T>(api: Pick<AppEnv, 'DB'>, sql: string, ...params: Array<string | number | null>): Promise<T[]> {
  const result = await api.DB.prepare(sql)
    .bind(...params)
    .all<T>()
  return result.results ?? []
}

async function loadOwnerContact(api: Pick<AppEnv, 'DB'>, userId: string): Promise<UserContactRow | null> {
  return apiFirst<UserContactRow>(
    api,
    'SELECT email, name, email_verified_at, marketing_unsubscribed_at FROM users WHERE id = ?',
    userId,
  )
}

export async function sendOnboardingReminderForSession(
  api: AppEnv,
  session: SessionContext,
  now: number = Date.now(),
): Promise<{ sent: boolean; skipped: boolean }> {
  if (isSelfHosted(api)) return { sent: false, skipped: true }
  if (effectivePlan(session.workspace, now, api) !== 'NONE') return { sent: false, skipped: true }

  const onboarding = await apiFirst<{ completed_at: number | null }>(
    api,
    'SELECT completed_at FROM workspace_onboarding WHERE workspace_id = ?',
    session.workspace.id,
  )
  if (onboarding?.completed_at) return { sent: false, skipped: true }

  const user = await loadOwnerContact(api, session.user.id)
  if (!user || !user.email_verified_at || user.marketing_unsubscribed_at) {
    return { sent: false, skipped: true }
  }

  const appUrl = getAppUrl(api)
  const unsubscribeUrl = await unsubscribeUrlFor(session.user.id, user.email, api)
  const content = onboardingAbandonedEmail({
    name: user.name,
    workspaceName: session.workspace.name,
    appUrl,
    unsubscribeUrl,
  })
  const result = await sendPlatformEmail(api, {
    to: user.email,
    subject: content.subject,
    html: content.html,
    text: content.text,
    template: 'onboarding_abandoned',
    userId: session.user.id,
    workspaceId: session.workspace.id,
    idempotencyKey: `dropoff_onboarding:${session.workspace.id}`,
    headers: unsubscribeHeaders(unsubscribeUrl),
  })

  if (result.ok && !result.skipped) {
    await recordAuditEvent({
      workspaceId: session.workspace.id,
      action: 'email.onboarding_reminder_sent',
      targetType: 'user',
      targetId: session.user.id,
      summary: `Sent onboarding reminder to ${user.email}`,
      metadata: { template: 'onboarding_abandoned' },
      createdAt: now,
    })
  }

  return { sent: result.ok && !result.skipped, skipped: Boolean(result.skipped) }
}

export async function sendPaymentReminderForSession(
  api: AppEnv,
  session: SessionContext,
  options?: { startedCheckout?: boolean },
  now: number = Date.now(),
): Promise<{ sent: boolean; skipped: boolean }> {
  if (isSelfHosted(api)) return { sent: false, skipped: true }

  const workspace =
    (await apiFirst<WorkspaceRow>(api, 'SELECT * FROM workspaces WHERE id = ?', session.workspace.id)) ?? session.workspace
  if (effectivePlan(workspace, now, api) !== 'NONE') return { sent: false, skipped: true }

  const onboarding = await apiFirst<{ completed_at: number | null }>(
    api,
    'SELECT completed_at FROM workspace_onboarding WHERE workspace_id = ?',
    workspace.id,
  )
  if (!onboarding?.completed_at) return { sent: false, skipped: true }

  const user = await loadOwnerContact(api, session.user.id)
  if (!user || !user.email_verified_at || user.marketing_unsubscribed_at) {
    return { sent: false, skipped: true }
  }

  const appUrl = getAppUrl(api)
  const unsubscribeUrl = await unsubscribeUrlFor(session.user.id, user.email, api)
  const content = paymentAbandonedEmail({
    name: user.name,
    workspaceName: workspace.name,
    appUrl,
    unsubscribeUrl,
    startedCheckout: options?.startedCheckout,
  })
  const result = await sendPlatformEmail(api, {
    to: user.email,
    subject: content.subject,
    html: content.html,
    text: content.text,
    template: 'payment_abandoned',
    userId: session.user.id,
    workspaceId: workspace.id,
    idempotencyKey: `dropoff_payment:${workspace.id}`,
    headers: unsubscribeHeaders(unsubscribeUrl),
  })

  if (result.ok && !result.skipped) {
    await recordAuditEvent({
      workspaceId: workspace.id,
      action: 'email.payment_reminder_sent',
      targetType: 'user',
      targetId: session.user.id,
      summary: `Sent activation reminder to ${user.email}`,
      metadata: { template: 'payment_abandoned', startedCheckout: Boolean(options?.startedCheckout) },
      createdAt: now,
    })
  }

  return { sent: result.ok && !result.skipped, skipped: Boolean(result.skipped) }
}

/**
 * Hourly safety net for users who close the tab without triggering the
 * immediate pagehide / checkout-cancelled reminder endpoints.
 */
export async function processDropoffEmails(
  api: AppEnv = env,
  now: number = Date.now(),
): Promise<DropoffRunSummary> {
  const summary: DropoffRunSummary = { onboardingSent: 0, paymentSent: 0, skipped: 0, errors: 0 }
  if (isSelfHosted(api)) return summary

  const appUrl = getAppUrl(api)

  // 1. Started signup/onboarding but never finished.
  let onboardingRows: OnboardingCandidateRow[] = []
  try {
    onboardingRows = await apiAll<OnboardingCandidateRow>(
      api,
      `SELECT w.id AS workspace_id, w.name AS workspace_name, w.created_at,
              m.user_id, u.email, u.name
       FROM workspaces w
       JOIN workspace_members m ON m.workspace_id = w.id AND UPPER(m.role) = 'OWNER'
       JOIN users u ON u.id = m.user_id
       LEFT JOIN workspace_onboarding wo ON wo.workspace_id = w.id
       LEFT JOIN email_logs el ON el.idempotency_key = ('dropoff_onboarding:' || w.id)
       WHERE wo.completed_at IS NULL
         AND u.email_verified_at IS NOT NULL
         AND u.marketing_unsubscribed_at IS NULL
         AND w.created_at <= ?
         AND el.id IS NULL
       ORDER BY w.created_at ASC
       LIMIT ?`,
      now - ONBOARDING_ABANDON_MS,
      MAX_SENDS_PER_RUN,
    )
  } catch (error) {
    console.warn('dropoff_onboarding_query_failed', {
      name: error instanceof Error ? error.name : 'unknown',
    })
    summary.errors += 1
  }

  for (const row of onboardingRows) {
    try {
      const unsubscribeUrl = await unsubscribeUrlFor(row.user_id, row.email, api)
      const content = onboardingAbandonedEmail({
        name: row.name,
        workspaceName: row.workspace_name,
        appUrl,
        unsubscribeUrl,
      })
      const result = await sendPlatformEmail(api, {
        to: row.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'onboarding_abandoned',
        userId: row.user_id,
        workspaceId: row.workspace_id,
        idempotencyKey: `dropoff_onboarding:${row.workspace_id}`,
        headers: unsubscribeHeaders(unsubscribeUrl),
      })
      if (result.skipped) summary.skipped += 1
      else if (result.ok) {
        summary.onboardingSent += 1
        await recordAuditEvent({
          workspaceId: row.workspace_id,
          action: 'email.onboarding_reminder_sent',
          targetType: 'user',
          targetId: row.user_id,
          summary: `Sent onboarding reminder to ${row.email}`,
          metadata: { template: 'onboarding_abandoned', source: 'cron' },
          createdAt: now,
        })
      } else {
        summary.errors += 1
      }
    } catch (error) {
      console.warn('dropoff_onboarding_send_failed', {
        workspaceId: row.workspace_id,
        name: error instanceof Error ? error.name : 'unknown',
      })
      summary.errors += 1
    }
  }

  // 2. Finished onboarding but workspace stayed inactive after checkout/billing.
  let paymentRows: PaymentCandidateRow[] = []
  try {
    paymentRows = await apiAll<PaymentCandidateRow>(
      api,
      `SELECT w.id AS workspace_id, w.name AS workspace_name,
              w.plan, w.subscription_status, w.current_period_end,
              w.cancel_at_period_end, w.past_due_ends_at,
              wo.completed_at AS onboarding_completed_at,
              ci.last_checkout_at,
              m.user_id, u.email, u.name
       FROM workspaces w
       JOIN workspace_onboarding wo ON wo.workspace_id = w.id
       JOIN workspace_members m ON m.workspace_id = w.id AND UPPER(m.role) = 'OWNER'
       JOIN users u ON u.id = m.user_id
       LEFT JOIN (
         SELECT workspace_id, MAX(created_at) AS last_checkout_at
         FROM checkout_intents
         GROUP BY workspace_id
       ) ci ON ci.workspace_id = w.id
       LEFT JOIN email_logs el ON el.idempotency_key = ('dropoff_payment:' || w.id)
       WHERE wo.completed_at IS NOT NULL
         AND wo.completed_at <= ?
         AND u.email_verified_at IS NOT NULL
         AND u.marketing_unsubscribed_at IS NULL
         AND el.id IS NULL
       ORDER BY wo.completed_at ASC
       LIMIT ?`,
      now - PAYMENT_ABANDON_MS,
      MAX_SENDS_PER_RUN,
    )
  } catch (error) {
    console.warn('dropoff_payment_query_failed', {
      name: error instanceof Error ? error.name : 'unknown',
    })
    summary.errors += 1
  }

  for (const row of paymentRows) {
    try {
      const effective = effectivePlan(
        {
          plan: row.plan,
          subscription_status: row.subscription_status,
          current_period_end: row.current_period_end,
          cancel_at_period_end: Number(row.cancel_at_period_end ?? 0),
          past_due_ends_at: row.past_due_ends_at,
        },
        now,
        api,
      )
      if (effective !== 'NONE') {
        summary.skipped += 1
        continue
      }
      if (row.last_checkout_at !== null && now - row.last_checkout_at < CHECKOUT_ABANDON_MS) {
        summary.skipped += 1
        continue
      }

      const unsubscribeUrl = await unsubscribeUrlFor(row.user_id, row.email, api)
      const content = paymentAbandonedEmail({
        name: row.name,
        workspaceName: row.workspace_name,
        appUrl,
        unsubscribeUrl,
        startedCheckout: row.last_checkout_at !== null,
      })
      const result = await sendPlatformEmail(api, {
        to: row.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'payment_abandoned',
        userId: row.user_id,
        workspaceId: row.workspace_id,
        idempotencyKey: `dropoff_payment:${row.workspace_id}`,
        headers: unsubscribeHeaders(unsubscribeUrl),
      })
      if (result.skipped) summary.skipped += 1
      else if (result.ok) {
        summary.paymentSent += 1
        await recordAuditEvent({
          workspaceId: row.workspace_id,
          action: 'email.payment_reminder_sent',
          targetType: 'user',
          targetId: row.user_id,
          summary: `Sent activation reminder to ${row.email}`,
          metadata: { template: 'payment_abandoned', source: 'cron', startedCheckout: row.last_checkout_at !== null },
          createdAt: now,
        })
      } else {
        summary.errors += 1
      }
    } catch (error) {
      console.warn('dropoff_payment_send_failed', {
        workspaceId: row.workspace_id,
        name: error instanceof Error ? error.name : 'unknown',
      })
      summary.errors += 1
    }
  }

  console.info('dropoff_email_run_complete', summary)
  return summary
}
