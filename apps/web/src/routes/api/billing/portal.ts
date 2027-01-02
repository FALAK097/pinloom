import { createFileRoute } from '@tanstack/react-router'

import { requireCookieSession } from '../../../server/auth.server'
import { BillingNotConfiguredError, createCustomerPortalSession } from '../../../server/billing.server'
import { dbFirst, type WorkspaceRow } from '../../../server/db.server'
import { getAppUrl, isSelfHosted } from '../../../server/env.server'
import {
  createRateLimiter,
  errorResponse,
  isSameOrigin,
  jsonResponse,
  toErrorResponse,
} from '../../../server/http.server'

const allowAttempt = createRateLimiter(60_000, 12)

async function handlePortal(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl(), { requireOrigin: true })) {
      return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowAttempt(`portal:${ip}`)) {
      return errorResponse(429, 'rate_limited', 'Too many requests. Try again in a minute.')
    }

    const session = await requireCookieSession(request)
    const role = (session.role || 'MEMBER').toUpperCase()
    if (role !== 'OWNER' && role !== 'ADMIN') {
      return errorResponse(403, 'forbidden', 'Only workspace owners and admins can manage billing.')
    }
    if (isSelfHosted()) {
      return errorResponse(403, 'self_hosted', 'Self-hosted Pinloom includes full Pro access and does not use billing.')
    }
    const workspace = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', session.workspace.id)
    const customerId = workspace?.dodo_customer_id?.trim()
    if (!customerId) {
      return errorResponse(400, 'no_subscription', 'No billing profile yet. Choose a paid plan first.')
    }

    try {
      const result = await createCustomerPortalSession(customerId)
      return jsonResponse({ portalUrl: result.portalUrl })
    } catch (error) {
      if (error instanceof BillingNotConfiguredError) {
        return errorResponse(503, 'not_configured', 'The billing portal is not configured for this deployment.')
      }
      console.error('Dodo portal creation failed', {
        name: error instanceof Error ? error.name : 'unknown',
      })
      return errorResponse(502, 'portal_failed', 'Could not open the billing portal. Try again in a moment.')
    }
  } catch (error) {
    return toErrorResponse(error)
  }
}

export const Route = createFileRoute('/api/billing/portal')({
  server: {
    handlers: {
      POST: ({ request }) => handlePortal(request),
    },
  },
})
