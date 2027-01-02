import { createFileRoute } from '@tanstack/react-router'

import { importProjectNotes } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/projects/$id/import')({
  server: {
    handlers: {
      POST: ({ request, params }) => importProjectNotes(request, params.id),
    },
  },
})
