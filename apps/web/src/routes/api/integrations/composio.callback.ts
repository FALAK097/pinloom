import { createFileRoute } from '@tanstack/react-router'

import { completeComposioConnect, ComposioNotConfiguredError } from '../../../server/composio.server'
import { env, getAppUrl } from '../../../server/env.server'

export const Route = createFileRoute('/api/integrations/composio/callback')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const state = url.searchParams.get('state') || ''
        const base = getAppUrl()
        if (!state) return Response.redirect(`${base}/app/settings?tab=integrations&composio=error`, 302)
        try {
          const result = await completeComposioConnect(env, state)
          if (result.ok) {
            return Response.redirect(
              `${base}/app/settings?tab=integrations&composio=connected&toolkit=${encodeURIComponent(result.toolkit)}`,
              302,
            )
          }
          return Response.redirect(
            `${base}/app/settings?tab=integrations&composio=error&reason=${encodeURIComponent(result.error)}`,
            302,
          )
        } catch (error) {
          const reason = error instanceof ComposioNotConfiguredError ? 'not_configured' : 'error'
          return Response.redirect(`${base}/app/settings?tab=integrations&composio=error&reason=${reason}`, 302)
        }
      },
    },
  },
})
