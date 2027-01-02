import { createFileRoute } from '@tanstack/react-router'

import { handleReviewOptions, handleReviewVerification } from '../../../server/review-api.server'

export const Route = createFileRoute('/api/v1/review/verify')({
  server: {
    handlers: {
      POST: ({ request }) => handleReviewVerification(request),
      OPTIONS: () => handleReviewOptions(),
    },
  },
})
