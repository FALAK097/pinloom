import { createFileRoute } from '@tanstack/react-router'

import { completeOnboarding } from '../../../server/onboarding-flow.server'

export const Route = createFileRoute('/api/onboarding/complete')({
  server: {
    handlers: {
      POST: ({ request }) => completeOnboarding(request),
    },
  },
})
