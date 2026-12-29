import { createFileRoute } from '@tanstack/react-router'

import { revokeReviewLink } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/review-links/$id')({
  server: {
    handlers: {
      DELETE: ({ request, params }) => revokeReviewLink(request, params.id),
    },
  },
})
