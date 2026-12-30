import { createFileRoute } from '@tanstack/react-router'

import { handleResendOtp } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/resend-otp')({
  server: {
    handlers: {
      POST: ({ request }) => handleResendOtp(request),
    },
  },
})
