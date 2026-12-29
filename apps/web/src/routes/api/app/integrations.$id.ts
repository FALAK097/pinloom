import { createFileRoute } from '@tanstack/react-router'

import { deleteIntegration } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/integrations/$id')({
  server: {
    handlers: {
      DELETE: ({ request, params }) => deleteIntegration(request, params.id),
    },
  },
})
