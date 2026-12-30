import { createFileRoute } from '@tanstack/react-router'

import { handleAuthProviders } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/providers')({
  server: {
    handlers: {
      GET: () => handleAuthProviders(),
    },
  },
})
