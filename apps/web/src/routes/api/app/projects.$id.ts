import { createFileRoute } from '@tanstack/react-router'

import { deleteProject, getProject, updateProject } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/projects/$id')({
  server: {
    handlers: {
      GET: ({ request, params }) => getProject(request, params.id),
      PATCH: ({ request, params }) => updateProject(request, params.id),
      DELETE: ({ request, params }) => deleteProject(request, params.id),
    },
  },
})
