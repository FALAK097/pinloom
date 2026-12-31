import { createFileRoute } from '@tanstack/react-router'

import { listAuditEvents } from '../../../server/settings.server'

export const Route = createFileRoute('/api/app/audit')({
  server: {
    handlers: {
      GET: ({ request }) => listAuditEvents(request),
    },
  },
})
