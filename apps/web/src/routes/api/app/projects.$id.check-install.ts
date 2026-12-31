import { createFileRoute } from '@tanstack/react-router'

import { checkProjectInstall } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/projects/$id/check-install')({
  server: {
    handlers: {
      POST: ({ request, params }) => checkProjectInstall(request, params.id),
    },
  },
})
