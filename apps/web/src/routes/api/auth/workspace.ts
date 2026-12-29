import { createFileRoute } from '@tanstack/react-router'

import { handleSwitchWorkspace } from '../../../server/auth.server'

export const Route = createFileRoute('/api/auth/workspace')({
  server: {
    handlers: {
      POST: ({ request }) => handleSwitchWorkspace(request),
    },
  },
})
