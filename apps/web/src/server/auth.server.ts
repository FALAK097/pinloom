import { z } from 'zod'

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
import { effectivePlan, getUsage, limitsForPlan, type Limits, type PlanTier, type Usage } from './entitlements.server'
import { env, getAppUrl } from './env.server'
import {
  HttpError,
  isRequestSecure,
  isSameOrigin,
  jsonResponse,
  parseCookies,
  parseWith,
  readJson,
  serializeCookie,
  toErrorResponse,
} from './http.server'

export const SESSION_COOKIE = 'pinloom_session'
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000
const OAUTH_COOKIE = 'pinloom_oauth_state'
const OAUTH_TTL_MS = 10 * 60 * 1000
export const OAUTH_ONLY_PASSWORD_SENTINEL = 'oauth$google'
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

export type AuthMethods = {
  password: boolean
  google: boolean
}

export type SessionUser = {
  id: string
  name: string
  email: string
  authMethods?: AuthMethods
}

export type SessionContext = {
  user: SessionUser
  workspace: WorkspaceRow
  role: string
  tokenHash: string
}

export type WorkspaceSummary = {
  id: string
  name: string
  plan: PlanTier
  role: string
}

export type MePayload = {
  user: SessionUser
  workspace: {
    id: string
    name: string
    plan: PlanTier
    subscription: {
      status: string | null
      currentPeriodEnd: number | null
      cancelAtPeriodEnd: boolean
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
  w_created_at: number
}

export function workspaceFromJoin(row: SessionJoinRow): WorkspaceRow {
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
  extra?: { invite?: string; plan?: 'pro'; interval?: 'monthly' | 'annual' },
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
  const [usage, workspaces, authMethods] = await Promise.all([
    getUsage(workspace.id, now),
    loadWorkspaceSummaries(user.id, now),
    loadAuthMethods(user.id),
  ])
  return {
    user: { id: user.id, name: user.name, email: user.email, authMethods },
    workspace: {
      id: workspace.id,
      name: workspace.name,
      plan,
      subscription: {
        status: workspace.subscription_status ?? null,
        currentPeriodEnd: workspace.current_period_end ?? null,
        cancelAtPeriodEnd: Boolean(workspace.cancel_at_period_end),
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

export async function handleSignup(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const body = parseWith(signupSchema, await readJson(request, 8 * 1024))

    const existing = await dbFirst<{ id: string }>('SELECT id FROM users WHERE email = ?', body.email)
    if (existing) {
      throw new HttpError(409, 'email_taken', 'An account with this email already exists. Try signing in.')
    }

    const now = Date.now()
    const userId = randomId('usr')
    const passwordHash = await hashPassword(body.password)
    const inviteToken = body.inviteToken?.trim() || null
    const user: SessionUser = { id: userId, name: body.name, email: body.email }

    // A valid invite for this email joins the invited workspace instead of creating a new one.
    if (inviteToken) {
      const invite = await loadUsableInviteForSignup(inviteToken, body.email, now)
      if (invite) {
        for (let attempt = 0; attempt < 5; attempt += 1) {
          const token = randomToken(32)
          const tokenHash = await sha256Hex(token)
          const expiresAt = now + SESSION_TTL_MS
          const role = invite.role.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'MEMBER'
          try {
            await env.DB.batch([
              env.DB.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').bind(
                userId,
                body.email,
                body.name,
                passwordHash,
                now,
              ),
              env.DB.prepare('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(
                invite.workspace.id,
                userId,
                role,
                now,
              ),
              env.DB.prepare('UPDATE workspace_invites SET accepted_at = ? WHERE id = ? AND accepted_at IS NULL').bind(
                now,
                invite.id,
              ),
              env.DB.prepare(
                'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, active_workspace_id) VALUES (?, ?, ?, ?, ?)',
              ).bind(tokenHash, userId, expiresAt, now, invite.workspace.id),
            ])
          } catch (error) {
            if (!isUniqueConstraintError(error)) throw error
            const message = error instanceof Error ? error.message : String(error)
            if (/users\.email/i.test(message)) {
              throw new HttpError(409, 'email_taken', 'An account with this email already exists. Try signing in.')
            }
            if (/sessions/i.test(message) && attempt < 4) continue
            throw error
          }

          const payload = await buildMePayload(user, invite.workspace, now)
          return withSessionCookie(jsonResponse({ ...payload, inviteApplied: true }, 201), request, token)
        }
        throw new Error('Could not create a session for the invite.')
      }
    }

    const workspaceId = randomId('ws')
    const workspaceName = studioNameFor(body.name)
    const baseSlug = slugify(body.name)

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const slug = `${baseSlug}-${randomHex(3)}`
      const token = randomToken(32)
      const tokenHash = await sha256Hex(token)
      const expiresAt = now + SESSION_TTL_MS
      try {
        await env.DB.batch([
          env.DB.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').bind(
            userId,
            body.email,
            body.name,
            passwordHash,
            now,
          ),
          env.DB.prepare(
            'INSERT INTO workspaces (id, name, slug, plan, cancel_at_period_end, created_at) VALUES (?, ?, ?, ?, ?, ?)',
          ).bind(workspaceId, workspaceName, slug, 'FREE', 0, now),
          env.DB.prepare('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(
            workspaceId,
            userId,
            'OWNER',
            now,
          ),
          env.DB.prepare(
            'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, active_workspace_id) VALUES (?, ?, ?, ?, ?)',
          ).bind(tokenHash, userId, expiresAt, now, workspaceId),
        ])
      } catch (error) {
        if (!isUniqueConstraintError(error)) throw error
        const message = error instanceof Error ? error.message : String(error)
        if (/users\.email/i.test(message)) {
          throw new HttpError(409, 'email_taken', 'An account with this email already exists. Try signing in.')
        }
        if (/workspaces\.slug/i.test(message) && attempt < 4) continue
        if (/sessions/i.test(message) && attempt < 4) continue
        throw error
      }

      const workspace: WorkspaceRow = {
        id: workspaceId,
        name: workspaceName,
        slug,
        plan: 'FREE',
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
        created_at: now,
      }
      const payload = await buildMePayload(user, workspace, now)
      const responseBody = inviteToken ? { ...payload, inviteApplied: false } : payload
      return withSessionCookie(jsonResponse(responseBody, 201), request, token)
    }

    throw new Error('Could not allocate a unique workspace slug.')
  } catch (error) {
    return toErrorResponse(error)
  }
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
        'This account uses Google sign-in. Click Continue with Google above.',
      )
    }
    if (!user || !passwordOk) {
      throw new HttpError(401, 'invalid_credentials', 'Email or password is incorrect.')
    }

    const now = Date.now()
    const token = randomToken(32)
    const tokenHash = await sha256Hex(token)
    const expiresAt = now + SESSION_TTL_MS
    await env.DB.batch([
      env.DB.prepare(
        'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, active_workspace_id) VALUES (?, ?, ?, ?, ?)',
      ).bind(tokenHash, user.id, expiresAt, now, null),
      env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?').bind(user.id, now),
    ])

    const workspace = await dbFirst<WorkspaceRow>(
      `SELECT w.* FROM workspaces w
       JOIN workspace_members m ON m.workspace_id = w.id
       WHERE m.user_id = ?
       ORDER BY m.created_at ASC
       LIMIT 1`,
      user.id,
    )
    if (!workspace) throw new Error('Account has no workspace.')

    const payload = await buildMePayload({ id: user.id, name: user.name, email: user.email }, workspace, now)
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
    if (!isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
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
  plan?: 'pro'
  interval?: 'monthly' | 'annual'
  createdAt: number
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
  const rawPlan = url.searchParams.get('plan')?.toLowerCase() || ''
  const plan = rawPlan === 'pro' || rawPlan === 'studio' || rawPlan === 'agency' ? ('pro' as const) : undefined
  const rawInterval = url.searchParams.get('interval')
  const interval = rawInterval === 'monthly' || rawInterval === 'annual' ? rawInterval : undefined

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

    // 1. Existing Google link
    const existingOauth = await dbFirst<{ user_id: string }>(
      "SELECT user_id FROM oauth_accounts WHERE provider = 'google' AND provider_account_id = ?",
      sub,
    )
    if (existingOauth) {
      await dbRun(
        "UPDATE oauth_accounts SET email = ?, avatar_url = ?, updated_at = ? WHERE provider = 'google' AND provider_account_id = ?",
        email,
        avatarUrl,
        now,
        sub,
      )
      sessionToken = await createSessionForUser(existingOauth.user_id, null, now)
    } else {
      // 2. Existing user with matching verified email — link Google account
      const existingUser = await dbFirst<UserRow>('SELECT * FROM users WHERE email = ?', email)
      if (existingUser) {
        await dbRun(
          "INSERT INTO oauth_accounts (provider, provider_account_id, user_id, email, avatar_url, created_at, updated_at) VALUES ('google', ?, ?, ?, ?, ?, ?)",
          sub,
          existingUser.id,
          email,
          avatarUrl,
          now,
          now,
        )
        sessionToken = await createSessionForUser(existingUser.id, null, now)
      } else {
        // 3. New user — apply matching invite if present, else create a new Free workspace
        const userId = randomId('usr')
        const invite = saved.invite ? await loadUsableInviteForSignup(saved.invite, email, now) : null
        if (invite) {
          const role = invite.role.toUpperCase() === 'ADMIN' ? 'ADMIN' : 'MEMBER'
          const token = randomToken(32)
          const tokenHash = await sha256Hex(token)
          await env.DB.batch([
            env.DB.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').bind(
              userId,
              email,
              displayName,
              OAUTH_ONLY_PASSWORD_SENTINEL,
              now,
            ),
            env.DB.prepare(
              "INSERT INTO oauth_accounts (provider, provider_account_id, user_id, email, avatar_url, created_at, updated_at) VALUES ('google', ?, ?, ?, ?, ?, ?)",
            ).bind(sub, userId, email, avatarUrl, now, now),
            env.DB.prepare('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(
              invite.workspace.id,
              userId,
              role,
              now,
            ),
            env.DB.prepare('UPDATE workspace_invites SET accepted_at = ? WHERE id = ? AND accepted_at IS NULL').bind(
              now,
              invite.id,
            ),
            env.DB.prepare(
              'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, active_workspace_id) VALUES (?, ?, ?, ?, ?)',
            ).bind(tokenHash, userId, now + SESSION_TTL_MS, now, invite.workspace.id),
          ])
          sessionToken = token
          inviteApplied = true
        } else {
          const workspaceId = randomId('ws')
          const workspaceName = studioNameFor(displayName)
          const baseSlug = slugify(displayName)
          for (let attempt = 0; attempt < 5; attempt += 1) {
            const slug = `${baseSlug}-${randomHex(3)}`
            const token = randomToken(32)
            const tokenHash = await sha256Hex(token)
            try {
              await env.DB.batch([
                env.DB.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').bind(
                  userId,
                  email,
                  displayName,
                  OAUTH_ONLY_PASSWORD_SENTINEL,
                  now,
                ),
                env.DB.prepare(
                  "INSERT INTO oauth_accounts (provider, provider_account_id, user_id, email, avatar_url, created_at, updated_at) VALUES ('google', ?, ?, ?, ?, ?, ?)",
                ).bind(sub, userId, email, avatarUrl, now, now),
                env.DB.prepare(
                  'INSERT INTO workspaces (id, name, slug, plan, cancel_at_period_end, created_at) VALUES (?, ?, ?, ?, ?, ?)',
                ).bind(workspaceId, workspaceName, slug, 'FREE', 0, now),
                env.DB.prepare('INSERT INTO workspace_members (workspace_id, user_id, role, created_at) VALUES (?, ?, ?, ?)').bind(
                  workspaceId,
                  userId,
                  'OWNER',
                  now,
                ),
                env.DB.prepare(
                  'INSERT INTO sessions (token_hash, user_id, expires_at, created_at, active_workspace_id) VALUES (?, ?, ?, ?, ?)',
                ).bind(tokenHash, userId, now + SESSION_TTL_MS, now, workspaceId),
              ])
              sessionToken = token
              break
            } catch (error) {
              if (!isUniqueConstraintError(error)) throw error
              const message = error instanceof Error ? error.message : String(error)
              if (/workspaces\.slug/i.test(message) && attempt < 4) continue
              if (/sessions/i.test(message) && attempt < 4) continue
              throw error
            }
          }
          if (!sessionToken) throw new Error('Could not allocate a unique workspace slug.')
        }
      }
    }

    let destination = `${base}/app`
    if (saved.invite && !inviteApplied) {
      destination = `${base}/invite/${encodeURIComponent(saved.invite)}`
    } else if (saved.plan === 'pro') {
      destination = `${base}/app/billing?plan=pro&interval=${saved.interval ?? 'monthly'}`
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
