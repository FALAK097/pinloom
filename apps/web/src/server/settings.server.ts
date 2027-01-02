import { z } from 'zod'

import { hasBearerAuth } from './agent-auth.server'
import { recordAuditEvent } from './audit.server'
import { requireSession, type SessionContext } from './auth.server'
import { dbAll, dbRun, parseJson } from './db.server'
import { getAppUrl } from './env.server'
import { HttpError, isSameOrigin, jsonResponse, parseWith, readJson, toErrorResponse } from './http.server'

type SettingsContext = {
  request: Request
  session: SessionContext
  now: number
}

async function withSettings(
  request: Request,
  handler: (ctx: SettingsContext) => Promise<Response> | Response,
): Promise<Response> {
  try {
    if (
      request.method !== 'GET' &&
      request.method !== 'HEAD' &&
      !hasBearerAuth(request) &&
      !isSameOrigin(request, getAppUrl())
    ) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
    return await handler({ request, session, now: Date.now() })
  } catch (error) {
    return toErrorResponse(error)
  }
}

function actorOf(session: SessionContext, name?: string) {
  return {
    id: session.user.id,
    name: name ?? session.user.name,
    email: session.user.email,
  }
}

const displayNameSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters for your display name.')
    .max(80, 'Display name must be 80 characters or fewer.'),
})

export async function updateProfile(request: Request): Promise<Response> {
  return withSettings(request, async ({ session }) => {
    const body = parseWith(displayNameSchema, await readJson(request, 8 * 1024))
    const previousName = session.user.name
    if (body.name !== previousName) {
      await dbRun('UPDATE users SET name = ? WHERE id = ?', body.name, session.user.id)
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: actorOf(session, body.name),
        action: 'profile.updated',
        targetType: 'user',
        targetId: session.user.id,
        summary: `Changed display name from ${previousName} to ${body.name}`,
        metadata: { previousName, name: body.name },
      })
    }
    return jsonResponse({
      user: { id: session.user.id, name: body.name, email: session.user.email },
    })
  })
}

const workspaceNameSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters for the workspace name.')
    .max(80, 'Workspace name must be 80 characters or fewer.'),
})

export async function updateWorkspace(request: Request): Promise<Response> {
  return withSettings(request, async ({ session }) => {
    const role = (session.role || 'MEMBER').toUpperCase()
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new HttpError(403, 'forbidden', 'Only workspace owners and admins can rename the workspace.')
    }
    const body = parseWith(workspaceNameSchema, await readJson(request, 8 * 1024))
    const previousName = session.workspace.name
    if (body.name !== previousName) {
      await dbRun('UPDATE workspaces SET name = ? WHERE id = ?', body.name, session.workspace.id)
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: actorOf(session),
        action: 'workspace.updated',
        targetType: 'workspace',
        targetId: session.workspace.id,
        summary: `Renamed workspace from ${previousName} to ${body.name}`,
        metadata: { previousName, name: body.name },
      })
    }
    return jsonResponse({
      workspace: { id: session.workspace.id, name: body.name },
    })
  })
}

type AuditRow = {
  id: string
  action: string
  target_type: string | null
  target_id: string | null
  summary: string
  metadata_json: string
  actor_name: string | null
  actor_email: string | null
  created_at: number
}

export async function listAuditEvents(request: Request): Promise<Response> {
  return withSettings(request, async ({ session }) => {
    const url = new URL(request.url)
    const limitRaw = Number(url.searchParams.get('limit') ?? '100')
    const limit = Number.isFinite(limitRaw) ? Math.min(200, Math.max(1, Math.trunc(limitRaw))) : 100
    const category = (url.searchParams.get('category') ?? '').trim().toLowerCase()
    const beforeRaw = Number(url.searchParams.get('before') ?? '')
    const before = Number.isFinite(beforeRaw) && beforeRaw > 0 ? Math.trunc(beforeRaw) : null
    const where = ['workspace_id = ?']
    const params: Array<string | number> = [session.workspace.id]
    if (/^[a-z_]{1,40}$/.test(category)) {
      where.push("action LIKE ? ESCAPE '\\'")
      params.push(`${category.replace(/_/g, '\\_')}.%`)
    }
    if (before) {
      where.push('created_at < ?')
      params.push(before)
    }
    const rows = await dbAll<AuditRow>(
      `SELECT id, action, target_type, target_id, summary, metadata_json, actor_name, actor_email, created_at
       FROM audit_events
       WHERE ${where.join(' AND ')}
       ORDER BY created_at DESC
       LIMIT ?`,
      ...params,
      limit + 1,
    )
    const hasMore = rows.length > limit
    if (hasMore) rows.length = limit
    return jsonResponse({
      hasMore,
      events: rows.map((row) => ({
        id: row.id,
        action: row.action,
        targetType: row.target_type ?? null,
        targetId: row.target_id ?? null,
        summary: row.summary,
        metadata: parseJson<Record<string, unknown>>(row.metadata_json, {}),
        actorName: row.actor_name ?? null,
        actorEmail: row.actor_email ?? null,
        createdAt: row.created_at,
      })),
    })
  })
}
