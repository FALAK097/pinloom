import { createFileRoute } from '@tanstack/react-router'

import { handleRequestLoginOtp } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/otp/request')({
  server: {
    handlers: {
      POST: ({ request }) => handleRequestLoginOtp(request),
    },
  },
})
