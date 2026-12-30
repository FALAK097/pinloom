import { z } from 'zod'

import { hasBearerAuth } from './agent-auth.server'
import { recordAuditEvent } from './audit.server'
import { requireSession, type SessionContext } from './auth.server'
import { dbFirst, dbRun, parseJson } from './db.server'
import { getAppUrl } from './env.server'
import { HttpError, isSameOrigin, jsonResponse, parseWith, readJson, toErrorResponse } from './http.server'

const ROLES = ['freelancer', 'studio', 'agency', 'developer', 'other'] as const
const FOCUSES = ['client_reviews', 'staging_qa', 'design_handoff', 'site_maintenance'] as const
const TEAM_SIZES = ['solo', '2_5', '6_20', '21_plus'] as const
const CHANNELS = ['email', 'slack', 'google_chat', 'linear', 'github', 'notion', 'jira'] as const

type OnboardingRow = {
  workspace_id: string
  user_id: string | null
  role: string | null
  focus: string | null
  team_size: string | null
  channels_json: string
  completed_at: number | null
  created_at: number
  updated_at: number
}

type OnboardingContext = {
  session: SessionContext
  now: number
}

async function withOnboarding(
  request: Request,
  handler: (ctx: OnboardingContext) => Promise<Response> | Response,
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
    return await handler({ session, now: Date.now() })
  } catch (error) {
    return toErrorResponse(error)
  }
}

function loadOnboarding(workspaceId: string): Promise<OnboardingRow | null> {
  return dbFirst<OnboardingRow>('SELECT * FROM workspace_onboarding WHERE workspace_id = ?', workspaceId)
}

function serializeOnboarding(row: OnboardingRow | null) {
  return {
    role: row?.role ?? null,
    focus: row?.focus ?? null,
    teamSize: row?.team_size ?? null,
    channels: parseJson<string[]>(row?.channels_json, []),
    completedAt: row?.completed_at ?? null,
  }
}

export async function getOnboarding(request: Request): Promise<Response> {
  return withOnboarding(request, async ({ session }) => {
    const row = await loadOnboarding(session.workspace.id)
    return jsonResponse({
      onboarding: serializeOnboarding(row),
      workspaceName: session.workspace.name,
    })
  })
}

const patchOnboardingSchema = z.strictObject({
  role: z.enum(ROLES).optional(),
  focus: z.enum(FOCUSES).optional(),
  teamSize: z.enum(TEAM_SIZES).optional(),
  channels: z.array(z.enum(CHANNELS)).max(10).optional(),
  workspaceName: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters for the workspace name.')
    .max(80, 'Workspace name must be 80 characters or fewer.')
    .optional(),
  completed: z.boolean().optional(),
})

export async function saveOnboarding(request: Request): Promise<Response> {
  return withOnboarding(request, async ({ session, now }) => {
    const body = parseWith(patchOnboardingSchema, await readJson(request, 16 * 1024))
    const existing = await loadOnboarding(session.workspace.id)

    const role = body.role ?? existing?.role ?? null
    const focus = body.focus ?? existing?.focus ?? null
    const teamSize = body.teamSize ?? existing?.team_size ?? null
    const channels = body.channels ?? parseJson<string[]>(existing?.channels_json, [])
    const completing = body.completed === true

    if (completing && (!role || !focus || !teamSize || channels.length === 0)) {
      throw new HttpError(400, 'incomplete_onboarding', 'Answer all onboarding questions before continuing.')
    }

    const workspaceRole = (session.role || 'MEMBER').toUpperCase()
    const canRenameWorkspace = workspaceRole === 'OWNER' || workspaceRole === 'ADMIN'
    let workspaceName = session.workspace.name
    if (body.workspaceName !== undefined && body.workspaceName !== session.workspace.name && canRenameWorkspace) {
      workspaceName = body.workspaceName
      await dbRun('UPDATE workspaces SET name = ? WHERE id = ?', workspaceName, session.workspace.id)
    }

    const completedAt = existing?.completed_at ?? (completing ? now : null)
    await dbRun(
      `INSERT INTO workspace_onboarding
         (workspace_id, user_id, role, focus, team_size, channels_json, completed_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(workspace_id) DO UPDATE SET
         user_id = excluded.user_id,
         role = excluded.role,
         focus = excluded.focus,
         team_size = excluded.team_size,
         channels_json = excluded.channels_json,
         completed_at = excluded.completed_at,
         updated_at = excluded.updated_at`,
      session.workspace.id,
      session.user.id,
      role,
      focus,
      teamSize,
      JSON.stringify(channels),
      completedAt,
      existing?.created_at ?? now,
      now,
    )

    if (completing && !existing?.completed_at) {
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: { id: session.user.id, name: session.user.name, email: session.user.email },
        action: 'onboarding.completed',
        targetType: 'workspace',
        targetId: session.workspace.id,
        summary: 'Completed workspace onboarding',
        metadata: { role, focus, teamSize, channels, workspaceName },
        createdAt: now,
      })
      if (workspaceName !== session.workspace.name) {
        await recordAuditEvent({
          workspaceId: session.workspace.id,
          actor: { id: session.user.id, name: session.user.name, email: session.user.email },
          action: 'workspace.updated',
          targetType: 'workspace',
          targetId: session.workspace.id,
          summary: `Renamed workspace from ${session.workspace.name} to ${workspaceName}`,
          metadata: { previousName: session.workspace.name, name: workspaceName },
          createdAt: now,
        })
      }
    }

    const saved = await loadOnboarding(session.workspace.id)
    return jsonResponse({
      onboarding: serializeOnboarding(saved),
      workspaceName,
    })
  })
}
