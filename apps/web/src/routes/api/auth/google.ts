import { createFileRoute } from '@tanstack/react-router'

import { handleGoogleStart } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/google')({
  server: {
    handlers: {
      GET: ({ request }) => handleGoogleStart(request),
    },
  },
})
