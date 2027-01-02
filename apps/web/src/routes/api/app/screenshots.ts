import { createFileRoute } from '@tanstack/react-router'

import { requireSession } from '../../../server/auth.server'
import { dbFirst } from '../../../server/db.server'
import {
  SUBSCRIPTION_REQUIRED_MESSAGE,
  effectivePlan,
  isPlanActive,
  planLimit,
} from '../../../server/entitlements.server'
import { env } from '../../../server/env.server'
import { HttpError, toErrorResponse } from '../../../server/http.server'

export const Route = createFileRoute('/api/app/screenshots')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const session = await requireSession(request)
          if (!isPlanActive(effectivePlan(session.workspace))) {
            throw planLimit(SUBSCRIPTION_REQUIRED_MESSAGE)
          }
          const key = (new URL(request.url).searchParams.get('key') ?? '').trim()
          if (!key || key.length > 320 || !env.FILES) throw new HttpError(404, 'not_found', 'Screenshot not found.')
          const owned = await dbFirst<{ id: string }>(
            `SELECT n.id FROM notes n
             JOIN projects p ON p.id = n.project_id
             WHERE n.screenshot_key = ? AND p.workspace_id = ?
             LIMIT 1`,
            key,
            session.workspace.id,
          )
          if (!owned) throw new HttpError(404, 'not_found', 'Screenshot not found.')
          const object = await env.FILES.get(key)
          if (!object) throw new HttpError(404, 'not_found', 'Screenshot not found.')
          const headers = new Headers()
          headers.set('Content-Type', object.httpMetadata?.contentType || 'image/jpeg')
          headers.set('Cache-Control', 'private, max-age=3600')
          headers.set('Content-Disposition', 'inline')
          headers.set('X-Content-Type-Options', 'nosniff')
          return new Response(object.body, { status: 200, headers })
        } catch (error) {
          return toErrorResponse(error, 'Could not load the screenshot.')
        }
      },
    },
  },
})
