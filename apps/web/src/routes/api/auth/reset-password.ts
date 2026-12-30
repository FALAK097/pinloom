import { createFileRoute } from '@tanstack/react-router'

import { handleResetPassword } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/reset-password')({
  server: {
    handlers: {
      POST: ({ request }) => handleResetPassword(request),
    },
  },
})
