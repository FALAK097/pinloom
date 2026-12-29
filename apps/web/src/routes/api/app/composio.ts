import { createFileRoute } from '@tanstack/react-router'

import { requireSession } from '../../../server/auth.server'
import {
  COMPOSIO_TOOLKITS,
  isComposioToolkit,
  listWorkspaceConnections,
  startComposioConnect,
  ComposioNotConfiguredError,
} from '../../../server/composio.server'
import { effectivePlan } from '../../../server/entitlements.server'
import { env, getAppUrl } from '../../../server/env.server'
import {
  jsonResponse,
  readJson,
  toErrorResponse,
  isSameOrigin,
  errorResponse,
  HttpError,
} from '../../../server/http.server'

export const Route = createFileRoute('/api/app/composio')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const session = await requireSession(request)
          const connections = await listWorkspaceConnections(env, session.workspace.id)
          const byToolkit = new Map(connections.map((item) => [item.toolkit, item]))
          return jsonResponse({
            configured: Boolean(env.COMPOSIO_API_KEY),
            plan: effectivePlan(session.workspace),
            toolkits: COMPOSIO_TOOLKITS.map((toolkit) => ({
              ...toolkit,
              connected: byToolkit.get(toolkit.slug)?.status === 'ACTIVE',
              status: byToolkit.get(toolkit.slug)?.status ?? null,
            })),
          })
        } catch (error) {
          return toErrorResponse(error)
        }
      },
      POST: async ({ request }) => {
        try {
          if (!isSameOrigin(request, getAppUrl(), { requireOrigin: true })) {
            return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
          }
          const session = await requireSession(request)
          if (effectivePlan(session.workspace) !== 'AGENCY') {
            throw new HttpError(402, 'plan_limit', 'Composio app connections are available on the Agency plan.', {
              upgrade: true,
            })
          }
          const body = (await readJson(request, 2_000)) as { toolkit?: unknown }
          if (!isComposioToolkit(body.toolkit)) {
            throw new HttpError(400, 'invalid_toolkit', 'Choose a supported app.')
          }
          const result = await startComposioConnect(env, session.workspace.id, body.toolkit)
          return jsonResponse(result)
        } catch (error) {
          if (error instanceof ComposioNotConfiguredError) {
            return errorResponse(503, 'not_configured', 'Composio is not configured for this deployment yet.')
          }
          return toErrorResponse(error)
        }
      },
    },
  },
})
