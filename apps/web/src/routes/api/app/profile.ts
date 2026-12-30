import { createFileRoute } from '@tanstack/react-router'

import { updateProfile } from '../../../server/settings.server'

export const Route = createFileRoute('/api/app/profile')({
  server: {
    handlers: {
      PATCH: ({ request }) => updateProfile(request),
    },
  },
})
