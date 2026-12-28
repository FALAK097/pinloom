import { env } from 'cloudflare:workers'
import DodoPayments from 'dodopayments'

import type { BillingInterval, PlanId } from './pricing'

type BillingEnv = {
  APP_URL?: string
  DODO_PAYMENTS_ENVIRONMENT?: string
  DODO_PAYMENTS_API_KEY?: string
  DODO_STUDIO_MONTHLY_PRODUCT_ID?: string
  DODO_STUDIO_ANNUAL_PRODUCT_ID?: string
  DODO_AGENCY_MONTHLY_PRODUCT_ID?: string
  DODO_AGENCY_ANNUAL_PRODUCT_ID?: string
}

export class BillingNotConfiguredError extends Error {
  constructor(message = 'Checkout is not configured for this deployment.') {
    super(message)
    this.name = 'BillingNotConfiguredError'
  }
}

function billingEnv(): BillingEnv {
  return env as unknown as BillingEnv
}

function productIdFor(plan: Exclude<PlanId, 'free'>, interval: BillingInterval) {
  const source = billingEnv()
  const key = `DODO_${plan.toUpperCase()}_${interval.toUpperCase()}_PRODUCT_ID` as keyof BillingEnv
  const productId = source[key]
  if (typeof productId !== 'string' || !productId.trim()) {
    throw new BillingNotConfiguredError(`Dodo product ID is missing for ${plan} ${interval}.`)
  }
  return productId.trim()
}

export function billingIsConfigured() {
  const source = billingEnv()
  return Boolean(
    source.DODO_PAYMENTS_API_KEY &&
      source.DODO_STUDIO_MONTHLY_PRODUCT_ID &&
      source.DODO_STUDIO_ANNUAL_PRODUCT_ID &&
      source.DODO_AGENCY_MONTHLY_PRODUCT_ID &&
      source.DODO_AGENCY_ANNUAL_PRODUCT_ID,
  )
}

function createDodoClient() {
  const source = billingEnv()
  const apiKey = source.DODO_PAYMENTS_API_KEY?.trim()
  if (!apiKey) throw new BillingNotConfiguredError('Dodo API key is missing.')

  const environment = source.DODO_PAYMENTS_ENVIRONMENT === 'live_mode' ? 'live_mode' : 'test_mode'
  if (environment === 'test_mode' && !apiKey.startsWith('dodo_test_')) {
    throw new BillingNotConfiguredError('Dodo API key does not match the configured environment.')
  }
  if (environment === 'live_mode' && !apiKey.startsWith('dodo_live_')) {
    throw new BillingNotConfiguredError('Dodo API key does not match the configured environment.')
  }

  return new DodoPayments({ bearerToken: apiKey, environment })
}

/**
 * Creates a hosted Dodo checkout session for a paid Pinloom plan.
 *
 * The landing page does not have a workspace yet, so the session carries the
 * chosen plan and interval in metadata. Phase 2 reconciles the resulting
 * subscription into a workspace/entitlement row through the Dodo webhook.
 */
export async function createLandingCheckout(input: {
  plan: Exclude<PlanId, 'free'>
  interval: BillingInterval
  baseUrl: string
}) {
  const productId = productIdFor(input.plan, input.interval)
  const client = createDodoClient()

  const session = await client.checkoutSessions.create({
    product_cart: [{ product_id: productId, quantity: 1 }],
    return_url: `${input.baseUrl}/?checkout=success#pricing`,
    cancel_url: `${input.baseUrl}/?checkout=cancelled#pricing`,
    metadata: {
      product: 'pinloom',
      plan: input.plan,
      interval: input.interval,
      source: 'landing',
    },
    feature_flags: {
      allow_tax_id: true,
      allow_currency_selection: true,
      allow_discount_code: true,
    },
  })

  if (!session.checkout_url) {
    throw new Error('Dodo did not return a checkout URL.')
  }

  return { checkoutUrl: session.checkout_url, sessionId: session.session_id }
}

export function getAppUrl() {
  return billingEnv().APP_URL || 'https://pinloom.dev'
}
