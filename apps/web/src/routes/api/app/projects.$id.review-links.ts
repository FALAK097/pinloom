import { createFileRoute } from '@tanstack/react-router'

import { createReviewLink } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/projects/$id/review-links')({
  server: {
    handlers: {
      POST: ({ request, params }) => createReviewLink(request, params.id),
    },
  },
})
