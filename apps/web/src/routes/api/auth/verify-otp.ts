import { createFileRoute } from '@tanstack/react-router'

import { handleVerifyOtp } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/verify-otp')({
  server: {
    handlers: {
      POST: ({ request }) => handleVerifyOtp(request),
    },
  },
})
