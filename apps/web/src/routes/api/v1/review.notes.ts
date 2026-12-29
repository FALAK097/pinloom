import { createFileRoute } from '@tanstack/react-router'

import { handleGetReview, handleReviewIngest, handleReviewOptions } from '../../../server/review-api.server'

export const Route = createFileRoute('/api/v1/review/notes')({
  server: {
    handlers: {
      GET: ({ request }) => handleGetReview(request),
      POST: ({ request }) => handleReviewIngest(request),
      OPTIONS: () => handleReviewOptions(),
    },
  },
})
