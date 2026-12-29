import { createFileRoute } from '@tanstack/react-router'

import { getPublicInvite } from '../../server/team.server'

export const Route = createFileRoute('/api/invites/$token')({
  server: {
    handlers: {
      GET: ({ request, params }) => getPublicInvite(request, params.token),
    },
  },
})
