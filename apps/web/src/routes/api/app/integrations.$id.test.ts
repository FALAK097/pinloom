import { createFileRoute } from '@tanstack/react-router'

import { testIntegration } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/integrations/$id/test')({
  server: {
    handlers: {
      POST: ({ request, params }) => testIntegration(request, params.id),
    },
  },
})
