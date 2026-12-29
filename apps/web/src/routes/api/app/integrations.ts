import { createFileRoute } from '@tanstack/react-router'

import { createIntegration, listIntegrations } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/integrations')({
  server: {
    handlers: {
      GET: ({ request }) => listIntegrations(request),
      POST: ({ request }) => createIntegration(request),
    },
  },
})
