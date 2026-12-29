import { createFileRoute } from '@tanstack/react-router'

import {
  handlePublicScreenshot,
  handleReviewScreenshotUpload,
} from '../../../server/review-api.server'
import { reviewPreflight } from '../../../server/http.server'

export const Route = createFileRoute('/api/v1/review/screenshot')({
  server: {
    handlers: {
      GET: ({ request }) => handlePublicScreenshot(request),
      POST: ({ request }) => handleReviewScreenshotUpload(request),
      OPTIONS: () => reviewPreflight(),
    },
  },
})
