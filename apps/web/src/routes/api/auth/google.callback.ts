import { createFileRoute } from '@tanstack/react-router'

import { handleGoogleCallback } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/google/callback')({
  server: {
    handlers: {
      GET: ({ request }) => handleGoogleCallback(request),
    },
  },
})
