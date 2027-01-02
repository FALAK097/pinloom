import { createFileRoute } from '@tanstack/react-router'

import { buildMePayload, requireCookieSession } from '../../../server/auth.server'
import { syncWorkspaceSubscription } from '../../../server/billing.server'
import { dbFirst, type WorkspaceRow } from '../../../server/db.server'
import { getAppUrl } from '../../../server/env.server'
import { errorResponse, isSameOrigin, jsonResponse, toErrorResponse } from '../../../server/http.server'

async function handleSync(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl(), { requireOrigin: true })) {
      return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireCookieSession(request)
    const role = (session.role || 'MEMBER').toUpperCase()
    if (role !== 'OWNER' && role !== 'ADMIN') {
      return errorResponse(403, 'forbidden', 'Only workspace owners and admins can manage billing.')
    }
    const syncResult = await syncWorkspaceSubscription(session.workspace.id)
    const refreshedWorkspace =
      (await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', session.workspace.id)) ?? session.workspace
    const payload = await buildMePayload(session.user, refreshedWorkspace)
    return jsonResponse({ ...payload, synced: syncResult.synced })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export const Route = createFileRoute('/api/billing/sync')({
  server: {
    handlers: {
      POST: ({ request }) => handleSync(request),
    },
  },
})
