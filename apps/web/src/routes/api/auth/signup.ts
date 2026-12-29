import { createFileRoute } from '@tanstack/react-router'

import { handleSignup } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/signup')({
  server: {
    handlers: {
      POST: ({ request }) => handleSignup(request),
    },
  },
})
