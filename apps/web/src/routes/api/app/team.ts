import { createFileRoute } from '@tanstack/react-router'

import { listTeam } from '../../../server/team.server'

export const Route = createFileRoute('/api/app/team')({
  server: {
    handlers: {
      GET: ({ request }) => listTeam(request),
    },
  },
})
