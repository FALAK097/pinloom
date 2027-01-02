import { createFileRoute } from '@tanstack/react-router'

import { handleOAuthRegister } from '../../../server/oauth.server'

export const Route = createFileRoute('/api/oauth/register')({
  server: {
    handlers: {
      POST: ({ request }) => handleOAuthRegister(request),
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
