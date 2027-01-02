import { createFileRoute } from '@tanstack/react-router'

import { hasBearerAuth } from '../../../server/agent-auth.server'
import { requireSession } from '../../../server/auth.server'
import {
  COMPOSIO_TOOLKITS,
  ComposioConfigError,
  ComposioNotConfiguredError,
  hasCompleteComposioConfig,
  isComposioToolkit,
  listWorkspaceConnections,
  saveWorkspaceConnectionConfig,
  startComposioConnect,
  type ComposioToolkitSlug,
  type WorkspaceConnection,
} from '../../../server/composio.server'
import { SUBSCRIPTION_REQUIRED_MESSAGE, effectivePlan, isPlanActive, planLimit } from '../../../server/entitlements.server'
import { env, getAppUrl } from '../../../server/env.server'
import {
  jsonResponse,
  readJson,
  toErrorResponse,
  isSameOrigin,
  errorResponse,
  HttpError,
} from '../../../server/http.server'

function toolkitPayload(slug: ComposioToolkitSlug, connection: WorkspaceConnection | undefined) {
  const meta = COMPOSIO_TOOLKITS.find((toolkit) => toolkit.slug === slug)
  const connected = connection?.status === 'ACTIVE'
  const config = connected && connection ? connection.config : {}
  return {
    slug,
    name: meta?.name ?? slug,
    description: meta?.description ?? '',
    connected,
    status: connection?.status ?? null,
    config,
    actionConfigured: connected && hasCompleteComposioConfig(slug, config),
  }
}

export const Route = createFileRoute('/api/app/composio')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const session = await requireSession(request)
          if (!isPlanActive(effectivePlan(session.workspace))) {
            throw planLimit(SUBSCRIPTION_REQUIRED_MESSAGE)
          }
          const connections = await listWorkspaceConnections(env, session.workspace.id)
          const byToolkit = new Map(connections.map((item) => [item.toolkit, item]))
          return jsonResponse({
            configured: Boolean(env.COMPOSIO_API_KEY),
            plan: effectivePlan(session.workspace),
            toolkits: COMPOSIO_TOOLKITS.map((toolkit) => toolkitPayload(toolkit.slug, byToolkit.get(toolkit.slug))),
          })
        } catch (error) {
          return toErrorResponse(error)
        }
      },
      POST: async ({ request }) => {
        try {
          if (!hasBearerAuth(request) && !isSameOrigin(request, getAppUrl(), { requireOrigin: true })) {
            return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
          }
          const session = await requireSession(request)
          if (!isPlanActive(effectivePlan(session.workspace))) {
            throw new HttpError(402, 'subscription_required', 'Composio app connections require an active Pinloom Pro workspace ($19 one-time or $5/month) - or self-host for free under MIT.', {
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
      PATCH: async ({ request }) => {
        try {
          if (!hasBearerAuth(request) && !isSameOrigin(request, getAppUrl(), { requireOrigin: true })) {
            return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
          }
          const session = await requireSession(request)
          if (!isPlanActive(effectivePlan(session.workspace))) {
            throw new HttpError(402, 'subscription_required', 'Composio app settings require an active Pinloom Pro workspace ($19 one-time or $5/month) - or self-host for free under MIT.', {
              upgrade: true,
            })
          }
          const body = (await readJson(request, 4_000)) as { toolkit?: unknown; config?: unknown }
          if (!isComposioToolkit(body.toolkit)) {
            throw new HttpError(400, 'invalid_toolkit', 'Choose a supported app.')
          }
          const config = await saveWorkspaceConnectionConfig(env, session.workspace.id, body.toolkit, body.config)
          return jsonResponse({
            toolkit: toolkitPayload(body.toolkit, {
              id: '',
              toolkit: body.toolkit,
              status: 'ACTIVE',
              connectedAccountId: '',
              config,
              createdAt: Date.now(),
            }),
          })
        } catch (error) {
          if (error instanceof ComposioConfigError) {
            return errorResponse(400, 'invalid_config', error.message)
          }
          return toErrorResponse(error)
        }
      },
    },
  },
})
