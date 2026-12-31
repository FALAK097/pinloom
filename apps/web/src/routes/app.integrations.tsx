import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/app/integrations')({
  beforeLoad: () => {
    throw redirect({
      to: '/app/settings',
      search: { tab: 'integrations' },
      replace: true,
    })
  },
  component: () => null,
})
