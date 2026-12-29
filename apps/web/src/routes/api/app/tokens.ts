import { createFileRoute } from '@tanstack/react-router'

import { createApiToken, listApiTokens } from '../../../server/token-auth.server'

export const Route = createFileRoute('/api/app/tokens')({
  server: {
    handlers: {
      GET: ({ request }) => listApiTokens(request),
      POST: ({ request }) => createApiToken(request),
    },
  },
})
