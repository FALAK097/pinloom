import { createFileRoute } from '@tanstack/react-router'

import { listNotes } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/notes')({
  server: {
    handlers: {
      GET: ({ request }) => listNotes(request),
    },
  },
})
