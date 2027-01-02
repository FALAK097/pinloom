import { createFileRoute } from '@tanstack/react-router'

import { requireCookieSession } from '../../../server/auth.server'
import { sendPaymentReminderForSession } from '../../../server/dropoff.server'
import { env, getAppUrl } from '../../../server/env.server'
import { HttpError, isSameOrigin, jsonResponse, toErrorResponse } from '../../../server/http.server'

async function handleAbandon(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireCookieSession(request)
    const result = await sendPaymentReminderForSession(env, session, { startedCheckout: true })
    return jsonResponse({ ok: true, ...result })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export const Route = createFileRoute('/api/billing/abandon')({
  server: {
    handlers: {
      POST: ({ request }) => handleAbandon(request),
    },
  },
})
