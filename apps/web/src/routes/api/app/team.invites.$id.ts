import { createFileRoute } from '@tanstack/react-router'

import { revokeInvite } from '../../../server/team.server'

export const Route = createFileRoute('/api/app/team/invites/$id')({
  server: {
    handlers: {
      DELETE: ({ request, params }) => revokeInvite(request, params.id),
    },
  },
})
