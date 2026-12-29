import { createFileRoute } from '@tanstack/react-router'

import { handleGetReview, handleReviewOptions } from '../../../server/review-api.server'

export const Route = createFileRoute('/api/v1/review')({
  server: {
    handlers: {
      GET: ({ request }) => handleGetReview(request),
      OPTIONS: () => handleReviewOptions(),
    },
  },
})
