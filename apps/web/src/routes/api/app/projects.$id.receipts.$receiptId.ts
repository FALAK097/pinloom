import { createFileRoute } from '@tanstack/react-router'

import { getProjectReceipt } from '../../../server/app-api.server'

export const Route = createFileRoute('/api/app/projects/$id/receipts/$receiptId')({
  server: {
    handlers: {
      GET: ({ request, params }) => getProjectReceipt(request, params.id, params.receiptId),
    },
  },
})
