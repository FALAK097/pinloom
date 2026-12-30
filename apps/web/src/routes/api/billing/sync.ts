import { createFileRoute } from '@tanstack/react-router'

import { hasBearerAuth } from '../../../server/agent-auth.server'
import { buildMePayload, requireSession } from '../../../server/auth.server'
import { syncWorkspaceSubscription } from '../../../server/billing.server'
import { dbFirst, type WorkspaceRow } from '../../../server/db.server'
import { getAppUrl } from '../../../server/env.server'
import { errorResponse, isSameOrigin, jsonResponse, toErrorResponse } from '../../../server/http.server'

async function handleSync(request: Request): Promise<Response> {
  try {
    if (!hasBearerAuth(request) && !isSameOrigin(request, getAppUrl())) {
      return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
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
