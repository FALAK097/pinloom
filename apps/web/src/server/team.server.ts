import { z } from 'zod'

import { emailSchema, getSession, requireSession, type SessionContext } from './auth.server'
import { sendComposioGmail } from './composio.server'
import { randomId, randomToken } from './crypto.server'
import { dbAll, dbFirst, dbRun, type WorkspaceRow } from './db.server'
import { effectivePlan, limitsForPlan, planLimit, type Limits, type PlanTier } from './entitlements.server'
import { env, getAppUrl } from './env.server'
import { HttpError, isSameOrigin, jsonResponse, parseWith, readJson, toErrorResponse } from './http.server'

const DAY_MS = 86_400_000
const INVITE_TTL_MS = 7 * DAY_MS

export type MemberRole = 'OWNER' | 'ADMIN' | 'MEMBER'
export type InviteRole = 'ADMIN' | 'MEMBER'
export type InviteStatus = 'pending' | 'expired' | 'accepted' | 'revoked'

type MemberJoinRow = {
  user_id: string
  role: string
  created_at: number
  name: string
  email: string
}

type InviteRow = {
  id: string
  workspace_id: string
  email: string
  role: string
  token: string
  invited_by: string | null
  created_at: number
  expires_at: number
  accepted_at: number | null
  revoked_at: number | null
}

type InviteJoinedRow = InviteRow & {
  workspace_name: string
  inviter_name: string | null
}

function normalizeMemberRole(value: string | null | undefined): MemberRole {
  const role = (value ?? '').toUpperCase()
  if (role === 'OWNER' || role === 'ADMIN') return role
  return 'MEMBER'
}

function normalizeInviteRole(value: string | null | undefined): InviteRole {
  return (value ?? '').toUpperCase() === 'ADMIN' ? 'ADMIN' : 'MEMBER'
}

function inviteStatus(row: Pick<InviteRow, 'accepted_at' | 'revoked_at' | 'expires_at'>, now: number): InviteStatus {
  if (row.accepted_at !== null) return 'accepted'
  if (row.revoked_at !== null) return 'revoked'
  if (row.expires_at <= now) return 'expired'
  return 'pending'
}

function inviteUrlFor(token: string): string {
  return `${getAppUrl()}/invite/${token}`
}

function toTeamMember(row: MemberJoinRow, viewerId: string) {
  return {
    id: row.user_id,
    userId: row.user_id,
    name: row.name,
    email: row.email,
    role: normalizeMemberRole(row.role),
    joinedAt: row.created_at,
    isYou: row.user_id === viewerId,
  }
}

function toTeamInvite(row: InviteRow, now: number, includeUrl: boolean) {
  const status = inviteStatus(row, now)
  return {
    id: row.id,
    email: row.email,
    role: normalizeInviteRole(row.role),
    status,
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    ...(includeUrl && status === 'pending' ? { inviteUrl: inviteUrlFor(row.token) } : {}),
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function shortDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  } catch {
    return 'soon'
  }
}

function inviteEmailCopy(input: {
  to: string
  workspaceName: string
  inviterName: string
  role: InviteRole
  url: string
  expiresAt: number
}) {
  const roleLabel = input.role === 'ADMIN' ? 'an admin' : 'a member'
  const expires = shortDate(input.expiresAt)
  const subject = `${input.inviterName} invited you to ${input.workspaceName} on Pinloom`
  const text = [
    'Hi,',
    '',
    `${input.inviterName} invited you to join ${input.workspaceName} on Pinloom as ${roleLabel}.`,
    '',
    'Accept the invite:',
    input.url,
    '',
    `This invite expires on ${expires}. Use ${input.to} when you create your account or sign in.`,
    '',
    'If you were not expecting this invite, you can ignore this email.',
  ].join('\n')
  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#F7F3EB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#14151A;">
  <div style="max-width:560px;margin:0 auto;background:#FFFDF8;border:2px solid #14151A;border-radius:18px;padding:24px;">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#4D4F59;">Pinloom</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.2;">Join ${escapeHtml(input.workspaceName)} on Pinloom</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.55;">${escapeHtml(input.inviterName)} invited you to join ${escapeHtml(input.workspaceName)} as ${roleLabel}. You will share the inbox, projects, and integrations with the rest of the team.</p>
    <a href="${escapeHtml(input.url)}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:#FF5A36;color:#14151A;font-weight:600;text-decoration:none;border:2px solid #14151A;">Accept invite</a>
    <p style="margin:16px 0 0;font-size:13px;line-height:1.5;color:#4D4F59;">This invite expires on ${escapeHtml(expires)}. Use ${escapeHtml(input.to)} when you create your account or sign in.</p>
    <p style="margin:8px 0 0;font-size:12px;line-height:1.5;color:#4D4F59;">Or paste this link into your browser:<br /><span style="word-break:break-all;">${escapeHtml(input.url)}</span></p>
  </div>
</body></html>`
  return { subject, text, html }
}

async function sendInviteEmail(input: {
  workspaceId: string
  to: string
  workspaceName: string
  inviterName: string
  role: InviteRole
  url: string
  expiresAt: number
}): Promise<boolean> {
  const { subject, text, html } = inviteEmailCopy(input)
  const apiKey = env.RESEND_API_KEY?.trim()
  const from = env.EMAIL_FROM?.trim()
  if (apiKey && from) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({ from, to: [input.to], subject, html, text }),
        signal: AbortSignal.timeout(10_000),
      })
      if (response.ok) return true
    } catch {
      // Fall through to Composio Gmail when Resend is unavailable.
    }
  }
  const composio = await sendComposioGmail(env, input.workspaceId, { to: input.to, subject, text })
  return composio.ok
}

type TeamContext = {
  request: Request
  session: SessionContext
  workspace: WorkspaceRow
  plan: PlanTier
  limits: Limits
  role: MemberRole
  canManage: boolean
  now: number
}

async function withTeam(request: Request, handler: (ctx: TeamContext) => Promise<Response> | Response): Promise<Response> {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD' && !isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
    const now = Date.now()
    const plan = effectivePlan(session.workspace, now)
    const role = normalizeMemberRole(session.role)
    return await handler({
      request,
      session,
      workspace: session.workspace,
      plan,
      limits: limitsForPlan(plan),
      role,
      canManage: role === 'OWNER' || role === 'ADMIN',
      now,
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}

function requireManager(ctx: Pick<TeamContext, 'canManage'>) {
  if (!ctx.canManage) {
    throw new HttpError(403, 'forbidden', 'Only workspace owners and admins can manage team members.')
  }
}

async function loadMember(workspaceId: string, userId: string): Promise<MemberJoinRow | null> {
  return dbFirst<MemberJoinRow>(
    `SELECT m.user_id, m.role, m.created_at, u.name, u.email
     FROM workspace_members m
     JOIN users u ON u.id = m.user_id
     WHERE m.workspace_id = ? AND m.user_id = ?`,
    workspaceId,
    userId,
  )
}

// ---------------------------------------------------------------------------
// Team API (cookie auth, workspace scoped)
// ---------------------------------------------------------------------------

export async function listTeam(request: Request): Promise<Response> {
  return withTeam(request, async ({ session, canManage, plan, limits, role, now }) => {
    const memberRows = await dbAll<MemberJoinRow>(
      `SELECT m.user_id, m.role, m.created_at, u.name, u.email
       FROM workspace_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ?
       ORDER BY CASE UPPER(m.role) WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END, m.created_at ASC`,
      session.workspace.id,
    )
    const inviteRows = await dbAll<InviteRow>(
      'SELECT * FROM workspace_invites WHERE workspace_id = ? ORDER BY created_at DESC LIMIT 100',
      session.workspace.id,
    )
    return jsonResponse({
      members: memberRows.map((row) => toTeamMember(row, session.user.id)),
      invites: inviteRows.map((row) => toTeamInvite(row, now, canManage)),
      canManage,
      role,
      plan,
      limits,
    })
  })
}

const createInviteSchema = z.object({
  email: emailSchema,
  role: z.enum(['ADMIN', 'MEMBER']).optional(),
})

export async function createInvite(request: Request): Promise<Response> {
  return withTeam(request, async ({ session, workspace, plan, canManage, now }) => {
    if (plan !== 'PRO') {
      throw planLimit('Team members and a shared inbox are included in Pro. Upgrade to invite teammates.')
    }
    requireManager({ canManage })

    const body = parseWith(createInviteSchema, await readJson(request, 8 * 1024))
    const email = body.email.trim().toLowerCase()
    const role: InviteRole = normalizeInviteRole(body.role ?? 'MEMBER')

    const existingMember = await dbFirst<{ id: string }>(
      `SELECT u.id FROM workspace_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ? AND lower(u.email) = ?
       LIMIT 1`,
      workspace.id,
      email,
    )
    if (existingMember) {
      throw new HttpError(409, 'already_member', 'That person is already on your team.')
    }

    const token = randomToken(24)
    const expiresAt = now + INVITE_TTL_MS
    const pending = await dbFirst<InviteRow>(
      `SELECT * FROM workspace_invites
       WHERE workspace_id = ? AND lower(email) = ? AND accepted_at IS NULL AND revoked_at IS NULL AND expires_at > ?
       ORDER BY created_at DESC LIMIT 1`,
      workspace.id,
      email,
      now,
    )

    let inviteId: string
    if (pending) {
      inviteId = pending.id
      await dbRun(
        `UPDATE workspace_invites
         SET email = ?, role = ?, token = ?, invited_by = ?, created_at = ?, expires_at = ?
         WHERE id = ?`,
        email,
        role,
        token,
        session.user.id,
        now,
        expiresAt,
        inviteId,
      )
    } else {
      inviteId = randomId('inv')
      await dbRun(
        `INSERT INTO workspace_invites (id, workspace_id, email, role, token, invited_by, created_at, expires_at, accepted_at, revoked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL)`,
        inviteId,
        workspace.id,
        email,
        role,
        token,
        session.user.id,
        now,
        expiresAt,
      )
    }

    const inviteUrl = inviteUrlFor(token)
    let emailSent = false
    try {
      emailSent = await sendInviteEmail({
        workspaceId: workspace.id,
        to: email,
        workspaceName: workspace.name,
        inviterName: session.user.name,
        role,
        url: inviteUrl,
        expiresAt,
      })
    } catch {
      emailSent = false
    }

    return jsonResponse(
      {
        invite: {
          id: inviteId,
          email,
          role,
          status: 'pending' as InviteStatus,
          createdAt: now,
          expiresAt,
          inviteUrl,
          emailSent,
        },
      },
      201,
    )
  })
}

export async function revokeInvite(request: Request, inviteId: string): Promise<Response> {
  return withTeam(request, async ({ workspace, canManage, now }) => {
    requireManager({ canManage })
    const row = await dbFirst<InviteRow>(
      'SELECT * FROM workspace_invites WHERE id = ? AND workspace_id = ?',
      inviteId,
      workspace.id,
    )
    if (!row) throw new HttpError(404, 'not_found', 'Invite not found.')
    if (row.accepted_at !== null) {
      throw new HttpError(409, 'invite_accepted', 'That invite was already accepted. Remove the member instead.')
    }
    if (row.revoked_at === null) {
      await dbRun('UPDATE workspace_invites SET revoked_at = ? WHERE id = ? AND workspace_id = ?', now, inviteId, workspace.id)
      row.revoked_at = now
    }
    return jsonResponse({ ok: true, invite: toTeamInvite(row, now, false) })
  })
}

const changeRoleSchema = z.object({
  role: z.enum(['ADMIN', 'MEMBER']),
})

export async function changeMemberRole(request: Request, memberId: string): Promise<Response> {
  return withTeam(request, async ({ session, workspace, canManage }) => {
    requireManager({ canManage })
    const body = parseWith(changeRoleSchema, await readJson(request, 8 * 1024))
    const target = await loadMember(workspace.id, memberId)
    if (!target) throw new HttpError(404, 'not_found', 'Team member not found.')
    if (normalizeMemberRole(target.role) === 'OWNER') {
      throw new HttpError(403, 'owner_protected', 'The workspace owner role cannot be changed.')
    }
    const nextRole: InviteRole = normalizeInviteRole(body.role)
    if (normalizeMemberRole(target.role) !== nextRole) {
      await dbRun(
        'UPDATE workspace_members SET role = ? WHERE workspace_id = ? AND user_id = ?',
        nextRole,
        workspace.id,
        memberId,
      )
      target.role = nextRole
    }
    return jsonResponse({ member: toTeamMember(target, session.user.id) })
  })
}

export async function removeMember(request: Request, memberId: string): Promise<Response> {
  return withTeam(request, async ({ workspace, canManage }) => {
    requireManager({ canManage })
    const target = await loadMember(workspace.id, memberId)
    if (!target) throw new HttpError(404, 'not_found', 'Team member not found.')
    if (normalizeMemberRole(target.role) === 'OWNER') {
      throw new HttpError(403, 'owner_protected', 'The workspace owner cannot be removed.')
    }
    await env.DB.batch([
      env.DB.prepare('DELETE FROM workspace_members WHERE workspace_id = ? AND user_id = ?').bind(workspace.id, memberId),
      env.DB.prepare('UPDATE sessions SET active_workspace_id = NULL WHERE user_id = ? AND active_workspace_id = ?').bind(
        memberId,
        workspace.id,
      ),
    ])
    return jsonResponse({ ok: true })
  })
}

// ---------------------------------------------------------------------------
// Public invite lookup + accept
// ---------------------------------------------------------------------------

async function loadInviteByToken(token: string): Promise<InviteJoinedRow | null> {
  return dbFirst<InviteJoinedRow>(
    `SELECT i.*, w.name AS workspace_name, u.name AS inviter_name
     FROM workspace_invites i
     JOIN workspaces w ON w.id = i.workspace_id
     LEFT JOIN users u ON u.id = i.invited_by
     WHERE i.token = ?`,
    token,
  )
}

export async function getPublicInvite(request: Request, token: string): Promise<Response> {
  try {
    const trimmed = (token ?? '').trim()
    if (!trimmed || trimmed.length > 200) {
      throw new HttpError(404, 'invite_not_found', 'This invite link is not valid.')
    }
    const row = await loadInviteByToken(trimmed)
    if (!row) throw new HttpError(404, 'invite_not_found', 'This invite link is not valid.')
    const now = Date.now()
    const session = await getSession(request)
    return jsonResponse({
      invite: {
        workspaceName: row.workspace_name,
        email: row.email,
        role: normalizeInviteRole(row.role),
        inviterName: row.inviter_name ?? null,
        expired: row.expires_at <= now,
        accepted: row.accepted_at !== null,
        revoked: row.revoked_at !== null,
        expiresAt: row.expires_at,
      },
      requiresAuth: !session,
      signedInEmail: session?.user.email ?? null,
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function acceptInvite(request: Request, token: string): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
    const now = Date.now()
    const trimmed = (token ?? '').trim()
    const row = trimmed ? await loadInviteByToken(trimmed) : null
    if (!row) throw new HttpError(404, 'invite_not_found', 'This invite link is not valid.')
    if (row.revoked_at !== null) {
      throw new HttpError(410, 'invite_revoked', 'This invite was revoked. Ask for a new one.')
    }
    if (row.accepted_at !== null) {
      throw new HttpError(409, 'invite_accepted', 'This invite has already been accepted.')
    }
    if (row.expires_at <= now) {
      throw new HttpError(410, 'invite_expired', 'This invite has expired. Ask for a new one.')
    }
    if (session.user.email.trim().toLowerCase() !== row.email.trim().toLowerCase()) {
      throw new HttpError(
        403,
        'email_mismatch',
        `This invite was sent to ${row.email}. Sign in with that email to accept it.`,
      )
    }

    const existing = await dbFirst<{ role: string }>(
      'SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ?',
      row.workspace_id,
      session.user.id,
    )
    const role: MemberRole = existing ? normalizeMemberRole(existing.role) : normalizeInviteRole(row.role)

    await env.DB.batch([
      env.DB.prepare('INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(
        row.workspace_id,
        session.user.id,
        role,
        now,
      ),
      env.DB.prepare('UPDATE workspace_invites SET accepted_at = ? WHERE id = ? AND accepted_at IS NULL').bind(now, row.id),
      env.DB.prepare('UPDATE sessions SET active_workspace_id = ? WHERE token_hash = ?').bind(
        row.workspace_id,
        session.tokenHash,
      ),
    ])

    return jsonResponse({
      workspaceId: row.workspace_id,
      workspaceName: row.workspace_name,
      role,
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}
