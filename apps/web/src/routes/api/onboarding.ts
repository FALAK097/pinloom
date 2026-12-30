import { createFileRoute } from '@tanstack/react-router'

import { getOnboarding, saveOnboarding } from '../../server/onboarding-flow.server'

export const Route = createFileRoute('/api/onboarding')({
  server: {
    handlers: {
      GET: ({ request }) => getOnboarding(request),
      PATCH: ({ request }) => saveOnboarding(request),
    },
  },
})
