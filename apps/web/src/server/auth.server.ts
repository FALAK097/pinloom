import { z } from 'zod'

import { authenticateAgentToken, hasBearerAuth, tokenHasScope } from './agent-auth.server'
import {
  DUMMY_PASSWORD_HASH,
  base64ToBytes,
  bytesToBase64Url,
  hashPassword,
  hmacSha256Base64Url,
  randomHex,
  randomId,
  randomToken,
  sha256Base64Url,
  sha256Hex,
  timingSafeEqualStrings,
  verifyPassword,
} from './crypto.server'
import { dbAll, dbFirst, dbRun, isUniqueConstraintError, type UserRow, type WorkspaceRow } from './db.server'
import {
  inviteAcceptedEmail,
  loginOtpEmail,
  otpVerificationEmail,
  passwordChangedEmail,
  passwordResetEmail,
  welcomeEmail,
} from './email-templates.server'
import { emailTransportStatus, sendPlatformEmail } from './email.server'
import {
  REFUND_POLICY_DAYS,
  effectivePlan,
  getUsage,
  isPlanActive,
  limitsForPlan,
  resolveWorkspaceAccess,
  type Limits,
  type PlanTier,
  type Usage,
  type WorkspaceAccess,
} from './entitlements.server'
import { env, getAppUrl, isSelfHosted } from './env.server'
import {
  HttpError,
  createRateLimiter,
  isRequestSecure,
  isSameOrigin,
  jsonResponse,
  parseCookies,
  parseWith,
  readJson,
  serializeCookie,
  toErrorResponse,
} from './http.server'
import { OTP_TTL_MINUTES, issueOtp, verifyOtp } from './otp.server'

const DAY_MS = 86_400_000
const allowSignup = createRateLimiter(15 * 60_000, 10)
const allowOtpRequest = createRateLimiter(15 * 60_000, 10)
const allowOtpVerify = createRateLimiter(10 * 60_000, 20)
const allowReset = createRateLimiter(15 * 60_000, 10)

const SESSION_COOKIE = 'pinloom_session'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const OAUTH_COOKIE = 'pinloom_oauth_state'
const OAUTH_TTL_MS = 10 * 60 * 1000
const OAUTH_ONLY_PASSWORD_SENTINEL = 'oauth$google'
const utf8Encoder = new TextEncoder()
const utf8Decoder = new TextDecoder()

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Enter a valid email address.')
  .max(254, 'Email must be 254 characters or fewer.')
  .refine((value) => EMAIL_RE.test(value), 'Enter a valid email address.')

const nameSchema = z.string().trim().min(1, 'Enter your name.').max(80, 'Name must be 80 characters or fewer.')
const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(200, 'Password must be 200 characters or fewer.')

const signupSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  inviteToken: z.string().trim().max(200).optional(),
})

const switchWorkspaceSchema = z.object({
  workspaceId: z.string().trim().min(1, 'workspaceId is required.').max(80, 'workspaceId is too long.'),
})

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.').max(200, 'Password must be 200 characters or fewer.'),
})

const verifyOtpSchema = z.object({
  email: emailSchema,
  code: z.string().trim().min(6, 'Enter the 6-digit code.').max(12, 'Enter the 6-digit code.'),
  purpose: z.enum(['signup_verify', 'login_otp']).default('signup_verify'),
  inviteToken: z.string().trim().max(200).optional(),
})

const emailOnlySchema = z.object({
  email: emailSchema,
  purpose: z.enum(['signup_verify', 'login_otp']).optional(),
})

const resetPasswordSchema = z.object({
  email: emailSchema,
  code: z.string().trim().min(6, 'Enter the 6-digit code.').max(12, 'Enter the 6-digit code.'),
  password: passwordSchema,
})

type AuthMethods = {
  password: boolean
  google: boolean
}

export type SessionUser = {
  id: string
  name: string
  email: string
  emailVerified?: boolean
  authMethods?: AuthMethods
}

export type SessionContext = {
  user: SessionUser
  workspace: WorkspaceRow
  role: string
  tokenHash: string
  scopes?: string[] | null
}

type WorkspaceSummary = {
  id: string
  name: string
  plan: PlanTier
  role: string
}

export type MePayload = {
  isSelfHosted: boolean
  user: SessionUser
  onboardingCompleted: boolean
  access: WorkspaceAccess
  workspace: {
    id: string
    name: string
    plan: PlanTier
    subscription: {
      status: string | null
      currentPeriodEnd: number | null
      cancelAtPeriodEnd: boolean
      firstPaidAt: number | null
      lastPaymentAt: number | null
      refundEligibleUntil: number | null
    }
  }
  usage: Usage
  limits: Limits
  workspaces: WorkspaceSummary[]
}

type SessionJoinRow = {
  s_token_hash: string
  s_active_workspace_id: string | null
  s_expires_at: number
  u_id: string
  u_name: string
  u_email: string
  m_role: string
  w_id: string
  w_name: string
  w_slug: string | null
  w_plan: string
  w_brand_color: string | null
  w_logo_url: string | null
  w_dodo_customer_id: string | null
  w_dodo_subscription_id: string | null
  w_dodo_product_id: string | null
  w_subscription_status: string | null
  w_current_period_end: number | null
  w_cancel_at_period_end: number
  w_past_due_ends_at: number | null
  w_last_event_at: number | null
  w_first_paid_at: number | null
  w_last_payment_at: number | null
  w_created_at: number
}

function workspaceFromJoin(row: SessionJoinRow): WorkspaceRow {
  return {
    id: row.w_id,
    name: row.w_name,
    slug: row.w_slug,
    plan: row.w_plan,
    brand_color: row.w_brand_color,
    logo_url: row.w_logo_url,
    dodo_customer_id: row.w_dodo_customer_id,
    dodo_subscription_id: row.w_dodo_subscription_id,
    dodo_product_id: row.w_dodo_product_id,
    subscription_status: row.w_subscription_status,
    current_period_end: row.w_current_period_end,
    cancel_at_period_end: row.w_cancel_at_period_end,
    past_due_ends_at: row.w_past_due_ends_at,
    last_event_at: row.w_last_event_at,
    first_paid_at: row.w_first_paid_at ?? null,
    last_payment_at: row.w_last_payment_at ?? null,
    created_at: row.w_created_at,
  }
}

function studioNameFor(name: string): string {
  const suffix = "'s studio"
  const base = name.trim() || 'Studio'
  const full = `${base}${suffix}`
  if (full.length <= 80) return full
  return `${base.slice(0, 80 - suffix.length).trimEnd()}${suffix}`
}

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug || 'studio'
}

function sessionCookie(request: Request, token: string, maxAgeSeconds: number): string {
  return serializeCookie(SESSION_COOKIE, token, {
    maxAge: maxAgeSeconds,
    expires: new Date(Date.now() + maxAgeSeconds * 1000),
    httpOnly: true,
    sameSite: 'Lax',
    secure: isRequestSecure(request, getAppUrl()),
    path: '/',
  })
}

function withSessionCookie(response: Response, request: Request, token: string): Response {
  response.headers.append('Set-Cookie', sessionCookie(request, token, Math.floor(SESSION_TTL_MS / 1000)))
  return response
}

function withClearedSessionCookie(response: Response, request: Request): Response {
  response.headers.append('Set-Cookie', sessionCookie(request, '', 0))
  return response
}

type MembershipWorkspaceRow = {
  w_id: string
  w_name: string
  w_plan: string
  w_subscription_status: string | null
  w_current_period_end: number | null
  w_cancel_at_period_end: number
  w_past_due_ends_at: number | null
  m_role: string
}

async function loadWorkspaceSummaries(userId: string, now: number): Promise<WorkspaceSummary[]> {
  const rows = await dbAll<MembershipWorkspaceRow>(
    `SELECT
       w.id AS w_id,
       w.name AS w_name,
       w.plan AS w_plan,
       w.subscription_status AS w_subscription_status,
       w.current_period_end AS w_current_period_end,
       w.cancel_at_period_end AS w_cancel_at_period_end,
       w.past_due_ends_at AS w_past_due_ends_at,
       m.role AS m_role
     FROM workspace_members m
     JOIN workspaces w ON w.id = m.workspace_id
     WHERE m.user_id = ?
     ORDER BY m.created_at ASC`,
    userId,
  )
  return rows.map((row) => ({
    id: row.w_id,
    name: row.w_name,
    plan: effectivePlan(
      {
        plan: row.w_plan,
        subscription_status: row.w_subscription_status,
        current_period_end: row.w_current_period_end,
        cancel_at_period_end: row.w_cancel_at_period_end,
        past_due_ends_at: row.w_past_due_ends_at,
      },
      now,
    ),
    role: (row.m_role || 'MEMBER').toUpperCase(),
  }))
}

function getAuthBaseUrl(request: Request): string {
  try {
    const url = new URL(request.url)
    if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      return url.origin
    }
  } catch {
    // Fall back to configured app URL.
  }
  return getAppUrl()
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  return base64ToBytes(padded)
}

function authErrorRedirect(
  base: string,
  mode: 'login' | 'signup',
  code: string,
  extra?: { invite?: string; plan?: 'pro'; interval?: 'lifetime' | 'monthly' },
): string {
  const params = new URLSearchParams()
  params.set('oauth_error', code)
  if (extra?.invite) params.set('invite', extra.invite)
  if (extra?.plan) params.set('plan', extra.plan)
  if (extra?.interval) params.set('interval', extra.interval)
  return `${base}/${mode === 'signup' ? 'signup' : 'login'}?${params.toString()}`
}

function oauthStateCookie(request: Request, value: string, maxAgeSeconds: number): string {
  return serializeCookie(OAUTH_COOKIE, value, {
    maxAge: maxAgeSeconds,
    expires: new Date(Date.now() + maxAgeSeconds * 1000),
    httpOnly: true,
    sameSite: 'Lax',
    secure: isRequestSecure(request, getAuthBaseUrl(request)),
    path: '/api/auth/google',
  })
}

async function loadAuthMethods(userId: string): Promise<AuthMethods> {
  let password = true
  let google = false
  try {
    const userRow = await dbFirst<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = ?', userId)
    if (userRow) {
      password = userRow.password_hash !== OAUTH_ONLY_PASSWORD_SENTINEL
    }
  } catch {
    // Keep conservative default.
  }
  try {
    const oauthRow = await dbFirst<{ provider: string }>(
      "SELECT provider FROM oauth_accounts WHERE user_id = ? AND provider = 'google' LIMIT 1",
      userId,
    )
    google = Boolean(oauthRow)
  } catch {
    // Local DB may not have run 0005_google_oauth.sql yet.
  }
  return { password, google }
}

export async function buildMePayload(user: SessionUser, workspace: WorkspaceRow, now: number = Date.now()): Promise<MePayload> {
  const plan = effectivePlan(workspace, now)
  const access = resolveWorkspaceAccess(workspace, now)
  const selfHosted = isSelfHosted()
  const [usage, workspaces, authMethods, userRow, onboardingRow] = await Promise.all([
    getUsage(workspace.id, now),
    loadWorkspaceSummaries(user.id, now),
    loadAuthMethods(user.id),
    dbFirst<{ email_verified_at: number | null }>('SELECT email_verified_at FROM users WHERE id = ?', user.id).catch(
      () => null,
    ),
    dbFirst<{ completed_at: number | null }>(
      'SELECT completed_at FROM workspace_onboarding WHERE workspace_id = ?',
      workspace.id,
    ).catch(() => null),
  ])
  const lastPaymentAt = workspace.last_payment_at ?? null
  const refundEligibleUntil =
    lastPaymentAt && lastPaymentAt + REFUND_POLICY_DAYS * DAY_MS > now
      ? lastPaymentAt + REFUND_POLICY_DAYS * DAY_MS
      : null
  return {
    isSelfHosted: selfHosted,
    onboardingCompleted: Boolean(onboardingRow?.completed_at),
    access,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: Boolean(userRow?.email_verified_at ?? user.emailVerified),
      authMethods,
    },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      plan,
      subscription: {
        status: workspace.subscription_status ?? null,
        currentPeriodEnd: workspace.current_period_end ?? null,
        cancelAtPeriodEnd: Boolean(workspace.cancel_at_period_end),
        firstPaidAt: workspace.first_paid_at ?? null,
        lastPaymentAt,
        refundEligibleUntil,
      },
    },
    usage,
    limits: limitsForPlan(plan),
    workspaces,
  }
}

export async function getSession(request: Request): Promise<SessionContext | null> {
  const token = parseCookies(request.headers.get('cookie'))[SESSION_COOKIE]
  if (!token || token.length < 20 || token.length > 200) return null
  const tokenHash = await sha256Hex(token)
  const row = await dbFirst<SessionJoinRow>(
    `SELECT
       s.token_hash AS s_token_hash,
       s.active_workspace_id AS s_active_workspace_id,
       s.expires_at AS s_expires_at,
       u.id AS u_id,
       u.name AS u_name,
       u.email AS u_email,
       m.role AS m_role,
       w.id AS w_id,
       w.name AS w_name,
       w.slug AS w_slug,
       w.plan AS w_plan,
       w.brand_color AS w_brand_color,
       w.logo_url AS w_logo_url,
       w.dodo_customer_id AS w_dodo_customer_id,
       w.dodo_subscription_id AS w_dodo_subscription_id,
       w.dodo_product_id AS w_dodo_product_id,
       w.subscription_status AS w_subscription_status,
       w.current_period_end AS w_current_period_end,
       w.cancel_at_period_end AS w_cancel_at_period_end,
       w.past_due_ends_at AS w_past_due_ends_at,
       w.last_event_at AS w_last_event_at,
       w.first_paid_at AS w_first_paid_at,
       w.last_payment_at AS w_last_payment_at,
       w.created_at AS w_created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     JOIN workspace_members m ON m.user_id = u.id
     JOIN workspaces w ON w.id = m.workspace_id
     WHERE s.token_hash = ?
     ORDER BY CASE WHEN m.workspace_id = s.active_workspace_id THEN 0 ELSE 1 END, m.created_at ASC
     LIMIT 1`,
    tokenHash,
  )
  if (!row) return null
  if (row.s_expires_at <= Date.now()) {
    await dbRun('DELETE FROM sessions WHERE token_hash = ?', tokenHash)
    return null
  }
  return {
    user: { id: row.u_id, name: row.u_name, email: row.u_email },
    workspace: workspaceFromJoin(row),
    role: row.m_role,
    tokenHash: row.s_token_hash,
  }
}

export async function requireSession(request: Request): Promise<SessionContext> {
  const session = await getSession(request)
  if (session) return session
  if (hasBearerAuth(request)) {
    // Agent-first: a workspace-scoped `plm_*` bearer token can call every
    // authenticated app API route as the workspace owner, but only while the
    // workspace has an active paid entitlement.
    const result = await authenticateAgentToken(request, Date.now(), { requireActivePlan: true })
    if (!result.ok) {
      throw new HttpError(result.status, result.code, result.message, result.upgrade ? { upgrade: true } : undefined)
    }
    const scopes = result.auth.scopes
    if (scopes !== null) {
      const method = request.method.toUpperCase()
      const path = new URL(request.url).pathname
      let required = 'read'
      if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
        if (method === 'DELETE') {
          if (
            path.startsWith('/api/app/projects/') ||
            path.startsWith('/api/app/integrations/') ||
            path.startsWith('/api/app/team/members/') ||
            path.startsWith('/api/app/team/invites/')
          ) {
            required = 'destructive'
          } else {
            required = 'admin'
          }
        } else if (path.startsWith('/api/app/notes') && path.endsWith('/messages')) {
          required = 'client:reply'
        } else if (path.startsWith('/api/app/notes')) {
          required = 'notes:write'
        } else {
          required = 'admin'
        }
      }
      if (!tokenHasScope(scopes, required)) {
        throw new HttpError(
          403,
          'insufficient_scope',
          `This token is missing the ${required} scope needed for this request. Reconnect the client and grant the scope.`,
        )
      }
    }
    return {
      user: result.auth.user,
      workspace: result.auth.workspace,
      role: result.auth.role,
      tokenHash: `agent-token:${result.auth.tokenId}`,
      scopes,
    }
  }
  throw new HttpError(401, 'unauthorized', 'Sign in to continue.')
}

// Cookie-session only. Used by endpoints that must never be callable with a
// workspace API bearer token (onboarding, token management, billing, settings).
export async function requireCookieSession(request: Request): Promise<SessionContext> {
  if (hasBearerAuth(request)) {
    throw new HttpError(
      403,
      'bearer_not_allowed',
      'This endpoint requires a browser session and cannot be used with an API token.',
    )
  }
  const session = await getSession(request)
  if (!session) throw new HttpError(401, 'unauthorized', 'Sign in to continue.')
  return session
}

type SignupInviteRow = {
  id: string
  workspace_id: string
  email: string
  role: string
  expires_at: number
  accepted_at: number | null
  revoked_at: number | null
}

async function loadUsableInviteForSignup(
  token: string,
  email: string,
  now: number,
): Promise<{ id: string; role: string; workspace: WorkspaceRow } | null> {
  const invite = await dbFirst<SignupInviteRow>(
    'SELECT id, workspace_id, email, role, expires_at, accepted_at, revoked_at FROM workspace_invites WHERE token = ?',
    token,
  )
  if (!invite || invite.accepted_at !== null || invite.revoked_at !== null || invite.expires_at <= now) return null
  if (invite.email.trim().toLowerCase() !== email.trim().toLowerCase()) return null
  const workspace = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', invite.workspace_id)
  if (!workspace) return null
  return { id: invite.id, role: invite.role, workspace }
}

async function ensureWorkspaceForUser(
  user: SessionUser,
  now: number,
  inviteToken?: string | null,
): Promise<{ workspace: WorkspaceRow; inviteApplied: boolean; created: boolean }> {
  const existingMembership = await dbFirst<WorkspaceRow>(
    `SELECT w.* FROM workspaces w
     JOIN workspace_members m ON m.workspace_id = w.id
     WHERE m.user_id = ?
     ORDER BY m.created_at ASC
     LIMIT 1`,
    user.id,
  )

  if (inviteToken) {
    const invite = await loadUsableInviteForSignup(inviteToken, user.email, now)
    if (invite) {
      const role = invite.role.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'MEMBER'
      await env.DB.batch([
        env.DB.prepare(
          'INSERT OR IGNORE INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)',
        ).bind(invite.workspace.id, user.id, role, now),
        env.DB.prepare('UPDATE workspace_invites SET accepted_at = ? WHERE id = ? AND accepted_at IS NULL').bind(
          now,
          invite.id,
        ),
      ])
      await notifyInviterAccepted(invite.id, invite.workspace.id, invite.workspace.name, user, role)
      return { workspace: invite.workspace, inviteApplied: true, created: false }
    }
  }

  if (existingMembership) {
    return { workspace: existingMembership, inviteApplied: false, created: false }
  }

  const workspaceId = randomId('ws')
  const workspaceName = studioNameFor(user.name)
  const baseSlug = slugify(user.name)
  const defaultPlan = isSelfHosted() ? 'PRO' : 'NONE'

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const slug = `${baseSlug}-${randomHex(3)}`
    try {
      await env.DB.batch([
        env.DB.prepare(
          'INSERT INTO workspaces (id, name, slug, plan, cancel_at_period_end, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        ).bind(workspaceId, workspaceName, slug, defaultPlan, 0, now),
        env.DB.prepare('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(
          workspaceId,
          user.id,
          'OWNER',
          now,
        ),
      ])
      return {
        workspace: {
          id: workspaceId,
          name: workspaceName,
          slug,
          plan: defaultPlan,
          brand_color: null,
          logo_url: null,
          dodo_customer_id: null,
          dodo_subscription_id: null,
          dodo_product_id: null,
          subscription_status: null,
          current_period_end: null,
          cancel_at_period_end: 0,
          past_due_ends_at: null,
          last_event_at: null,
          first_paid_at: null,
          last_payment_at: null,
          created_at: now,
        },
        inviteApplied: false,
        created: true,
      }
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error
      const message = error instanceof Error ? error.message : String(error)
      if (/workspaces\.slug/i.test(message) && attempt < 4) continue
      throw error
    }
  }
  throw new Error('Could not allocate a unique workspace slug.')
}

async function notifyInviterAccepted(
  inviteId: string,
  workspaceId: string,
  workspaceName: string,
  member: SessionUser,
  role: string,
): Promise<void> {
  try {
    const inviteRow = await dbFirst<{ invited_by: string | null }>(
      'SELECT invited_by FROM workspace_invites WHERE id = ?',
      inviteId,
    )
    const notifyTarget = inviteRow?.invited_by
      ? await dbFirst<{ id: string; name: string; email: string }>(
          'SELECT id, name, email FROM users WHERE id = ?',
          inviteRow.invited_by,
        )
      : await dbFirst<{ id: string; name: string; email: string }>(
          `SELECT u.id, u.name, u.email FROM workspace_members m
           JOIN users u ON u.id = m.user_id
           WHERE m.workspace_id = ? AND UPPER(m.role) = 'OWNER'
           LIMIT 1`,
          workspaceId,
        )
    if (!notifyTarget) return
    const content = inviteAcceptedEmail({
      inviterName: notifyTarget.name,
      memberName: member.name,
      memberEmail: member.email,
      workspaceName,
      role,
      appUrl: getAppUrl(),
    })
    await sendPlatformEmail(env, {
      to: notifyTarget.email,
      subject: content.subject,
      html: content.html,
      text: content.text,
      template: 'invite_accepted',
      userId: notifyTarget.id,
      workspaceId,
      idempotencyKey: `invite_accepted:${inviteId}`,
    })
  } catch {
    // Non-fatal notification failure.
  }
}

async function sendWelcomeOnce(user: SessionUser, workspace: WorkspaceRow, now: number): Promise<void> {
  try {
    const plan = effectivePlan(workspace, now)
    const content = welcomeEmail({
      name: user.name,
      workspaceName: workspace.name,
      appUrl: getAppUrl(),
      isSelfHosted: isSelfHosted(),
      hasActivePlan: isPlanActive(plan),
    })
    await sendPlatformEmail(env, {
      to: user.email,
      subject: content.subject,
      html: content.html,
      text: content.text,
      template: 'welcome',
      userId: user.id,
      workspaceId: workspace.id,
      idempotencyKey: `welcome:${user.id}`,
    })
  } catch {
    // Non-fatal email failure.
  }
}

export async function handleSignup(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowSignup(`signup:${ip}`)) {
      throw new HttpError(429, 'rate_limited', 'Too many signup attempts. Try again in a few minutes.')
    }
    const body = parseWith(signupSchema, await readJson(request, 8 * 1024))
    const now = Date.now()
    const passwordHash = await hashPassword(body.password)

    const existing = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    let userId: string

    if (existing) {
      if (existing.email_verified_at !== null && existing.email_verified_at !== undefined) {
        throw new HttpError(409, 'email_taken', 'An account with this email already exists. Try signing in.')
      }
      // Update unverified draft account so a retry with the right password proceeds smoothly.
      userId = existing.id
      await dbRun('UPDATE users SET name = ?, password_hash = ? WHERE id = ?', body.name, passwordHash, userId)
    } else {
      userId = randomId('usr')
      await dbRun(
        'INSERT INTO users (id, email, name, password_hash, email_verified_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)',
        userId,
        body.email,
        body.name,
        passwordHash,
        now,
      )
    }

    const otp = await issueOtp(env, {
      email: body.email,
      userId,
      purpose: 'signup_verify',
      now,
      bypassCooldown: !existing,
    })
    if (!otp.ok) {
      throw new HttpError(429, 'rate_limited', `Wait ${otp.retryAfterSeconds}s before requesting a new code.`)
    }

    const emailContent = otpVerificationEmail({
      name: body.name,
      code: otp.code,
      expiresMinutes: OTP_TTL_MINUTES,
    })
    const sendResult = await sendPlatformEmail(env, {
      to: body.email,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
      template: 'otp_verification',
      userId,
    })
    if (!sendResult.ok) {
      throw new HttpError(
        503,
        'email_unavailable',
        'We could not send your verification code right now. Please try again in a moment.',
      )
    }

    return jsonResponse(
      {
        status: 'verification_required',
        email: body.email,
        expiresInSeconds: OTP_TTL_MINUTES * 60,
      },
      201,
    )
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleVerifyOtp(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowOtpVerify(`verify:${ip}`)) {
      throw new HttpError(429, 'rate_limited', 'Too many verification attempts. Wait a few minutes and try again.')
    }
    const body = parseWith(verifyOtpSchema, await readJson(request, 8 * 1024))
    const now = Date.now()

    const result = await verifyOtp(env, {
      email: body.email,
      code: body.code,
      purpose: body.purpose,
      now,
    })
    if (!result.ok) {
      if (result.reason === 'expired') {
        throw new HttpError(400, 'otp_expired', 'That code expired. Request a new 6-digit code.')
      }
      if (result.reason === 'locked') {
        throw new HttpError(429, 'otp_locked', 'Too many incorrect codes. Request a new 6-digit code.')
      }
      const left = typeof result.attemptsRemaining === 'number' ? ` (${result.attemptsRemaining} attempts left)` : ''
      throw new HttpError(400, 'invalid_otp', `That verification code is incorrect.${left}`)
    }

    const userRow = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    if (!userRow) {
      throw new HttpError(404, 'user_not_found', 'Account not found. Please sign up first.')
    }

    if (userRow.email_verified_at === null || userRow.email_verified_at === undefined) {
      await dbRun('UPDATE users SET email_verified_at = ? WHERE id = ?', now, userRow.id)
    }

    const user: SessionUser = { id: userRow.id, name: userRow.name, email: userRow.email, emailVerified: true }
    const { workspace, inviteApplied } = await ensureWorkspaceForUser(user, now, body.inviteToken?.trim() || null)
    const token = await createSessionForUser(user.id, workspace.id, now)

    await sendWelcomeOnce(user, workspace, now)

    const payload = await buildMePayload(user, workspace, now)
    return withSessionCookie(jsonResponse({ ...payload, verified: true, inviteApplied }), request, token)
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleResendOtp(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowOtpRequest(`resend:${ip}`)) {
      throw new HttpError(429, 'rate_limited', 'Too many code requests. Please wait a few minutes.')
    }
    const body = parseWith(emailOnlySchema, await readJson(request, 8 * 1024))
    const purpose = body.purpose ?? 'signup_verify'
    const now = Date.now()

    const user = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    if (user && (purpose !== 'signup_verify' || user.email_verified_at === null || user.email_verified_at === undefined)) {
      const otp = await issueOtp(env, { email: user.email, userId: user.id, purpose, now })
      if (!otp.ok) {
        throw new HttpError(429, 'rate_limited', `Wait ${otp.retryAfterSeconds}s before requesting another code.`)
      }
      const content =
        purpose === 'login_otp'
          ? loginOtpEmail({ name: user.name, code: otp.code, expiresMinutes: OTP_TTL_MINUTES })
          : otpVerificationEmail({ name: user.name, code: otp.code, expiresMinutes: OTP_TTL_MINUTES })
      await sendPlatformEmail(env, {
        to: user.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: purpose === 'login_otp' ? 'login_otp' : 'otp_verification',
        userId: user.id,
      })
    }

    return jsonResponse({ ok: true, cooldownSeconds: 45 })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleRequestLoginOtp(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowOtpRequest(`loginotp:${ip}`)) {
      throw new HttpError(429, 'rate_limited', 'Too many sign-in code requests. Please wait a few minutes.')
    }
    const body = parseWith(emailOnlySchema, await readJson(request, 8 * 1024))
    const now = Date.now()

    const user = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    if (user) {
      const otp = await issueOtp(env, { email: user.email, userId: user.id, purpose: 'login_otp', now })
      if (otp.ok) {
        const content = loginOtpEmail({ name: user.name, code: otp.code, expiresMinutes: OTP_TTL_MINUTES })
        await sendPlatformEmail(env, {
          to: user.email,
          subject: content.subject,
          html: content.html,
          text: content.text,
          template: 'login_otp',
          userId: user.id,
        })
      }
    }

    // Generic response prevents email enumeration.
    return jsonResponse({ ok: true, message: 'If an account exists for that email, we sent a 6-digit sign-in code.' })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleForgotPassword(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowReset(`forgot:${ip}`)) {
      throw new HttpError(429, 'rate_limited', 'Too many password reset requests. Wait a few minutes and try again.')
    }
    const body = parseWith(emailOnlySchema, await readJson(request, 8 * 1024))
    const now = Date.now()

    const user = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    if (user) {
      const otp = await issueOtp(env, { email: user.email, userId: user.id, purpose: 'password_reset', now })
      if (otp.ok) {
        const appUrl = getAppUrl()
        const resetUrl = `${appUrl}/forgot-password?email=${encodeURIComponent(user.email)}&code=${encodeURIComponent(otp.code)}`
        const content = passwordResetEmail({
          name: user.name,
          code: otp.code,
          resetUrl,
          expiresMinutes: OTP_TTL_MINUTES,
        })
        await sendPlatformEmail(env, {
          to: user.email,
          subject: content.subject,
          html: content.html,
          text: content.text,
          template: 'password_reset',
          userId: user.id,
        })
      }
    }

    return jsonResponse({
      ok: true,
      message: 'If an account matches that email, we sent a 6-digit password reset code.',
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleResetPassword(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowReset(`reset:${ip}`)) {
      throw new HttpError(429, 'rate_limited', 'Too many reset attempts. Wait a few minutes and try again.')
    }
    const body = parseWith(resetPasswordSchema, await readJson(request, 8 * 1024))
    const now = Date.now()

    const otpResult = await verifyOtp(env, {
      email: body.email,
      code: body.code,
      purpose: 'password_reset',
      now,
    })
    if (!otpResult.ok) {
      if (otpResult.reason === 'expired') {
        throw new HttpError(400, 'otp_expired', 'That reset code expired. Request a new code.')
      }
      if (otpResult.reason === 'locked') {
        throw new HttpError(429, 'otp_locked', 'Too many incorrect attempts. Request a new code.')
      }
      throw new HttpError(400, 'invalid_otp', 'That reset code is incorrect.')
    }

    const userRow = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    if (!userRow) {
      throw new HttpError(404, 'user_not_found', 'Account not found.')
    }

    const newHash = await hashPassword(body.password)
    await env.DB.batch([
      env.DB.prepare('UPDATE users SET password_hash = ?, email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?').bind(
        newHash,
        now,
        userRow.id,
      ),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userRow.id),
    ])

    const user: SessionUser = { id: userRow.id, name: userRow.name, email: userRow.email, emailVerified: true }
    const { workspace } = await ensureWorkspaceForUser(user, now)
    const token = await createSessionForUser(user.id, workspace.id, now)

    const changedEmail = passwordChangedEmail({ name: user.name, appUrl: getAppUrl() })
    await sendPlatformEmail(env, {
      to: user.email,
      subject: changedEmail.subject,
      html: changedEmail.html,
      text: changedEmail.text,
      template: 'password_changed',
      userId: user.id,
      workspaceId: workspace.id,
    }).catch(() => {})

    const payload = await buildMePayload(user, workspace, now)
    return withSessionCookie(jsonResponse({ ...payload, ok: true }), request, token)
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleAuthProviders(): Promise<Response> {
  return jsonResponse({
    google: Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim()),
    emailOtp: true,
    emailDelivery: emailTransportStatus(env),
    isSelfHosted: isSelfHosted(env),
  })
}

export async function handleLogin(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const body = parseWith(loginSchema, await readJson(request, 8 * 1024))

    const user = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', body.email)
    const passwordOk = await verifyPassword(body.password, user?.password_hash ?? DUMMY_PASSWORD_HASH)
    if (user && user.password_hash === OAUTH_ONLY_PASSWORD_SENTINEL) {
      throw new HttpError(
        401,
        'google_only',
        'This account uses Google sign-in. Click Continue with Google above, or sign in with a one-time email code.',
      )
    }
    if (!user || !passwordOk) {
      throw new HttpError(401, 'invalid_credentials', 'Email or password is incorrect.')
    }

    const now = Date.now()
    if (user.email_verified_at === null || user.email_verified_at === undefined) {
      const otp = await issueOtp(env, {
        email: user.email,
        userId: user.id,
        purpose: 'signup_verify',
        now,
        bypassCooldown: true,
      })
      if (otp.ok) {
        const content = otpVerificationEmail({
          name: user.name,
          code: otp.code,
          expiresMinutes: OTP_TTL_MINUTES,
        })
        await sendPlatformEmail(env, {
          to: user.email,
          subject: content.subject,
          html: content.html,
          text: content.text,
          template: 'otp_verification',
          userId: user.id,
        })
      }
      throw new HttpError(
        403,
        'email_unverified',
        'Verify your email address first. We sent a fresh 6-digit code to your inbox.',
        { email: user.email },
      )
    }

    const sessionUser: SessionUser = { id: user.id, name: user.name, email: user.email, emailVerified: true }
    const { workspace } = await ensureWorkspaceForUser(sessionUser, now)
    const token = await createSessionForUser(user.id, workspace.id, now)

    const payload = await buildMePayload(sessionUser, workspace, now)
    return withSessionCookie(jsonResponse(payload), request, token)
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleLogout(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const token = parseCookies(request.headers.get('cookie'))[SESSION_COOKIE]
    if (token) {
      await dbRun('DELETE FROM sessions WHERE token_hash = ?', await sha256Hex(token))
    }
    return withClearedSessionCookie(jsonResponse({ ok: true }), request)
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleMe(request: Request): Promise<Response> {
  try {
    const session = await requireSession(request)
    const payload = await buildMePayload(session.user, session.workspace)
    return jsonResponse(payload)
  } catch (error) {
    return toErrorResponse(error)
  }
}

export async function handleSwitchWorkspace(request: Request): Promise<Response> {
  try {
    if (!hasBearerAuth(request) && !isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
    if (session.tokenHash.startsWith('agent-token:')) {
      throw new HttpError(
        403,
        'token_workspace_fixed',
        'API tokens are bound to a single workspace. Use a token from another workspace to act there.',
      )
    }
    const body = parseWith(switchWorkspaceSchema, await readJson(request, 8 * 1024))

    const member = await dbFirst<{ role: string }>(
      'SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ?',
      body.workspaceId,
      session.user.id,
    )
    if (!member) {
      throw new HttpError(403, 'not_member', 'You do not have access to that workspace.')
    }
    const workspace = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ?', body.workspaceId)
    if (!workspace) {
      throw new HttpError(404, 'not_found', 'Workspace not found.')
    }

    await dbRun('UPDATE sessions SET active_workspace_id = ? WHERE token_hash = ?', workspace.id, session.tokenHash)
    const payload = await buildMePayload(session.user, workspace)
    return jsonResponse(payload)
  } catch (error) {
    return toErrorResponse(error)
  }
}

// ---------------------------------------------------------------------------
// Google OAuth (Authorization Code + PKCE S256)
// ---------------------------------------------------------------------------

type OAuthStatePayload = {
  state: string
  codeVerifier: string
  mode: 'login' | 'signup'
  invite?: string
  next?: string
  plan?: 'pro'
  interval?: 'lifetime' | 'monthly'
  createdAt: number
}

function safeNextPath(raw: string | null | undefined): string | undefined {
  const value = (raw ?? '').trim()
  if (!value || value.length > 2000) return undefined
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return undefined
  return value
}

function redirectResponse(location: string, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store',
  })
  for (const cookie of cookies) {
    headers.append('Set-Cookie', cookie)
  }
  return new Response(null, { status: 302, headers })
}

export async function handleGoogleStart(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const base = getAuthBaseUrl(request)
  const mode: 'login' | 'signup' = url.searchParams.get('mode') === 'signup' ? 'signup' : 'login'
  const rawInvite = url.searchParams.get('invite')?.trim() || ''
  const invite = rawInvite && rawInvite.length <= 200 ? rawInvite : undefined
  const next = safeNextPath(url.searchParams.get('next'))
  const rawPlan = url.searchParams.get('plan')?.toLowerCase() || ''
  const plan = rawPlan === 'pro' || rawPlan === 'studio' || rawPlan === 'agency' ? ('pro' as const) : undefined
  const rawInterval = url.searchParams.get('interval')
  const interval = rawInterval === 'lifetime' || rawInterval === 'monthly' ? rawInterval : undefined

  const clientId = env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    return redirectResponse(authErrorRedirect(base, mode, 'not_configured', { invite, plan, interval }))
  }

  const state = randomToken(24)
  const codeVerifier = randomToken(32)
  const codeChallenge = await sha256Base64Url(codeVerifier)

  const statePayload: OAuthStatePayload = {
    state,
    codeVerifier,
    mode,
    ...(invite ? { invite } : {}),
    ...(next ? { next } : {}),
    ...(plan ? { plan } : {}),
    ...(interval ? { interval } : {}),
    createdAt: Date.now(),
  }
  const encodedPayload = bytesToBase64Url(utf8Encoder.encode(JSON.stringify(statePayload)))
  const signature = await hmacSha256Base64Url(clientSecret, encodedPayload)
  const signedCookie = `${encodedPayload}.${signature}`

  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  googleAuthUrl.searchParams.set('client_id', clientId)
  googleAuthUrl.searchParams.set('redirect_uri', `${base}/api/auth/google/callback`)
  googleAuthUrl.searchParams.set('response_type', 'code')
  googleAuthUrl.searchParams.set('scope', 'openid email profile')
  googleAuthUrl.searchParams.set('state', state)
  googleAuthUrl.searchParams.set('code_challenge', codeChallenge)
  googleAuthUrl.searchParams.set('code_challenge_method', 'S256')
  googleAuthUrl.searchParams.set('prompt', 'select_account')

  return redirectResponse(googleAuthUrl.toString(), [
    oauthStateCookie(request, signedCookie, Math.floor(OAUTH_TTL_MS / 1000)),
  ])
}

async function createSessionForUser(userId: string, activeWorkspaceId: string | null, now: number): Promise<string> {
  const token = randomToken(32)
  const tokenHash = await sha256Hex(token)
  const expiresAt = now + SESSION_TTL_MS
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, active_workspace_id) VALUES (?, ?, ?, ?, ?)',
    ).bind(tokenHash, userId, expiresAt, now, activeWorkspaceId),
    env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?').bind(userId, now),
  ])
  return token
}

export async function handleGoogleCallback(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const base = getAuthBaseUrl(request)
  const clearCookie = oauthStateCookie(request, '', 0)

  const clientId = env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    return redirectResponse(authErrorRedirect(base, 'login', 'not_configured'), [clearCookie])
  }

  const rawCookie = parseCookies(request.headers.get('cookie'))[OAUTH_COOKIE]
  let saved: OAuthStatePayload | null = null
  if (rawCookie) {
    const dotIndex = rawCookie.indexOf('.')
    if (dotIndex > 0) {
      const encodedPayload = rawCookie.slice(0, dotIndex)
      const providedSig = rawCookie.slice(dotIndex + 1)
      const expectedSig = await hmacSha256Base64Url(clientSecret, encodedPayload)
      if (timingSafeEqualStrings(providedSig, expectedSig)) {
        try {
          const parsed = JSON.parse(utf8Decoder.decode(fromBase64Url(encodedPayload))) as OAuthStatePayload
          if (
            parsed &&
            typeof parsed.state === 'string' &&
            typeof parsed.codeVerifier === 'string' &&
            typeof parsed.createdAt === 'number' &&
            Date.now() - parsed.createdAt <= OAUTH_TTL_MS &&
            Date.now() >= parsed.createdAt - 5_000
          ) {
            saved = parsed
          }
        } catch {
          saved = null
        }
      }
    }
  }

  const mode: 'login' | 'signup' = saved?.mode === 'signup' ? 'signup' : 'login'
  const extra = saved
    ? {
        ...(saved.invite ? { invite: saved.invite } : {}),
        ...(saved.plan ? { plan: saved.plan } : {}),
        ...(saved.interval ? { interval: saved.interval } : {}),
      }
    : undefined

  const oauthError = url.searchParams.get('error')
  if (oauthError) {
    const code = oauthError === 'access_denied' ? 'cancelled' : 'failed'
    return redirectResponse(authErrorRedirect(base, mode, code, extra), [clearCookie])
  }

  const code = url.searchParams.get('code')?.trim() || ''
  const returnedState = url.searchParams.get('state')?.trim() || ''
  if (!saved || !code || !returnedState || !timingSafeEqualStrings(returnedState, saved.state)) {
    return redirectResponse(authErrorRedirect(base, mode, 'expired', extra), [clearCookie])
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${base}/api/auth/google/callback`,
        grant_type: 'authorization_code',
        code_verifier: saved.codeVerifier,
      }).toString(),
    })

    if (!tokenRes.ok) {
      return redirectResponse(authErrorRedirect(base, mode, 'failed', extra), [clearCookie])
    }

    const tokenData = (await tokenRes.json()) as { access_token?: unknown }
    const accessToken = typeof tokenData.access_token === 'string' ? tokenData.access_token : ''
    if (!accessToken) {
      return redirectResponse(authErrorRedirect(base, mode, 'failed', extra), [clearCookie])
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!profileRes.ok) {
      return redirectResponse(authErrorRedirect(base, mode, 'failed', extra), [clearCookie])
    }

    const profile = (await profileRes.json()) as {
      sub?: unknown
      email?: unknown
      email_verified?: unknown
      name?: unknown
      given_name?: unknown
      picture?: unknown
    }
    const sub = typeof profile.sub === 'string' ? profile.sub.trim() : ''
    const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase() : ''
    const emailVerified = profile.email_verified === true
    if (!sub || !email || !EMAIL_RE.test(email)) {
      return redirectResponse(authErrorRedirect(base, mode, 'failed', extra), [clearCookie])
    }
    if (!emailVerified) {
      return redirectResponse(authErrorRedirect(base, mode, 'unverified_email', extra), [clearCookie])
    }

    const avatarUrl = typeof profile.picture === 'string' && profile.picture.length <= 500 ? profile.picture : null
    const rawName =
      (typeof profile.name === 'string' && profile.name.trim()) ||
      (typeof profile.given_name === 'string' && profile.given_name.trim()) ||
      email.split('@')[0] ||
      'Studio'
    const displayName = rawName.slice(0, 80)
    const now = Date.now()
    let sessionToken = ''
    let inviteApplied = false
    let isNewAccount = false
    let targetWorkspace: WorkspaceRow | null = null
    let linkedUser: SessionUser | null = null

    // 1. Existing Google link
    const existingOauth = await dbFirst<{ user_id: string }>(
      "SELECT user_id FROM oauth_accounts WHERE provider = 'google' AND provider_account_id = ?",
      sub,
    )
    if (existingOauth) {
      await env.DB.batch([
        env.DB.prepare(
          "UPDATE oauth_accounts SET email = ?, avatar_url = ?, updated_at = ? WHERE provider = 'google' AND provider_account_id = ?",
        ).bind(email, avatarUrl, now, sub),
        env.DB.prepare('UPDATE users SET email_verified_at = COALESCE(email_verified_at, ?) WHERE id = ?').bind(
          now,
          existingOauth.user_id,
        ),
      ])
      const existingRow = await dbFirst<UserRow>('SELECT * FROM users WHERE id = ?', existingOauth.user_id)
      if (existingRow) {
        linkedUser = { id: existingRow.id, name: existingRow.name, email: existingRow.email, emailVerified: true }
        const ws = await ensureWorkspaceForUser(linkedUser, now)
        targetWorkspace = ws.workspace
      }
      sessionToken = await createSessionForUser(existingOauth.user_id, targetWorkspace?.id ?? null, now)
    } else {
      // 2. Existing user with matching verified email - link Google account securely
      const existingUser = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', email)
      if (existingUser) {
        const wasUnverified = existingUser.email_verified_at === null || existingUser.email_verified_at === undefined
        const stmts: D1PreparedStatement[] = [
          env.DB.prepare(
            "INSERT INTO oauth_accounts (provider, provider_account_id, user_id, email, avatar_url, created_at, updated_at) VALUES ('google', ?, ?, ?, ?, ?, ?)",
          ).bind(sub, existingUser.id, email, avatarUrl, now, now),
        ]
        // Prevent pre-hijacking when linking Google onto an unverified password signup.
        if (wasUnverified) {
          stmts.push(
            env.DB.prepare('UPDATE users SET email_verified_at = ?, password_hash = ? WHERE id = ?').bind(
              now,
              OAUTH_ONLY_PASSWORD_SENTINEL,
              existingUser.id,
            ),
          )
        }
        await env.DB.batch(stmts)
        linkedUser = { id: existingUser.id, name: existingUser.name, email: existingUser.email, emailVerified: true }
        const ws = await ensureWorkspaceForUser(linkedUser, now, saved.invite ?? null)
        targetWorkspace = ws.workspace
        inviteApplied = ws.inviteApplied
        if (wasUnverified) isNewAccount = true
        sessionToken = await createSessionForUser(existingUser.id, targetWorkspace.id, now)
      } else {
        // 3. New user - apply matching invite if present, else create a workspace (PRO if self-hosted, NONE on Cloud)
        const userId = randomId('usr')
        isNewAccount = true
        linkedUser = { id: userId, name: displayName, email, emailVerified: true }
        await env.DB.batch([
          env.DB.prepare(
            'INSERT INTO users (id, email, name, password_hash, email_verified_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          ).bind(userId, email, displayName, OAUTH_ONLY_PASSWORD_SENTINEL, now, now),
          env.DB.prepare(
            "INSERT INTO oauth_accounts (provider, provider_account_id, user_id, email, avatar_url, created_at, updated_at) VALUES ('google', ?, ?, ?, ?, ?, ?)",
          ).bind(sub, userId, email, avatarUrl, now, now),
        ])
        const ws = await ensureWorkspaceForUser(linkedUser, now, saved.invite ?? null)
        targetWorkspace = ws.workspace
        inviteApplied = ws.inviteApplied
        sessionToken = await createSessionForUser(userId, targetWorkspace.id, now)
      }
    }

    if (isNewAccount && linkedUser && targetWorkspace) {
      await sendWelcomeOnce(linkedUser, targetWorkspace, now)
    }

    const activePlan = targetWorkspace ? effectivePlan(targetWorkspace, now) : 'NONE'
    let destination = `${base}/app`
    if (saved.next) {
      destination = `${base}${saved.next}`
    } else if (saved.invite && !inviteApplied) {
      destination = `${base}/invite/${encodeURIComponent(saved.invite)}`
    } else if (!isPlanActive(activePlan) && !isSelfHosted()) {
      destination = `${base}/onboarding`
    }

    const sessionCookieHeader = serializeCookie(SESSION_COOKIE, sessionToken, {
      maxAge: Math.floor(SESSION_TTL_MS / 1000),
      expires: new Date(now + SESSION_TTL_MS),
      httpOnly: true,
      sameSite: 'Lax',
      secure: isRequestSecure(request, base),
      path: '/',
    })
    return redirectResponse(destination, [clearCookie, sessionCookieHeader])
  } catch (error) {
    console.error('Google OAuth callback error', {
      name: error instanceof Error ? error.name : 'unknown',
      message: error instanceof Error ? error.message : String(error),
    })
    return redirectResponse(authErrorRedirect(base, mode, 'failed', extra), [clearCookie])
  }
}
