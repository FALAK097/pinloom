import DodoPayments from 'dodopayments'

import { dbFirst, dbRun, type WorkspaceRow } from './db.server'
import type { PlanTier } from './entitlements.server'
import { env, getAppUrl } from './env.server'
import { HttpError, errorResponse, jsonResponse, readRawBody } from './http.server'

export { getAppUrl }

type PaidTier = Exclude<PlanTier, 'FREE'>
type PaidPlan = 'studio' | 'agency'
type BillingInterval = 'monthly' | 'annual'
type ProductEnvKey =
  | 'DODO_STUDIO_MONTHLY_PRODUCT_ID'
  | 'DODO_STUDIO_ANNUAL_PRODUCT_ID'
  | 'DODO_AGENCY_MONTHLY_PRODUCT_ID'
  | 'DODO_AGENCY_ANNUAL_PRODUCT_ID'

const DAY_MS = 86_400_000
const MAX_WEBHOOK_BYTES = 1024 * 1024

export class BillingNotConfiguredError extends Error {
  constructor(message = 'Checkout is not configured for this deployment.') {
    super(message)
    this.name = 'BillingNotConfiguredError'
  }
}

function productIdFor(plan: PaidPlan, interval: BillingInterval): string {
  const key = `DODO_${plan.toUpperCase()}_${interval.toUpperCase()}_PRODUCT_ID` as ProductEnvKey
  const productId = env[key]
  if (typeof productId !== 'string' || !productId.trim()) {
    throw new BillingNotConfiguredError(`Dodo product ID is missing for ${plan} ${interval}.`)
  }
  return productId.trim()
}

export function billingIsConfigured(): boolean {
  return Boolean(
    env.DODO_PAYMENTS_API_KEY?.trim() &&
      env.DODO_STUDIO_MONTHLY_PRODUCT_ID?.trim() &&
      env.DODO_STUDIO_ANNUAL_PRODUCT_ID?.trim() &&
      env.DODO_AGENCY_MONTHLY_PRODUCT_ID?.trim() &&
      env.DODO_AGENCY_ANNUAL_PRODUCT_ID?.trim(),
  )
}

function billingEnvironment(): 'live_mode' | 'test_mode' {
  return env.DODO_PAYMENTS_ENVIRONMENT === 'live_mode' ? 'live_mode' : 'test_mode'
}

export function createDodoClient(): DodoPayments {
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

export function planTierForProductId(productId: string | null | undefined): PaidTier | null {
  if (!productId) return null
  const id = productId.trim()
  if (!id) return null
  const studioIds = [env.DODO_STUDIO_MONTHLY_PRODUCT_ID, env.DODO_STUDIO_ANNUAL_PRODUCT_ID]
  const agencyIds = [env.DODO_AGENCY_MONTHLY_PRODUCT_ID, env.DODO_AGENCY_ANNUAL_PRODUCT_ID]
  if (studioIds.some((value) => value && value.trim() === id)) return 'STUDIO'
  if (agencyIds.some((value) => value && value.trim() === id)) return 'AGENCY'
  return null
}

export async function createWorkspaceCheckout(input: {
  plan: PaidPlan
  interval: BillingInterval
  workspaceId: string
  userId: string
  email: string
  name: string
}): Promise<{ checkoutUrl: string; sessionId: string }> {
  const productId = productIdFor(input.plan, input.interval)
  const client = createDodoClient()
  const appUrl = getAppUrl()
  const session = await client.checkoutSessions.create({
    product_cart: [{ product_id: productId, quantity: 1 }],
    return_url: `${appUrl}/app/billing?checkout=success`,
    cancel_url: `${appUrl}/app/billing?checkout=cancelled`,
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
  return { checkoutUrl: session.checkout_url, sessionId: session.session_id }
}

export async function createCustomerPortalSession(customerId: string): Promise<{ portalUrl: string }> {
  const client = createDodoClient()
  const appUrl = getAppUrl()
  const session = await client.customers.customerPortal.create(customerId, {
    return_url: `${appUrl}/app/billing`,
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
    case 'pending':
      return 'PENDING'
    default:
      return STATUS_BY_EVENT_TYPE[eventType] ?? null
  }
}

function tierFromMetadata(metadata: JsonRecord | null): PaidTier | null {
  const raw = (asString(metadata?.plan, 20) ?? '').toLowerCase()
  if (raw === 'studio') return 'STUDIO'
  if (raw === 'agency') return 'AGENCY'
  return null
}

async function applySubscriptionEvent(eventType: string, data: JsonRecord): Promise<boolean> {
  const metadata = asRecord(data.metadata)
  const subscriptionId = asString(data.subscription_id, 120) ?? asString(data.id, 120)
  const productId = asString(data.product_id, 120)
  const customerRecord = asRecord(data.customer)
  const customerId = asString(data.customer_id, 120) ?? asString(customerRecord?.customer_id, 120)

  const metadataWorkspaceId = asString(metadata?.workspaceId, 100) ?? asString(metadata?.workspace_id, 100)

  let workspace: WorkspaceRow | null = null
  if (metadataWorkspaceId) {
    workspace = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', metadataWorkspaceId)
  }
  if (!workspace && subscriptionId) {
    workspace = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE dodo_subscription_id = ?', subscriptionId)
  }
  if (!workspace && customerId) {
    workspace = await dbFirst<WorkspaceRow>(
      'SELECT * FROM workspaces WHERE dodo_customer_id = ? ORDER BY created_at DESC LIMIT 1',
      customerId,
    )
  }
  if (!workspace) {
    console.warn('dodo_webhook_workspace_not_found', { type: eventType })
    return false
  }

  const existingTier: PaidTier | null = workspace.plan === 'STUDIO' || workspace.plan === 'AGENCY' ? workspace.plan : null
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
    (mappedStatus === 'CANCELLED' && periodEnd !== null && periodEnd > now)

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
  const nextPlan: PlanTier = keepsTier ? tier : 'FREE'

  if (subscriptionId) {
    const other = await dbFirst<{ id: string }>(
      'SELECT id FROM workspaces WHERE dodo_subscription_id = ? AND id != ?',
      subscriptionId,
      workspace.id,
    )
    if (other) {
      await dbRun(
        "UPDATE workspaces SET dodo_subscription_id = NULL, plan = 'FREE', subscription_status = 'EXPIRED', cancel_at_period_end = 0 WHERE id = ?",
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
    now,
    workspace.id,
  )

  console.info('dodo_webhook_subscription_applied', {
    type: eventType,
    workspaceId: workspace.id,
    plan: nextPlan,
    status: mappedStatus,
  })
  return true
}

async function processDodoEvent(eventType: string, data: unknown): Promise<boolean> {
  const record = asRecord(data)

  if (eventType.startsWith('subscription.')) {
    if (!record) return false
    return applySubscriptionEvent(eventType, record)
  }

  if (eventType === 'payment.succeeded') {
    // Subscription state is owned by subscription.* events. Nothing else to reconcile here.
    return Boolean(record && asString(record.subscription_id, 120))
  }

  return false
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
      handled = await processDodoEvent(eventType, data)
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
