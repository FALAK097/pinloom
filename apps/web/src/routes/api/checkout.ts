import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { getSession } from '../../server/auth.server'
import {
  BillingNotConfiguredError,
  createWorkspaceCheckout,
} from '../../server/billing.server'
import { randomId } from '../../server/crypto.server'
import { dbRun } from '../../server/db.server'
import { getAppUrl } from '../../server/env.server'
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

const checkoutSchema = z.object({
  // Legacy paid plan names still normalize to the single Pro plan.
  plan: z.enum(['pro', 'studio', 'agency']).transform(() => 'pro' as const),
  interval: z.enum(['monthly', 'annual']),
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

    const session = await getSession(request)
    if (!session) {
      return errorResponse(401, 'unauthorized', 'Sign in to your Pinloom account to start checkout.')
    }

    const body = parseWith(checkoutSchema, await readJson(request, 2_000))

    let result: { checkoutUrl: string; sessionId: string }
    try {
      result = await createWorkspaceCheckout({
        plan: body.plan,
        interval: body.interval,
        workspaceId: session.workspace.id,
        userId: session.user.id,
        email: session.user.email,
        name: session.user.name,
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
