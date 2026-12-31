import { createFileRoute } from '@tanstack/react-router'

import { updateWorkspace } from '../../../server/settings.server'

export const Route = createFileRoute('/api/app/workspace')({
  server: {
    handlers: {
      PATCH: ({ request }) => updateWorkspace(request),
    },
  },
})
