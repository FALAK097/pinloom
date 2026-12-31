import { createFileRoute } from '@tanstack/react-router'

import { createSampleProject } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/sample')({
  server: {
    handlers: {
      POST: ({ request }) => createSampleProject(request),
    },
  },
})
