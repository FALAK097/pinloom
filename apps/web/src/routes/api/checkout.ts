import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { requireCookieSession } from '../../server/auth.server'
import {
  BillingNotConfiguredError,
  createWorkspaceCheckout,
} from '../../server/billing.server'
import { randomId } from '../../server/crypto.server'
import { dbRun } from '../../server/db.server'
import { effectivePlan, isPlanActive } from '../../server/entitlements.server'
import { getAppUrl, isSelfHosted } from '../../server/env.server'
import {
  HttpError,
  createRateLimiter,
  errorResponse,
  isSameOrigin,
  jsonResponse,
  parseWith,
  readJson,
  toErrorResponse,
} from '../../server/http.server'

const checkoutSchema = z.strictObject({
  plan: z.enum(['pro', 'studio', 'agency']).optional().default('pro').transform(() => 'pro' as const),
  interval: z.enum(['lifetime', 'monthly']).optional().default('lifetime'),
  returnTo: z.enum(['settings', 'onboarding']).optional().default('settings'),
})

// A small in-isolate guard against accidental double-clicks and trivial abuse.
// Production checkout also relies on Dodo's own risk controls.
const allowAttempt = createRateLimiter(60_000, 8)

async function handleCheckout(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl(), { requireOrigin: true })) {
      return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
    }

    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowAttempt(ip)) {
      return errorResponse(429, 'rate_limited', 'Too many checkout attempts. Try again in a minute.')
    }

    const session = await requireCookieSession(request)

    const role = (session.role || 'MEMBER').toUpperCase()
    if (role !== 'OWNER' && role !== 'ADMIN') {
      return errorResponse(403, 'forbidden', 'Only workspace owners and admins can manage billing.')
    }
    if (isSelfHosted()) {
      return errorResponse(403, 'self_hosted', 'Self-hosted Pinloom includes full Pro access and does not use billing.')
    }

    const body = parseWith(checkoutSchema, await readJson(request, 4_000))
    const now = Date.now()
    const status = (session.workspace.subscription_status ?? '').toUpperCase()
    if (status === 'PAST_DUE' || status === 'ON_HOLD') {
      return errorResponse(
        409,
        'billing_portal_required',
        'Your subscription needs attention. Open the billing portal to update your payment details.',
      )
    }
    if (isPlanActive(effectivePlan(session.workspace, now))) {
      return errorResponse(409, 'already_active', 'This workspace already has an active paid plan.')
    }

    let result: { checkoutUrl: string; sessionId: string }
    try {
      result = await createWorkspaceCheckout({
        plan: body.plan,
        interval: body.interval,
        workspaceId: session.workspace.id,
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
        returnTo: body.returnTo,
      })
    } catch (error) {
      if (error instanceof BillingNotConfiguredError) {
        console.warn('Checkout requested before Dodo was configured')
        return errorResponse(
          503,
          'not_configured',
          'Checkout is temporarily unavailable. Try again in a moment.',
        )
      }
      console.error('Dodo checkout creation failed', {
        name: error instanceof Error ? error.name : 'unknown',
      })
      return errorResponse(502, 'checkout_failed', 'Could not start checkout. Try again in a moment.')
    }

    try {
      await dbRun(
        'INSERT INTO checkout_intents (id, workspace_id, user_id, plan, interval, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        randomId('chk'),
        session.workspace.id,
        session.user.id,
        body.plan,
        body.interval,
        Date.now(),
      )
    } catch (error) {
      console.warn('checkout_intent_record_failed', {
        name: error instanceof Error ? error.name : 'unknown',
      })
    }

    return jsonResponse({ checkoutUrl: result.checkoutUrl })
  } catch (error) {
    if (error instanceof HttpError) return toErrorResponse(error)
    return toErrorResponse(error)
  }
}

export const Route = createFileRoute('/api/checkout')({
  server: {
    handlers: {
      POST: ({ request }) => handleCheckout(request),
    },
  },
})
