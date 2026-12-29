import { createFileRoute } from '@tanstack/react-router'

import { changeMemberRole, removeMember } from '../../../server/team.server'

export const Route = createFileRoute('/api/app/team/members/$id')({
  server: {
    handlers: {
      PATCH: ({ request, params }) => changeMemberRole(request, params.id),
      DELETE: ({ request, params }) => removeMember(request, params.id),
    },
  },
})
