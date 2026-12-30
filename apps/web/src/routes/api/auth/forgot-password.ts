import { createFileRoute } from '@tanstack/react-router'

import { handleForgotPassword } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/forgot-password')({
  server: {
    handlers: {
      POST: ({ request }) => handleForgotPassword(request),
    },
  },
})
