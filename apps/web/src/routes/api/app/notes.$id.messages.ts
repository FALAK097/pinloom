import { createFileRoute } from '@tanstack/react-router'

import { createNoteMessage } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/notes/$id/messages')({
  server: {
    handlers: {
      POST: ({ request, params }) => createNoteMessage(request, params.id),
    },
  },
})
