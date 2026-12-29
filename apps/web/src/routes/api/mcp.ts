import { createFileRoute } from '@tanstack/react-router'

import { handleMcpRequest, mcpMethodNotAllowed, mcpPreflight } from '../../server/mcp.server'

export const Route = createFileRoute('/api/mcp')({
  server: {
    handlers: {
      GET: () => mcpMethodNotAllowed(),
      POST: ({ request }) => handleMcpRequest(request),
      DELETE: () => mcpMethodNotAllowed(),
      OPTIONS: () => mcpPreflight(),
    },
  },
})
