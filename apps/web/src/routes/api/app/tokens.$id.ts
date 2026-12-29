import { createFileRoute } from '@tanstack/react-router'

import { revokeApiToken } from '../../../server/token-auth.server'

export const Route = createFileRoute('/api/app/tokens/$id')({
  server: {
    handlers: {
      DELETE: ({ request, params }) => revokeApiToken(request, params.id),
    },
  },
})
