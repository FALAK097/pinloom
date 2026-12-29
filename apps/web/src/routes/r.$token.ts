import { createFileRoute } from '@tanstack/react-router'

import { handleReviewRedirect } from '../server/review-api.server'

export const Route = createFileRoute('/r/$token')({
  server: {
    handlers: {
      GET: ({ request, params }) => handleReviewRedirect(request, params.token),
    },
  },
})
