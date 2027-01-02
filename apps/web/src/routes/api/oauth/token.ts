import { createFileRoute } from '@tanstack/react-router'

import { handleOAuthToken } from '../../../server/oauth.server'

export const Route = createFileRoute('/api/oauth/token')({
  server: {
    handlers: {
      POST: ({ request }) => handleOAuthToken(request),
      OPTIONS: () =>
        new Response(null, {
          status: 204,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type',
          },
        }),
    },
  },
})
