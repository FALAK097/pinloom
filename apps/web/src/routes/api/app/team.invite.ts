import { createFileRoute } from '@tanstack/react-router'

import { createInvite } from '../../../server/team.server'

export const Route = createFileRoute('/api/app/team/invite')({
  server: {
    handlers: {
      POST: ({ request }) => createInvite(request),
    },
  },
})
