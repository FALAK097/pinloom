import { createFileRoute } from '@tanstack/react-router'

import { createProject, listProjects } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/projects')({
  server: {
    handlers: {
      GET: ({ request }) => listProjects(request),
      POST: ({ request }) => createProject(request),
    },
  },
})
