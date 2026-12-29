import { createFileRoute } from '@tanstack/react-router'

import { acceptInvite } from '../../server/team.server'

export const Route = createFileRoute('/api/invites/$token/accept')({
  server: {
    handlers: {
      POST: ({ request, params }) => acceptInvite(request, params.token),
    },
  },
})
