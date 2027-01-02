import DodoPayments from 'dodopayments'

import { recordAuditEvent } from './audit.server'
import { dbFirst, dbRun, type WorkspaceRow } from './db.server'
import {
  paymentFailedEmail,
  refundConfirmedEmail,
  subscriptionActiveEmail,
  subscriptionCancelledEmail,
  subscriptionExpiredEmail,
} from './email-templates.server'
import { sendPlatformEmail } from './email.server'
import { normalizePlanTier, type PlanTier } from './entitlements.server'
import { env, getAppUrl } from './env.server'
import { HttpError, errorResponse, jsonResponse, readRawBody } from './http.server'

type PaidTier = 'PRO'
type PaidPlan = 'pro'
type BillingInterval = 'lifetime' | 'monthly'

const DAY_MS = 86_400_000
const MAX_WEBHOOK_BYTES = 1024 * 1024

export class BillingNotConfiguredError extends Error {
  constructor(message = 'Checkout is not configured for this deployment.') {
    super(message)
    this.name = 'BillingNotConfiguredError'
  }
}

function productIdFor(interval: BillingInterval = 'lifetime'): string {
  const productId =
    interval === 'monthly' ? env.DODO_PRO_MONTHLY_PRODUCT_ID : env.DODO_PRO_LIFETIME_PRODUCT_ID
  if (typeof productId !== 'string' || !productId.trim()) {
    throw new BillingNotConfiguredError(
      interval === 'monthly'
        ? 'Dodo product ID is missing for pro monthly.'
        : 'Dodo product ID is missing for pro lifetime.',
    )
  }
  return productId.trim()
}

function billingEnvironment(): 'live_mode' | 'test_mode' {
  return env.DODO_PAYMENTS_ENVIRONMENT === 'live_mode' ? 'live_mode' : 'test_mode'
}

function createDodoClient(): DodoPayments {
  const apiKey = env.DODO_PAYMENTS_API_KEY?.trim()
  if (!apiKey) throw new BillingNotConfiguredError('Dodo API key is missing.')
  const environment = billingEnvironment()
  if (environment === 'test_mode' && !apiKey.startsWith('dodo_test_')) {
    throw new BillingNotConfiguredError('Dodo API key does not match the configured environment.')
  }
  if (environment === 'live_mode' && !apiKey.startsWith('dodo_live_')) {
    throw new BillingNotConfiguredError('Dodo API key does not match the configured environment.')
  }
  return new DodoPayments({ bearerToken: apiKey, environment })
}

function createWebhookClient(): DodoPayments {
  const apiKey = env.DODO_PAYMENTS_API_KEY?.trim() || 'dodo_webhook_verification_only'
  return new DodoPayments({ bearerToken: apiKey, environment: billingEnvironment() })
}

function planTierForProductId(productId: string | null | undefined): PaidTier | null {
  if (!productId) return null
  const id = productId.trim()
  if (!id) return null
  const lifetimeId = env.DODO_PRO_LIFETIME_PRODUCT_ID?.trim()
  if (lifetimeId && lifetimeId === id) return 'PRO'
  const monthlyId = env.DODO_PRO_MONTHLY_PRODUCT_ID?.trim()
  if (monthlyId && monthlyId === id) return 'PRO'
  return null
}

function intervalForProductId(
  productId: string | null | undefined,
  metadata?: JsonRecord | null,
): 'lifetime' | 'monthly' | null {
  const metaInterval = asString(metadata?.interval, 20)?.toLowerCase()
  if (metaInterval === 'lifetime' || metaInterval === 'one_time' || metaInterval === 'onetime') return 'lifetime'
  if (metaInterval === 'monthly' || metaInterval === 'month') return 'monthly'
  if (!productId) return null
  const id = productId.trim()
  if (env.DODO_PRO_LIFETIME_PRODUCT_ID && env.DODO_PRO_LIFETIME_PRODUCT_ID.trim() === id) return 'lifetime'
  if (env.DODO_PRO_MONTHLY_PRODUCT_ID && env.DODO_PRO_MONTHLY_PRODUCT_ID.trim() === id) return 'monthly'
  return null
}

function extractProductId(record: JsonRecord): string | null {
  const direct = asString(record.product_id, 120)
  if (direct) return direct
  const cart = record.product_cart
  if (Array.isArray(cart) && cart.length > 0) {
    const first = asRecord(cart[0])
    const cartProductId = asString(first?.product_id, 120)
    if (cartProductId) return cartProductId
  }
  return null
}

function isLifetimePayment(productId: string | null, metadata: JsonRecord | null): boolean {
  const monthlyId = env.DODO_PRO_MONTHLY_PRODUCT_ID?.trim()
  if (productId && monthlyId && productId.trim() === monthlyId) return false
  const metaInterval = asString(metadata?.interval, 20)?.toLowerCase()
  if (metaInterval === 'monthly' || metaInterval === 'month') return false
  const lifetimeId = env.DODO_PRO_LIFETIME_PRODUCT_ID?.trim()
  if (productId && lifetimeId && productId.trim() === lifetimeId) return true
  if (metaInterval === 'lifetime' || metaInterval === 'one_time' || metaInterval === 'onetime') return true
  return false
}

export async function createWorkspaceCheckout(input: {
  plan: PaidPlan
  interval: BillingInterval
  workspaceId: string
  userId: string
  email: string
  name: string
  returnTo?: 'settings' | 'onboarding'
}): Promise<{ checkoutUrl: string; sessionId: string }> {
  const productId = productIdFor(input.interval)
  const client = createDodoClient()
  const appUrl = getAppUrl()
  const onboardingReturn = input.returnTo === 'onboarding'
  const returnUrl = onboardingReturn
    ? `${appUrl}/onboarding?checkout=success`
    : `${appUrl}/app/settings?tab=billing&checkout=success`
  const cancelUrl = onboardingReturn
    ? `${appUrl}/onboarding?checkout=cancelled`
    : `${appUrl}/app/settings?tab=billing&checkout=cancelled`
  const session = await client.checkoutSessions.create({
    product_cart: [{ product_id: productId, quantity: 1 }],
    return_url: returnUrl,
    cancel_url: cancelUrl,
    customer: { email: input.email, name: input.name },
    metadata: {
      product: 'pinloom',
      plan: input.plan,
      interval: input.interval,
      workspaceId: input.workspaceId,
      userId: input.userId,
    },
    feature_flags: {
      allow_tax_id: true,
      allow_currency_selection: true,
      allow_discount_code: true,
    },
  })
  if (!session.checkout_url) throw new Error('Dodo did not return a checkout URL.')

  // Save latest checkout session id in KV for immediate post-checkout sync.
  if (env.CACHE && session.session_id) {
    try {
      await env.CACHE.put(`chk_sess:${input.workspaceId}`, session.session_id, { expirationTtl: 86_400 })
    } catch {
      // Non-fatal; webhook remains the source of truth.
    }
  }

  return { checkoutUrl: session.checkout_url, sessionId: session.session_id }
}

export async function createCustomerPortalSession(customerId: string): Promise<{ portalUrl: string }> {
  const client = createDodoClient()
  const appUrl = getAppUrl()
  const session = await client.customers.customerPortal.create(customerId, {
    return_url: `${appUrl}/app/settings?tab=billing`,
  })
  if (!session.link) throw new Error('Dodo did not return a portal link.')
  return { portalUrl: session.link }
}

type JsonRecord = Record<string, unknown>

function asRecord(value: unknown): JsonRecord | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as JsonRecord) : null
}

function asString(value: unknown, maxLength = 200): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, maxLength)
}

function toEpochMs(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value < 1e12 ? Math.round(value * 1000) : Math.round(value)
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
      const numeric = Number(trimmed)
      if (Number.isFinite(numeric)) return numeric < 1e12 ? Math.round(numeric * 1000) : Math.round(numeric)
    }
    const parsed = Date.parse(trimmed)
    if (Number.isFinite(parsed)) return parsed
  }
  return null
}

const currencyFormatters = new Map<string, Intl.NumberFormat>()

function formatRefundAmount(data: JsonRecord): string | null {
  const rawAmount = typeof data.amount === 'number' && Number.isFinite(data.amount) ? data.amount : null
  const currency = (asString(data.currency, 8) ?? 'USD').toUpperCase()
  if (rawAmount === null || rawAmount <= 0) return null
  try {
    let formatter = currencyFormatters.get(currency)
    if (!formatter) {
      formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency })
      currencyFormatters.set(currency, formatter)
    }
    return formatter.format(rawAmount / 100)
  } catch {
    return `${(rawAmount / 100).toFixed(2)} ${currency}`
  }
}

const STATUS_BY_EVENT_TYPE: Record<string, string> = {
  'subscription.active': 'ACTIVE',
  'subscription.renewed': 'ACTIVE',
  'subscription.unpaused': 'ACTIVE',
  'subscription.past_due': 'PAST_DUE',
  'subscription.on_hold': 'ON_HOLD',
  'subscription.paused': 'PAUSED',
  'subscription.cancelled': 'CANCELLED',
  'subscription.canceled': 'CANCELLED',
  'subscription.expired': 'EXPIRED',
  'subscription.failed': 'FAILED',
  'subscription.revoked': 'EXPIRED',
}

function mapSubscriptionStatus(rawStatus: unknown, eventType: string): string | null {
  const raw = typeof rawStatus === 'string' ? rawStatus.trim().toLowerCase() : ''
  switch (raw) {
    case 'active':
      return 'ACTIVE'
    case 'past_due':
      return 'PAST_DUE'
    case 'on_hold':
      return 'ON_HOLD'
    case 'paused':
      return 'PAUSED'
    case 'cancelled':
    case 'canceled':
      return 'CANCELLED'
    case 'expired':
      return 'EXPIRED'
    case 'failed':
      return 'FAILED'
    case 'revoked':
      return 'EXPIRED'
    case 'pending':
      return 'PENDING'
    default:
      return STATUS_BY_EVENT_TYPE[eventType] ?? null
  }
}

function tierFromMetadata(metadata: JsonRecord | null): PaidTier | null {
  const raw = (asString(metadata?.plan, 20) ?? '').toLowerCase()
  // Older checkouts used studio and agency. Every paid plan is now Pro.
  if (raw === 'pro' || raw === 'studio' || raw === 'agency') return 'PRO'
  return null
}

async function loadWorkspaceOwner(workspaceId: string): Promise<{ id: string; name: string; email: string } | null> {
  return dbFirst<{ id: string; name: string; email: string }>(
    `SELECT u.id, u.name, u.email
     FROM workspace_members m
     JOIN users u ON u.id = m.user_id
     WHERE m.workspace_id = ?
     ORDER BY CASE UPPER(m.role) WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END, m.created_at ASC
     LIMIT 1`,
    workspaceId,
  )
}

async function findWorkspaceForEvent(data: JsonRecord): Promise<WorkspaceRow | null> {
  const metadata = asRecord(data.metadata)
  const subscriptionId = asString(data.subscription_id, 120) ?? asString(data.id, 120)
  const customerRecord = asRecord(data.customer)
  const customerId = asString(data.customer_id, 120) ?? asString(customerRecord?.customer_id, 120)
  const metadataWorkspaceId = asString(metadata?.workspaceId, 100) ?? asString(metadata?.workspace_id, 100)

  if (metadataWorkspaceId) {
    const byId = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', metadataWorkspaceId)
    if (byId) return byId
  }
  if (subscriptionId) {
    const bySub = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE dodo_subscription_id = ?', subscriptionId)
    if (bySub) return bySub
  }
  if (customerId) {
    const byCust = await dbFirst<WorkspaceRow>(
      'SELECT * FROM workspaces WHERE dodo_customer_id = ? ORDER BY created_at DESC LIMIT 1',
      customerId,
    )
    if (byCust) return byCust
  }
  return null
}

async function applySubscriptionEvent(
  eventType: string,
  data: JsonRecord,
  options?: { webhookId?: string; skipEmail?: boolean },
): Promise<boolean> {
  const metadata = asRecord(data.metadata)
  const subscriptionId = asString(data.subscription_id, 120) ?? asString(data.id, 120)
  const productId = asString(data.product_id, 120)
  const customerRecord = asRecord(data.customer)
  const customerId = asString(data.customer_id, 120) ?? asString(customerRecord?.customer_id, 120)

  const workspace = await findWorkspaceForEvent(data)
  if (!workspace) {
    console.warn('dodo_webhook_workspace_not_found', { type: eventType })
    return false
  }

  // A lifetime purchase is terminal for subscription event handling: delayed or
  // out-of-order monthly subscription webhooks must never overwrite it.
  if ((workspace.subscription_status ?? '').toUpperCase() === 'LIFETIME') {
    console.info('dodo_webhook_lifetime_subscription_ignored', {
      type: eventType,
      workspaceId: workspace.id,
      subscriptionId,
    })
    return true
  }

  if (
    workspace.subscription_status === 'REFUNDED' &&
    subscriptionId &&
    workspace.dodo_subscription_id === subscriptionId
  ) {
    console.info('dodo_webhook_refunded_subscription_ignored', {
      type: eventType,
      workspaceId: workspace.id,
      subscriptionId,
    })
    return true
  }

  const normalizedExisting = normalizePlanTier(workspace.plan)
  if (normalizedExisting === 'ENTERPRISE') {
    // Enterprise plans are managed out-of-band; do not clobber them via standard Pro webhook logic.
    return true
  }

  const existingTier: PaidTier | null = normalizedExisting === 'PRO' ? 'PRO' : null
  const tier = planTierForProductId(productId) ?? tierFromMetadata(metadata) ?? existingTier
  if (!tier) {
    console.warn('dodo_webhook_plan_unmapped', { type: eventType })
    return false
  }

  const now = Date.now()
  const mappedStatus = mapSubscriptionStatus(data.status, eventType) ?? 'PENDING'
  const periodEnd = toEpochMs(data.current_period_end) ?? toEpochMs(data.next_billing_date)
  const cancelAtPeriodEnd = Boolean(data.cancel_at_period_end ?? data.cancel_at_next_billing_date ?? false)
  const parsedPastDueEnds = toEpochMs(data.past_due_ends_at)

  const keepsTier =
    mappedStatus === 'ACTIVE' ||
    mappedStatus === 'PAST_DUE' ||
    mappedStatus === 'ON_HOLD' ||
    (mappedStatus === 'CANCELLED' && cancelAtPeriodEnd && periodEnd !== null && periodEnd > now)

  let effectivePeriodEnd = periodEnd
  if (effectivePeriodEnd === null) {
    if (keepsTier) {
      effectivePeriodEnd =
        typeof workspace.current_period_end === 'number' && workspace.current_period_end > now
          ? workspace.current_period_end
          : now + 30 * DAY_MS
    } else {
      effectivePeriodEnd = workspace.current_period_end ?? null
    }
  }

  const pastDueEndsAt = mappedStatus === 'PAST_DUE' || mappedStatus === 'ON_HOLD' ? parsedPastDueEnds : null
  const nextPlan: PlanTier = keepsTier ? tier : 'NONE'
  const isPaymentEvent = eventType === 'subscription.active' || eventType === 'subscription.renewed'

  if (subscriptionId) {
    const other = await dbFirst<{ id: string }>(
      'SELECT id FROM workspaces WHERE dodo_subscription_id = ? AND id != ?',
      subscriptionId,
      workspace.id,
    )
    if (other) {
      await dbRun(
        "UPDATE workspaces SET dodo_subscription_id = NULL, plan = 'NONE', subscription_status = 'EXPIRED', cancel_at_period_end = 0 WHERE id = ?",
        other.id,
      )
    }
  }

  await dbRun(
    `UPDATE workspaces SET
       plan = ?,
       dodo_customer_id = COALESCE(?, dodo_customer_id),
       dodo_subscription_id = COALESCE(?, dodo_subscription_id),
       dodo_product_id = COALESCE(?, dodo_product_id),
       subscription_status = ?,
       current_period_end = ?,
       cancel_at_period_end = ?,
       past_due_ends_at = ?,
       first_paid_at = CASE WHEN ? THEN COALESCE(first_paid_at, ?) ELSE first_paid_at END,
       last_payment_at = CASE WHEN ? THEN ? ELSE last_payment_at END,
       last_event_at = ?
     WHERE id = ?`,
    nextPlan,
    customerId,
    subscriptionId,
    productId,
    mappedStatus,
    effectivePeriodEnd,
    cancelAtPeriodEnd ? 1 : 0,
    pastDueEndsAt,
    isPaymentEvent ? 1 : 0,
    now,
    isPaymentEvent ? 1 : 0,
    now,
    now,
    workspace.id,
  )

  console.info('dodo_webhook_subscription_applied', {
    type: eventType,
    workspaceId: workspace.id,
    plan: nextPlan,
    status: mappedStatus,
  })

  if (workspace.plan !== nextPlan || workspace.subscription_status !== mappedStatus) {
    await recordAuditEvent({
      workspaceId: workspace.id,
      action: 'billing.subscription_updated',
      targetType: 'subscription',
      targetId: subscriptionId ?? workspace.id,
      summary:
        nextPlan === 'NONE'
          ? `Billing status updated to ${mappedStatus}`
          : `Plan updated to ${nextPlan} (${mappedStatus})`,
      metadata: { eventType, plan: nextPlan, status: mappedStatus },
      createdAt: now,
    })
  }

  if (!options?.skipEmail) {
    await sendBillingEventEmail(eventType, workspace, {
      webhookId: options?.webhookId,
      interval: intervalForProductId(productId ?? workspace.dodo_product_id, metadata),
      periodEnd: effectivePeriodEnd,
      pastDueEndsAt,
    })
  }

  return true
}

async function applyLifetimePayment(
  record: JsonRecord,
  options?: { webhookId?: string; skipEmail?: boolean },
): Promise<boolean> {
  const workspace = await findWorkspaceForEvent(record)
  if (!workspace) {
    console.warn('dodo_webhook_workspace_not_found', { type: 'payment.succeeded', mode: 'lifetime' })
    return false
  }
  if (normalizePlanTier(workspace.plan) === 'ENTERPRISE') {
    return true
  }

  const productId = extractProductId(record)
  const metadata = asRecord(record.metadata)
  const customerRecord = asRecord(record.customer)
  const customerId = asString(record.customer_id, 120) ?? asString(customerRecord?.customer_id, 120)
  const paymentId = asString(record.payment_id, 120) ?? asString(record.id, 120)

  const tier = planTierForProductId(productId) ?? tierFromMetadata(metadata)
  if (tier !== 'PRO') {
    console.warn('dodo_webhook_plan_unmapped', { type: 'payment.succeeded', mode: 'lifetime' })
    return false
  }

  // Once a lifetime purchase has been fully refunded, a replayed webhook for
  // that same payment must not re-grant access. A genuinely new payment id is
  // treated as a re-purchase (and clears refunded_payment_id below). Rows
  // refunded before payment ids were recorded require support to re-purchase.
  if ((workspace.subscription_status ?? '').toUpperCase() === 'REFUNDED') {
    const refundedPaymentId = workspace.refunded_payment_id ?? null
    if (!paymentId || !refundedPaymentId || refundedPaymentId === paymentId) {
      console.info('dodo_webhook_refunded_payment_replay_ignored', {
        workspaceId: workspace.id,
        paymentId,
      })
      return true
    }
  }

  const now = Date.now()
  await dbRun(
    `UPDATE workspaces SET
       plan = 'PRO',
       dodo_customer_id = COALESCE(?, dodo_customer_id),
       dodo_product_id = COALESCE(?, dodo_product_id),
       subscription_status = 'LIFETIME',
       current_period_end = NULL,
       cancel_at_period_end = 0,
       past_due_ends_at = NULL,
       last_payment_id = ?,
       refunded_payment_id = NULL,
       first_paid_at = COALESCE(first_paid_at, ?),
       last_payment_at = ?,
       last_event_at = ?
     WHERE id = ?`,
    customerId,
    productId,
    paymentId,
    now,
    now,
    now,
    workspace.id,
  )

  console.info('dodo_webhook_lifetime_applied', {
    workspaceId: workspace.id,
    paymentId,
    plan: 'PRO',
    status: 'LIFETIME',
  })

  if (workspace.plan !== 'PRO' || workspace.subscription_status !== 'LIFETIME') {
    await recordAuditEvent({
      workspaceId: workspace.id,
      action: 'billing.subscription_updated',
      targetType: 'payment',
      targetId: paymentId ?? workspace.id,
      summary: 'Plan updated to PRO (LIFETIME)',
      metadata: { eventType: 'payment.succeeded', plan: 'PRO', status: 'LIFETIME' },
      createdAt: now,
    })
  }

  if (!options?.skipEmail) {
    await sendBillingEventEmail('payment.succeeded', workspace, {
      webhookId: options?.webhookId,
      interval: 'lifetime',
    })
  }

  return true
}

async function sendBillingEventEmail(
  eventType: string,
  workspace: WorkspaceRow,
  meta: {
    webhookId?: string
    interval?: 'lifetime' | 'monthly' | null
    periodEnd?: number | null
    pastDueEndsAt?: number | null
    amountFormatted?: string | null
  },
): Promise<void> {
  try {
    const owner = await loadWorkspaceOwner(workspace.id)
    if (!owner) return
    const appUrl = getAppUrl()
    const keySuffix = meta.webhookId || `${Date.now()}`

    if (eventType === 'payment.succeeded') {
      const content = subscriptionActiveEmail({
        name: owner.name,
        workspaceName: workspace.name,
        interval: meta.interval ?? 'lifetime',
        periodEnd: meta.periodEnd ?? null,
        isRenewal: false,
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: owner.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'subscription_active',
        userId: owner.id,
        workspaceId: workspace.id,
        idempotencyKey: `dodo:${eventType}:${keySuffix}`,
      })
      return
    }

    if (eventType === 'subscription.active' || eventType === 'subscription.renewed') {
      const content = subscriptionActiveEmail({
        name: owner.name,
        workspaceName: workspace.name,
        interval: meta.interval,
        periodEnd: meta.periodEnd,
        isRenewal: eventType === 'subscription.renewed',
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: owner.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: eventType === 'subscription.renewed' ? 'subscription_renewed' : 'subscription_active',
        userId: owner.id,
        workspaceId: workspace.id,
        idempotencyKey: `dodo:${eventType}:${keySuffix}`,
      })
      return
    }

    if (eventType === 'subscription.past_due' || eventType === 'subscription.on_hold' || eventType === 'payment.failed') {
      const content = paymentFailedEmail({
        name: owner.name,
        workspaceName: workspace.name,
        graceEndsAt: meta.pastDueEndsAt,
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: owner.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'payment_failed',
        userId: owner.id,
        workspaceId: workspace.id,
        idempotencyKey: `dodo:${eventType}:${keySuffix}`,
      })
      return
    }

    if (eventType === 'subscription.cancelled' || eventType === 'subscription.canceled') {
      const content = subscriptionCancelledEmail({
        name: owner.name,
        workspaceName: workspace.name,
        periodEnd: meta.periodEnd,
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: owner.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'subscription_cancelled',
        userId: owner.id,
        workspaceId: workspace.id,
        idempotencyKey: `dodo:${eventType}:${keySuffix}`,
      })
      return
    }

    if (eventType === 'subscription.expired' || eventType === 'subscription.failed') {
      const content = subscriptionExpiredEmail({
        name: owner.name,
        workspaceName: workspace.name,
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: owner.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'subscription_expired',
        userId: owner.id,
        workspaceId: workspace.id,
        idempotencyKey: `dodo:${eventType}:${keySuffix}`,
      })
      return
    }

    if (eventType === 'refund.succeeded') {
      const content = refundConfirmedEmail({
        name: owner.name,
        workspaceName: workspace.name,
        amountFormatted: meta.amountFormatted,
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: owner.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'refund_confirmed',
        userId: owner.id,
        workspaceId: workspace.id,
        idempotencyKey: `dodo:refund.succeeded:${keySuffix}`,
      })
    }
  } catch (error) {
    console.warn('billing_email_send_failed', {
      eventType,
      name: error instanceof Error ? error.name : 'unknown',
    })
  }
}

async function processDodoEvent(
  eventType: string,
  data: unknown,
  webhookId?: string,
): Promise<boolean> {
  const record = asRecord(data)
  if (!record) return false

  if (eventType.startsWith('subscription.')) {
    return applySubscriptionEvent(eventType, record, { webhookId })
  }

  if (eventType === 'payment.succeeded') {
    const productId = extractProductId(record)
    const metadata = asRecord(record.metadata)
    if (isLifetimePayment(productId, metadata)) {
      return applyLifetimePayment(record, { webhookId })
    }
    const workspace = await findWorkspaceForEvent(record)
    if (!workspace) return Boolean(asString(record.subscription_id, 120))
    const customerRecord = asRecord(record.customer)
    const customerId = asString(record.customer_id, 120) ?? asString(customerRecord?.customer_id, 120)
    const now = Date.now()
    await dbRun(
      `UPDATE workspaces SET
         dodo_customer_id = COALESCE(?, dodo_customer_id),
         first_paid_at = COALESCE(first_paid_at, ?),
         last_payment_at = ?,
         last_event_at = ?
       WHERE id = ?`,
      customerId,
      now,
      now,
      now,
      workspace.id,
    )
    return true
  }

  if (eventType === 'payment.failed') {
    const workspace = await findWorkspaceForEvent(record)
    if (!workspace) return false
    await sendBillingEventEmail(eventType, workspace, { webhookId })
    return true
  }

  if (eventType === 'refund.succeeded') {
    const workspace = await findWorkspaceForEvent(record)
    if (!workspace) return false
    const amountFormatted = formatRefundAmount(record)
    const isFullRefund = record.is_partial === false
    if (isFullRefund) {
      if (workspace.dodo_subscription_id && env.DODO_PAYMENTS_API_KEY?.trim()) {
        try {
          const client = createDodoClient()
          await client.subscriptions.update(workspace.dodo_subscription_id, {
            status: 'cancelled',
            cancel_reason: 'cancelled_by_merchant',
          })
        } catch (error) {
          console.warn('dodo_subscription_cancel_after_refund_failed', {
            workspaceId: workspace.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
      }
      const refundedPaymentId = asString(record.payment_id, 120)
      await dbRun(
        `UPDATE workspaces SET
           plan = 'NONE',
           subscription_status = 'REFUNDED',
           cancel_at_period_end = 0,
           refunded_payment_id = COALESCE(?, refunded_payment_id, last_payment_id),
           last_event_at = ?
         WHERE id = ?`,
        refundedPaymentId,
        Date.now(),
        workspace.id,
      )
    }
    await sendBillingEventEmail('refund.succeeded', workspace, { webhookId, amountFormatted })
    return true
  }

  return false
}

export async function syncWorkspaceSubscription(workspaceId: string): Promise<{ synced: boolean; plan: string; status: string | null }> {
  const workspace = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', workspaceId)
  if (!workspace) throw new HttpError(404, 'not_found', 'Workspace not found.')

  if (workspace.plan === 'PRO' && workspace.subscription_status === 'LIFETIME') {
    return { synced: true, plan: 'PRO', status: 'LIFETIME' }
  }

  if (!env.DODO_PAYMENTS_API_KEY?.trim()) {
    return { synced: false, plan: workspace.plan, status: workspace.subscription_status }
  }

  const client = createDodoClient()
  let subscriptionId = workspace.dodo_subscription_id?.trim() || null

  if (!subscriptionId && env.CACHE) {
    try {
      const sessionId = await env.CACHE.get(`chk_sess:${workspaceId}`)
      if (sessionId) {
        const sessionStatus = await client.checkoutSessions.retrieve(sessionId)
        const record = sessionStatus as unknown as JsonRecord
        const customerId = asString(record.customer_id, 120)
        if (customerId) {
          await dbRun('UPDATE workspaces SET dodo_customer_id = COALESCE(dodo_customer_id, ?) WHERE id = ?', customerId, workspaceId)
        }
        const paymentId = asString(record.payment_id, 120)
        if (paymentId) {
          const payment = await client.payments.retrieve(paymentId)
          const paymentRecord = payment as unknown as JsonRecord
          const paymentCustomerRecord = asRecord(paymentRecord.customer)
          const paymentCustomerId =
            asString(paymentRecord.customer_id, 120) ?? asString(paymentCustomerRecord?.customer_id, 120)
          if (paymentCustomerId) {
            await dbRun(
              'UPDATE workspaces SET dodo_customer_id = COALESCE(dodo_customer_id, ?) WHERE id = ?',
              paymentCustomerId,
              workspaceId,
            )
          }
          const paymentSubIds = Array.isArray(paymentRecord.subscription_ids) ? paymentRecord.subscription_ids : []
          const paymentSubId =
            asString(paymentRecord.subscription_id, 120) ??
            (paymentSubIds.length > 0 ? asString(paymentSubIds[0], 120) : null)
          if (paymentSubId) subscriptionId = paymentSubId
          const paymentStatus = (asString(paymentRecord.status, 40) ?? '').toLowerCase()
          if (
            paymentStatus === 'succeeded' &&
            isLifetimePayment(extractProductId(paymentRecord), asRecord(paymentRecord.metadata))
          ) {
            await applyLifetimePayment(paymentRecord, { skipEmail: true })
            const updated = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', workspaceId)
            return {
              synced: true,
              plan: updated?.plan ?? workspace.plan,
              status: updated?.subscription_status ?? workspace.subscription_status,
            }
          }
        }
        const foundSubId = asString(record.subscription_id, 120)
        if (!subscriptionId && foundSubId) subscriptionId = foundSubId
      }
    } catch {
      // Fall through silently if session lookup fails or expired.
    }
  }

  if (!subscriptionId) {
    return { synced: false, plan: workspace.plan, status: workspace.subscription_status }
  }

  try {
    const sub = await client.subscriptions.retrieve(subscriptionId)
    const record = sub as unknown as JsonRecord
    const statusStr = (asString(record.status, 40) ?? '').toLowerCase()
    const eventType = statusStr === 'active' ? 'subscription.active' : `subscription.${statusStr || 'updated'}`
    await applySubscriptionEvent(eventType, { ...record, subscription_id: subscriptionId }, { skipEmail: true })
    const updated = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', workspaceId)
    return {
      synced: true,
      plan: updated?.plan ?? workspace.plan,
      status: updated?.subscription_status ?? workspace.subscription_status,
    }
  } catch (error) {
    console.warn('dodo_sync_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return { synced: false, plan: workspace.plan, status: workspace.subscription_status }
  }
}

export async function handleDodoWebhook(request: Request): Promise<Response> {
  try {
    if (request.method !== 'POST') {
      return errorResponse(405, 'method_not_allowed', 'Use POST for Dodo webhooks.')
    }
    const raw = await readRawBody(request, MAX_WEBHOOK_BYTES)
    const webhookId = request.headers.get('webhook-id')?.trim()
    const signature = request.headers.get('webhook-signature')?.trim()
    const timestamp = request.headers.get('webhook-timestamp')?.trim()
    if (!webhookId || !signature || !timestamp) {
      return errorResponse(400, 'invalid_signature', 'Missing webhook signature headers.')
    }
    if (webhookId.length > 200) {
      return errorResponse(400, 'invalid_request', 'Webhook id is too long.')
    }

    const key = env.DODO_PAYMENTS_WEBHOOK_KEY?.trim()
    if (!key) {
      return errorResponse(503, 'not_configured', 'Dodo webhook signing key is not configured.')
    }

    let event: unknown
    try {
      const client = createWebhookClient()
      event = client.webhooks.unwrap(raw, {
        headers: {
          'webhook-id': webhookId,
          'webhook-signature': signature,
          'webhook-timestamp': timestamp,
        },
        key,
      })
    } catch {
      return errorResponse(400, 'invalid_signature', 'Webhook signature verification failed.')
    }

    const eventRecord = asRecord(event)
    const eventType = asString(eventRecord?.type, 100) ?? 'unknown'
    const data = eventRecord?.data
    const dataKeys = asRecord(data) ? Object.keys(asRecord(data) as JsonRecord).slice(0, 40) : []

    let receipt: D1Result
    try {
      receipt = await dbRun(
        'INSERT INTO dodo_webhook_receipts (webhook_id, event_type, received_at, processed_at) VALUES (?, ?, ?, NULL) ON CONFLICT(webhook_id) DO NOTHING',
        webhookId,
        eventType,
        Date.now(),
      )
    } catch (error) {
      console.error('dodo_webhook_receipt_failed', {
        type: eventType,
        name: error instanceof Error ? error.name : 'unknown',
      })
      return errorResponse(500, 'receipt_failed', 'Could not record the webhook event.')
    }

    if (Number(receipt.meta?.changes ?? 0) === 0) {
      return jsonResponse({ duplicate: true })
    }

    let handled = false
    try {
      handled = await processDodoEvent(eventType, data, webhookId)
    } catch (error) {
      console.error('dodo_webhook_processing_failed', {
        type: eventType,
        name: error instanceof Error ? error.name : 'unknown',
        message: error instanceof Error ? error.message.slice(0, 200) : 'unknown',
      })
      try {
        await dbRun('DELETE FROM dodo_webhook_receipts WHERE webhook_id = ?', webhookId)
      } catch {
        // Leave the receipt in place if cleanup fails; Dodo will treat a 500 as retryable.
      }
      return errorResponse(500, 'processing_failed', 'Webhook processing failed. Retry later.')
    }

    try {
      await dbRun('UPDATE dodo_webhook_receipts SET processed_at = ? WHERE webhook_id = ?', Date.now(), webhookId)
    } catch (error) {
      console.error('dodo_webhook_receipt_update_failed', {
        type: eventType,
        name: error instanceof Error ? error.name : 'unknown',
      })
    }

    console.info('dodo_webhook', { type: eventType, handled, keys: dataKeys })
    return jsonResponse(handled ? { received: true } : { ignored: true })
  } catch (error) {
    if (error instanceof HttpError) return errorResponse(error.status, error.code, error.message)
    console.error('dodo_webhook_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return errorResponse(500, 'internal_error', 'Webhook processing failed.')
  }
}
