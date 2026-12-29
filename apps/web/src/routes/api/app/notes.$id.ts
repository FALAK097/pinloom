import { createFileRoute } from '@tanstack/react-router'

import { updateNote } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/notes/$id')({
  server: {
    handlers: {
      PATCH: ({ request, params }) => updateNote(request, params.id),
    },
  },
})
