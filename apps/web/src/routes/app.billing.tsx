import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/app/billing')({
  validateSearch: (search: Record<string, unknown>) => {
    const next: Record<string, string> = {}
    const code = search.checkout
    if (code === 'success' || code === 'cancelled' || code === 'unavailable' || code === 'error') next.checkout = code
    if (search.plan === 'pro') next.plan = 'pro'
  if (search.interval === 'lifetime' || search.interval === 'monthly' || search.interval === 'annual') next.interval = search.interval
    if (typeof search.autostart === 'string') next.autostart = search.autostart
    if (typeof search.welcome === 'string') next.welcome = search.welcome
    return next
  },
  beforeLoad: ({ search }) => {
    throw redirect({
      to: '/app/settings',
      search: { tab: 'billing', ...search },
      replace: true,
    })
  },
  component: () => null,
})
