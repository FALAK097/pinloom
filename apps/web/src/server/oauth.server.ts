import { z } from 'zod'

import { recordAuditEvent } from './audit.server'
import { getSession } from './auth.server'
import { API_TOKEN_PREFIX, SUPPORTED_OAUTH_SCOPES } from './agent-auth.server'
import { randomId, randomToken, sha256Base64Url, sha256Hex } from './crypto.server'
import { dbFirst, dbRun } from './db.server'
import { effectivePlan, limitsForPlan } from './entitlements.server'
import { getAppUrl, isSelfHosted } from './env.server'
import { createRateLimiter } from './http.server'

const CODE_TTL_MS = 10 * 60 * 1000
const allowOAuthRegister = createRateLimiter(60_000, 30)
const allowOAuthToken = createRateLimiter(60_000, 60)
const MAX_CLIENT_NAME = 100
const MAX_REDIRECT_URIS = 10

type OAuthClientRow = {
  client_id: string
  client_name: string
  redirect_uris_json: string
  created_at: number
  updated_at: number
}

type OAuthCodeRow = {
  code_hash: string
  client_id: string
  user_id: string
  workspace_id: string
  redirect_uri: string
  code_challenge: string
  code_challenge_method: string
  scope: string
  resource: string | null
  expires_at: number
  used_at: number | null
  created_at: number
}

const registerSchema = z.object({
  client_name: z.string().trim().max(MAX_CLIENT_NAME).optional(),
  redirect_uris: z.array(z.string().trim().min(1).max(1000)).min(1).max(MAX_REDIRECT_URIS),
  token_endpoint_auth_method: z.string().trim().max(60).optional(),
  grant_types: z.array(z.string().trim().max(60)).max(10).optional(),
  response_types: z.array(z.string().trim().max(60)).max(10).optional(),
  scope: z.string().trim().max(500).optional(),
})

function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  headers.set('Cache-Control', 'no-store')
  headers.set('Access-Control-Allow-Origin', '*')
  return new Response(JSON.stringify(data), { status, headers })
}

function oauthError(status: number, error: string, description: string): Response {
  return jsonResponse({ error, error_description: description }, status)
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function originOf(request: Request): string {
  try {
    return new URL(request.url).origin
  } catch {
    return getAppUrl()
  }
}

export function oauthSupportedScopes(): string[] {
  return [...SUPPORTED_OAUTH_SCOPES]
}

export function parseOAuthScopes(raw: unknown): string[] {
  if (typeof raw !== 'string') return []
  const seen = new Set<string>()
  const out: string[] = []
  for (const item of raw.split(/[\s,]+/)) {
    const value = item.trim()
    if (!value) continue
    if (!(SUPPORTED_OAUTH_SCOPES as readonly string[]).includes(value)) continue
    if (seen.has(value)) continue
    seen.add(value)
    out.push(value)
  }
  return out
}

function safeRedirectUri(raw: string): boolean {
  try {
    const url = new URL(raw)
    if (url.hash) return false
    if (url.protocol === 'https:') return true
    if (url.protocol === 'http:') {
      const host = url.hostname
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1'
    }
    return false
  } catch {
    return false
  }
}

function redirectWith(uri: string, params: Record<string, string>): Response {
  const target = new URL(uri)
  for (const [key, value] of Object.entries(params)) {
    if (value) target.searchParams.set(key, value)
  }
  return new Response(null, {
    status: 302,
    headers: { Location: target.toString(), 'Cache-Control': 'no-store' },
  })
}

function htmlPage(status: number, title: string, body: string): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${escapeHtml(title)}</title><style>body{margin:0;padding:48px 20px;background:#FAF8F6;color:#141312;font:15px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:560px;margin:0 auto;padding:32px;background:#fff;border:1px solid #E5E2DF;border-radius:16px}h1{font-size:26px;line-height:1.15;margin:0 0 12px}p{margin:0 0 14px;color:#4B4641}a{color:#E54D2E}.btn{display:inline-block;padding:10px 16px;border-radius:8px;border:1px solid #E5E2DF;background:#fff;color:#141312;font-weight:600;text-decoration:none;cursor:pointer}.btn-primary{background:#E54D2E;border-color:#E54D2E;color:#fff}.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}.scopes{list-style:none;padding:0;margin:12px 0}.scopes li{padding:8px 0;border-top:1px solid #EFECE9}.scope-meta{display:block;font-size:12px;color:#78716B}code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;overflow-wrap:anywhere}</style></head><body><main>${body}</main></body></html>`,
    {
      status,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store',
        'Content-Security-Policy':
          "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'no-referrer',
      },
    },
  )
}

export function handleOAuthProtectedResource(request: Request): Response {
  const origin = originOf(request)
  return jsonResponse({
    resource: `${origin}/api/mcp`,
    authorization_servers: [origin],
    bearer_methods_supported: ['header'],
    scopes_supported: oauthSupportedScopes(),
    resource_name: 'Pinloom MCP',
    resource_documentation: `${origin}/agent-instructions.md`,
  })
}

export function handleOAuthAuthorizationServer(request: Request): Response {
  const origin = originOf(request)
  return jsonResponse({
    issuer: origin,
    authorization_endpoint: `${origin}/api/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    response_types_supported: ['code'],
    grant_types_supported: ['authorization_code'],
    code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'],
    scopes_supported: oauthSupportedScopes(),
  })
}

function parseClientRedirectUris(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : []
  } catch {
    return []
  }
}

async function loadOAuthClient(clientId: string): Promise<OAuthClientRow | null> {
  if (!clientId || clientId.length > 120) return null
  return dbFirst<OAuthClientRow>('SELECT * FROM oauth_clients WHERE client_id = ? LIMIT 1', clientId)
}

export async function handleOAuthRegister(request: Request): Promise<Response> {
  if (request.method !== 'POST') return oauthError(405, 'invalid_request', 'Use POST to register a client.')
  const ip = request.headers.get('cf-connecting-ip') || 'local'
  if (!allowOAuthRegister(ip)) return oauthError(429, 'invalid_request', 'Too many client registrations. Try again in a minute.')
  let raw: unknown
  try {
    raw = await request.json()
  } catch {
    return oauthError(400, 'invalid_client_metadata', 'Request body must be JSON.')
  }
  const parsed = registerSchema.safeParse(raw)
  if (!parsed.success) {
    return oauthError(400, 'invalid_client_metadata', parsed.error.issues[0]?.message || 'Invalid client metadata.')
  }
  const data = parsed.data
  if (data.token_endpoint_auth_method && data.token_endpoint_auth_method !== 'none') {
    return oauthError(400, 'invalid_client_metadata', 'Only public clients using PKCE (token_endpoint_auth_method: none) are supported.')
  }
  if (data.grant_types && !data.grant_types.includes('authorization_code')) {
    return oauthError(400, 'invalid_client_metadata', 'grant_types must include authorization_code.')
  }
  if (data.response_types && !data.response_types.includes('code')) {
    return oauthError(400, 'invalid_client_metadata', 'response_types must include code.')
  }
  const redirectUris = data.redirect_uris
  for (const uri of redirectUris) {
    if (!safeRedirectUri(uri)) {
      return oauthError(400, 'invalid_redirect_uri', 'redirect_uris must be https URLs, or http only for localhost/127.0.0.1.')
    }
  }
  const clientId = `mcp_client_${randomToken(18)}`
  const clientName = (data.client_name || 'MCP client').slice(0, MAX_CLIENT_NAME)
  const now = Date.now()
  await dbRun(
    'INSERT INTO oauth_clients (client_id, client_name, redirect_uris_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    clientId,
    clientName,
    JSON.stringify(redirectUris),
    now,
    now,
  )
  return jsonResponse(
    {
      client_id: clientId,
      client_name: clientName,
      redirect_uris: redirectUris,
      grant_types: ['authorization_code'],
      response_types: ['code'],
      token_endpoint_auth_method: 'none',
      client_id_issued_at: Math.floor(now / 1000),
    },
    201,
  )
}

type AuthorizeParams = {
  responseType: string
  clientId: string
  redirectUri: string
  codeChallenge: string
  codeChallengeMethod: string
  state: string
  rawScope: string
  resource: string
}

function readAuthorizeParams(source: { get(name: string): string | null }): AuthorizeParams {
  return {
    responseType: (source.get('response_type') || '').trim(),
    clientId: (source.get('client_id') || '').trim(),
    redirectUri: (source.get('redirect_uri') || '').trim(),
    codeChallenge: (source.get('code_challenge') || '').trim(),
    codeChallengeMethod: (source.get('code_challenge_method') || '').trim(),
    state: (source.get('state') || '').trim().slice(0, 500),
    rawScope: (source.get('scope') || '').trim(),
    resource: (source.get('resource') || '').trim().slice(0, 500),
  }
}

function authorizeRestartUrl(params: AuthorizeParams): string {
  const search = new URLSearchParams()
  search.set('response_type', params.responseType || 'code')
  search.set('client_id', params.clientId)
  search.set('redirect_uri', params.redirectUri)
  if (params.codeChallenge) search.set('code_challenge', params.codeChallenge)
  if (params.codeChallengeMethod) search.set('code_challenge_method', params.codeChallengeMethod)
  if (params.state) search.set('state', params.state)
  if (params.rawScope) search.set('scope', params.rawScope)
  if (params.resource) search.set('resource', params.resource)
  return `/api/oauth/authorize?${search.toString()}`
}

const SCOPE_DESCRIPTIONS: Record<string, string> = {
  read: 'Read projects, notes, fix packets, verification status, integrations, and team.',
  'notes:write': 'Resolve and reopen notes.',
  'client:reply': 'Post client-visible replies and record client sign-off decisions.',
  admin: 'Create and update projects, review links, integrations, and team invites.',
  destructive: 'Delete projects, integrations, and team members.',
}

function consentPageHtml(input: {
  client: OAuthClientRow
  params: AuthorizeParams
  session: { user: { name: string; email: string }; workspace: { name: string } }
  allowedScopes: string[]
  selectedScopes: string[]
  error?: string
}): string {
  const { client, params, session, allowedScopes, selectedScopes, error } = input
  const scopeItems = allowedScopes
    .map((scope) => {
      const checked = selectedScopes.includes(scope) ? ' checked' : ''
      return `<li><label><input type="checkbox" name="granted_scope" value="${escapeHtml(scope)}"${checked}> <strong>${escapeHtml(scope)}</strong></label><span class="scope-meta">${escapeHtml(SCOPE_DESCRIPTIONS[scope] || '')}</span></li>`
    })
    .join('')
  const hidden = [
    ['response_type', params.responseType],
    ['client_id', params.clientId],
    ['redirect_uri', params.redirectUri],
    ['code_challenge', params.codeChallenge],
    ['code_challenge_method', params.codeChallengeMethod],
    ['state', params.state],
    ['resource', params.resource],
    ['scope', allowedScopes.join(' ')],
  ]
    .map(
      ([name, value]) =>
        `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`,
    )
    .join('')
  return `<h1>Connect ${escapeHtml(client.client_name)}</h1>
    <p><strong>${escapeHtml(session.user.name || session.user.email)}</strong> (${escapeHtml(session.user.email)}) is authorizing <strong>${escapeHtml(client.client_name)}</strong> to act on the Pinloom workspace <strong>${escapeHtml(session.workspace.name)}</strong>.</p>
    <p>The client will be redirected to <code>${escapeHtml(params.redirectUri)}</code>.</p>
    ${error ? `<p style="color:#B42318"><strong>${escapeHtml(error)}</strong></p>` : ''}
    <form method="post" action="/api/oauth/authorize">
      <input type="hidden" name="action" value="approve">
      ${hidden}
      <ul class="scopes">${scopeItems}</ul>
      <div class="actions">
        <button type="submit" class="btn btn-primary">Allow access</button>
      </div>
    </form>
    <form method="post" action="/api/oauth/authorize">
      <input type="hidden" name="action" value="deny">
      ${hidden}
      <input type="hidden" name="granted_scope" value="read">
      <div class="actions">
        <button type="submit" class="btn">Cancel</button>
      </div>
    </form>`
}

export async function handleOAuthAuthorize(request: Request): Promise<Response> {
  const method = request.method.toUpperCase()
  if (method !== 'GET' && method !== 'POST') {
    return oauthError(405, 'invalid_request', 'Use GET or POST.')
  }
  const isPost = method === 'POST'
  let params: AuthorizeParams
  let action = 'approve'
  let selectedScopes: string[] = []
  if (isPost) {
    let form: FormData
    try {
      form = await request.formData()
    } catch {
      return htmlPage(400, 'Invalid request', '<h1>Invalid request</h1><p>Could not read the consent form.</p>')
    }
    params = readAuthorizeParams({
      get: (name) => {
        const value = form.get(name)
        return typeof value === 'string' ? value : null
      },
    })
    action = String(form.get('action') || 'approve')
    selectedScopes = form
      .getAll('granted_scope')
      .filter((value): value is string => typeof value === 'string')
  } else {
    const url = new URL(request.url)
    params = readAuthorizeParams({ get: (name) => url.searchParams.get(name) })
    selectedScopes = parseOAuthScopes(params.rawScope)
  }

  const client = await loadOAuthClient(params.clientId)
  if (!client) {
    return htmlPage(400, 'Unknown client', '<h1>Unknown application</h1><p>This OAuth client is not registered with Pinloom.</p>')
  }
  const redirectUris = parseClientRedirectUris(client.redirect_uris_json)
  if (!params.redirectUri || !redirectUris.includes(params.redirectUri)) {
    return htmlPage(400, 'Invalid redirect', '<h1>Invalid redirect URL</h1><p>This redirect URL is not registered for the application.</p>')
  }
  const state = params.state || undefined
  if (params.responseType !== 'code') {
    return redirectWith(params.redirectUri, { error: 'unsupported_response_type', error_description: 'Use response_type=code.', ...(state ? { state } : {}) })
  }
  if (
    !params.codeChallenge ||
    !/^[A-Za-z0-9_-]{43,128}$/.test(params.codeChallenge) ||
    params.codeChallengeMethod !== 'S256'
  ) {
    return redirectWith(params.redirectUri, {
      error: 'invalid_request',
      error_description: 'PKCE with code_challenge_method=S256 is required.',
      ...(state ? { state } : {}),
    })
  }
  const requestedScopes = parseOAuthScopes(params.rawScope)
  if (params.rawScope && requestedScopes.length === 0) {
    return redirectWith(params.redirectUri, {
      error: 'invalid_scope',
      error_description: 'No supported scopes were requested.',
      ...(state ? { state } : {}),
    })
  }
  const allowedScopes = requestedScopes.length > 0 ? requestedScopes : oauthSupportedScopes()

  if (!isPost) {
    const session = await getSession(request)
    if (!session) {
      const nextPath = new URL(request.url).pathname + new URL(request.url).search
      return new Response(null, {
        status: 302,
        headers: { Location: `/login?next=${encodeURIComponent(nextPath)}`, 'Cache-Control': 'no-store' },
      })
    }
    const plan = effectivePlan(session.workspace, Date.now())
    if (!limitsForPlan(plan).active && !isSelfHosted()) {
      return htmlPage(
        403,
        'Activate Pinloom first',
        `<h1>Activate your workspace first</h1><p>${escapeHtml(session.workspace.name)} is not active yet. Choose a plan or finish onboarding before connecting an MCP client.</p><div class="actions"><a class="btn btn-primary" href="/onboarding">Open setup</a><a class="btn" href="/app/settings?tab=billing">Billing</a></div>`,
      )
    }
    return htmlPage(
      200,
      'Authorize MCP client',
      consentPageHtml({
        client,
        params,
        session,
        allowedScopes,
        selectedScopes: requestedScopes.length > 0 ? requestedScopes : ['read'],
      }),
    )
  }

  const session = await getSession(request)
  if (!session) {
    const restart = authorizeRestartUrl(params)
    return htmlPage(
      401,
      'Session expired',
      `<h1>Your session expired</h1><p>Sign in again to approve this connection.</p><div class="actions"><a class="btn btn-primary" href="/login?next=${encodeURIComponent(restart)}">Sign in</a></div>`,
    )
  }
  try {
    const requestUrl = new URL(request.url)
    const origin = requestUrl.origin
    const secFetchSite = request.headers.get('sec-fetch-site')
    const originHeader = request.headers.get('origin')
    if (!secFetchSite && !originHeader) {
      return htmlPage(403, 'Invalid origin', '<h1>Invalid request origin</h1><p>Reload the consent page and try again.</p>')
    }
    if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
      return htmlPage(403, 'Invalid origin', '<h1>Invalid request origin</h1><p>Reload the consent page and try again.</p>')
    }
    if (originHeader && originHeader !== origin) {
      return htmlPage(403, 'Invalid origin', '<h1>Invalid request origin</h1><p>Reload the consent page and try again.</p>')
    }
  } catch {
    return htmlPage(403, 'Invalid origin', '<h1>Invalid request origin</h1>')
  }
  if (action === 'deny') {
    return redirectWith(params.redirectUri, {
      error: 'access_denied',
      error_description: 'The user denied the authorization request.',
      ...(state ? { state } : {}),
    })
  }
  const grantedScopes = selectedScopes.filter((scope) => allowedScopes.includes(scope))
  if (grantedScopes.length === 0) {
    return htmlPage(
      400,
      'Choose a scope',
      `${consentPageHtml({ client, params, session, allowedScopes, selectedScopes: [], error: 'Select at least one permission.' })}`,
    )
  }
  const plan = effectivePlan(session.workspace, Date.now())
  if (!limitsForPlan(plan).active && !isSelfHosted()) {
    return htmlPage(403, 'Activate Pinloom first', '<h1>Activate your workspace first</h1><p>Choose a plan before connecting an MCP client.</p>')
  }
  const now = Date.now()
  const code = randomToken(32)
  const codeHash = await sha256Hex(code)
  await dbRun(
    `INSERT INTO oauth_codes
       (code_hash, client_id, user_id, workspace_id, redirect_uri, code_challenge, code_challenge_method, scope, resource, expires_at, used_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'S256', ?, ?, ?, NULL, ?)`,
    codeHash,
    client.client_id,
    session.user.id,
    session.workspace.id,
    params.redirectUri,
    params.codeChallenge,
    grantedScopes.join(' '),
    params.resource || null,
    now + CODE_TTL_MS,
    now,
  )
  try {
    await dbRun('DELETE FROM oauth_codes WHERE expires_at < ?', now - CODE_TTL_MS)
  } catch {
    // Cleanup is best effort.
  }
  await recordAuditEvent({
    workspaceId: session.workspace.id,
    actor: { id: session.user.id, name: session.user.name, email: session.user.email },
    action: 'oauth.authorized',
    targetType: 'oauth_client',
    targetId: client.client_id,
    summary: `Authorized ${client.client_name} for MCP access`,
    metadata: { scopes: grantedScopes, redirectUri: params.redirectUri },
    createdAt: now,
  })
  return redirectWith(params.redirectUri, { code, ...(state ? { state } : {}) })
}

async function readTokenBody(request: Request): Promise<Record<string, string>> {
  const contentType = (request.headers.get('content-type') || '').toLowerCase()
  try {
    if (contentType.includes('application/json')) {
      const parsed = (await request.json()) as Record<string, unknown> | null
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
      const out: Record<string, string> = {}
      for (const [key, value] of Object.entries(parsed)) {
        if (typeof value === 'string') out[key] = value
      }
      return out
    }
    const form = await request.formData()
    const out: Record<string, string> = {}
    for (const key of ['grant_type', 'code', 'redirect_uri', 'client_id', 'code_verifier', 'refresh_token']) {
      const value = form.get(key)
      if (typeof value === 'string') out[key] = value
    }
    return out
  } catch {
    return {}
  }
}

export async function handleOAuthToken(request: Request): Promise<Response> {
  if (request.method !== 'POST') return oauthError(405, 'invalid_request', 'Use POST to exchange a code.')
  const ip = request.headers.get('cf-connecting-ip') || 'local'
  if (!allowOAuthToken(ip)) return oauthError(429, 'invalid_request', 'Too many token requests. Try again in a minute.')
  const body = await readTokenBody(request)
  if (body.grant_type !== 'authorization_code') {
    return oauthError(400, 'unsupported_grant_type', 'Only grant_type=authorization_code is supported.')
  }
  const code = (body.code || '').trim()
  const redirectUri = (body.redirect_uri || '').trim()
  const clientId = (body.client_id || '').trim()
  const codeVerifier = (body.code_verifier || '').trim()
  if (!code || !redirectUri || !clientId || !codeVerifier) {
    return oauthError(400, 'invalid_request', 'code, redirect_uri, client_id, and code_verifier are required.')
  }
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(codeVerifier)) {
    return oauthError(400, 'invalid_grant', 'Invalid code_verifier.')
  }
  const client = await loadOAuthClient(clientId)
  if (!client) return oauthError(400, 'invalid_client', 'Unknown client_id.')
  const codeHash = await sha256Hex(code)
  const row = await dbFirst<OAuthCodeRow>('SELECT * FROM oauth_codes WHERE code_hash = ? LIMIT 1', codeHash)
  if (!row || row.used_at !== null || row.expires_at <= Date.now()) {
    return oauthError(400, 'invalid_grant', 'Authorization code is invalid or expired.')
  }
  if (row.client_id !== clientId || row.redirect_uri !== redirectUri) {
    return oauthError(400, 'invalid_grant', 'Authorization code does not match this client or redirect_uri.')
  }
  const computed = await sha256Base64Url(codeVerifier)
  if (computed !== row.code_challenge) {
    return oauthError(400, 'invalid_grant', 'PKCE verification failed.')
  }
  const now = Date.now()
  const consumed = await dbRun(
    'UPDATE oauth_codes SET used_at = ? WHERE code_hash = ? AND used_at IS NULL',
    now,
    codeHash,
  )
  if (Number(consumed.meta?.changes ?? 0) === 0) {
    return oauthError(400, 'invalid_grant', 'Authorization code has already been used.')
  }
  const scopes = parseOAuthScopes(row.scope)
  if (scopes.length === 0) {
    return oauthError(400, 'invalid_grant', 'Authorization code has no scopes.')
  }
  const rawToken = `${API_TOKEN_PREFIX}${randomToken(32)}`
  const tokenHash = await sha256Hex(rawToken)
  const prefix = rawToken.slice(0, 8)
  const tokenName = `MCP · ${client.client_name}`.slice(0, 60)
  const scopeString = scopes.join(',')
  const existing = await dbFirst<{ id: string }>(
    'SELECT id FROM api_tokens WHERE workspace_id = ? AND created_by_user_id = ? AND oauth_client_id = ? ORDER BY created_at ASC LIMIT 1',
    row.workspace_id,
    row.user_id,
    clientId,
  )
  if (existing) {
    await dbRun(
      'UPDATE api_tokens SET name = ?, token_hash = ?, prefix = ?, scopes = ?, last_used_at = NULL WHERE id = ?',
      tokenName,
      tokenHash,
      prefix,
      scopeString,
      existing.id,
    )
  } else {
    const countRow = await dbFirst<{ count: number }>(
      'SELECT COUNT(*) AS count FROM api_tokens WHERE workspace_id = ?',
      row.workspace_id,
    )
    if (Number(countRow?.count ?? 0) >= 10) {
      return oauthError(409, 'invalid_grant', 'This workspace already has the maximum number of active tokens. Revoke one in Settings → API keys and try again.')
    }
    await dbRun(
      `INSERT INTO api_tokens (id, workspace_id, name, token_hash, prefix, created_by_user_id, oauth_client_id, scopes, last_used_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
      randomId('tok'),
      row.workspace_id,
      tokenName,
      tokenHash,
      prefix,
      row.user_id,
      clientId,
      scopeString,
      now,
    )
  }
  await recordAuditEvent({
    workspaceId: row.workspace_id,
    actor: { id: row.user_id },
    action: 'oauth.token_issued',
    targetType: 'oauth_client',
    targetId: clientId,
    summary: `Issued MCP token for ${client.client_name}`,
    metadata: { scopes },
    createdAt: now,
  })
  return jsonResponse({
    access_token: rawToken,
    token_type: 'Bearer',
    scope: scopes.join(' '),
    client_id: clientId,
  })
}
