import { createFileRoute } from '@tanstack/react-router'

import { exportWorkspace } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/export')({
  server: {
    handlers: {
      GET: ({ request }) => exportWorkspace(request),
    },
  },
})
