import { createFileRoute } from '@tanstack/react-router'

import { handleReviewDecision, handleReviewOptions } from '../../../server/review-api.server'

export const Route = createFileRoute('/api/v1/review/decision')({
  server: {
    handlers: {
      POST: ({ request }) => handleReviewDecision(request),
      OPTIONS: () => handleReviewOptions(),
    },
  },
})
