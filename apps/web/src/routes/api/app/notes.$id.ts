import { createFileRoute } from '@tanstack/react-router'

import { getNoteById, updateNote } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/notes/$id')({
  server: {
    handlers: {
      GET: ({ request, params }) => getNoteById(request, params.id),
      PATCH: ({ request, params }) => updateNote(request, params.id),
    },
  },
})
