import { z } from 'zod'

import { requireSession, type SessionContext } from './auth.server'
import { randomId, randomToken, sha256Hex } from './crypto.server'
import { dbAll, dbFirst, dbRun, type WorkspaceRow } from './db.server'
import { effectivePlan, isPlanActive, planLimit, type PlanTier } from './entitlements.server'
import { getAppUrl } from './env.server'
import { HttpError, isSameOrigin, jsonResponse, parseWith, readJson, toErrorResponse } from './http.server'

export const API_TOKEN_PREFIX = 'plm_'
export const MAX_API_TOKENS_PER_WORKSPACE = 10
export const API_TOKEN_NAME_MAX = 60

// plm_ + 32 random bytes base64url (43 chars) = 47 chars.
const API_TOKEN_RE = /^plm_[A-Za-z0-9_-]{43}$/
const BEARER_RE = /^Bearer\s+(\S+)$/i

const MCP_UPGRADE_MESSAGE =
  'Agent access and API tokens require an active Pinloom Pro subscription ($10/mo or $70/yr, 7-day refund policy) — or self-host for free under MIT.'

export type ApiTokenRow = {
  id: string
  workspace_id: string
  name: string | null
  token_hash: string
  prefix: string | null
  last_used_at: number | null
  created_at: number
}

export type ApiTokenSummary = {
  id: string
  name: string
  prefix: string
  lastUsedAt: number | null
  createdAt: number
}

export type TokenAuth = {
  tokenId: string
  tokenName: string
  workspace: WorkspaceRow
  plan: PlanTier
}

export type TokenAuthResult =
  | { ok: true; auth: TokenAuth }
  | { ok: false; status: 401 | 403; code: string; message: string; upgrade?: boolean }

type TokenLookupRow = WorkspaceRow & {
  t_id: string
  t_name: string | null
  t_last_used_at: number | null
}

export function generateApiToken(): string {
  return `${API_TOKEN_PREFIX}${randomToken(32)}`
}

export function apiTokenPrefix(rawToken: string): string {
  return rawToken.slice(0, 8)
}

export function hashApiToken(rawToken: string): Promise<string> {
  return sha256Hex(rawToken)
}

export function extractBearerToken(request: Request): string | null {
  const header = request.headers.get('authorization')
  if (!header) return null
  const match = BEARER_RE.exec(header.trim())
  if (!match) return null
  const token = match[1] ?? ''
  if (!API_TOKEN_RE.test(token)) return null
  return token
}

export async function authenticateMcpBearer(request: Request, now: number = Date.now()): Promise<TokenAuthResult> {
  const rawToken = extractBearerToken(request)
  if (!rawToken) {
    return { ok: false, status: 401, code: 'unauthorized', message: 'Missing or invalid API token. Send Authorization: Bearer plm_...' }
  }
  const tokenHash = await hashApiToken(rawToken)
  const row = await dbFirst<TokenLookupRow>(
    `SELECT t.id AS t_id, t.name AS t_name, t.last_used_at AS t_last_used_at, w.*
     FROM api_tokens t
     JOIN workspaces w ON w.id = t.workspace_id
     WHERE t.token_hash = ?
     LIMIT 1`,
    tokenHash,
  )
  if (!row) {
    return { ok: false, status: 401, code: 'unauthorized', message: 'Invalid or revoked API token.' }
  }
  const workspace: WorkspaceRow = {
    id: row.id,
    name: row.name,
    slug: row.slug,
    plan: row.plan,
    brand_color: row.brand_color,
    logo_url: row.logo_url,
    dodo_customer_id: row.dodo_customer_id,
    dodo_subscription_id: row.dodo_subscription_id,
    dodo_product_id: row.dodo_product_id,
    subscription_status: row.subscription_status,
    current_period_end: row.current_period_end,
    cancel_at_period_end: row.cancel_at_period_end,
    past_due_ends_at: row.past_due_ends_at,
    last_event_at: row.last_event_at,
    created_at: row.created_at,
  }
  const plan = effectivePlan(workspace, now)
  if (!isPlanActive(plan)) {
    return {
      ok: false,
      status: 403,
      code: 'plan_limit',
      message: MCP_UPGRADE_MESSAGE,
      upgrade: true,
    }
  }

  // Throttle last_used_at writes to at most once a minute per token.
  if (row.t_last_used_at === null || now - row.t_last_used_at > 60_000) {
    try {
      await dbRun('UPDATE api_tokens SET last_used_at = ? WHERE id = ?', now, row.t_id)
    } catch {
      // Updating presence is best effort and must never block a valid request.
    }
  }

  return {
    ok: true,
    auth: {
      tokenId: row.t_id,
      tokenName: (row.t_name ?? '').trim() || 'Pinloom agent',
      workspace,
      plan,
    },
  }
}

// ---------------------------------------------------------------------------
// Token management (cookie session, Pro only)
// ---------------------------------------------------------------------------

type TokenAppContext = {
  session: SessionContext
  plan: PlanTier
  now: number
}

async function withTokenApp(
  request: Request,
  handler: (ctx: TokenAppContext) => Promise<Response> | Response,
): Promise<Response> {
  try {
    if (request.method !== 'GET' && request.method !== 'HEAD' && !isSameOrigin(request, getAppUrl())) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
    const now = Date.now()
    return await handler({ session, plan: effectivePlan(session.workspace, now), now })
  } catch (error) {
    return toErrorResponse(error)
  }
}

function toTokenSummary(row: Pick<ApiTokenRow, 'id' | 'name' | 'prefix' | 'last_used_at' | 'created_at'>): ApiTokenSummary {
  return {
    id: row.id,
    name: (row.name ?? '').trim() || 'API token',
    prefix: row.prefix && row.prefix.startsWith(API_TOKEN_PREFIX) ? row.prefix : `${API_TOKEN_PREFIX}${'*'.repeat(4)}`,
    lastUsedAt: row.last_used_at ?? null,
    createdAt: row.created_at,
  }
}

const createTokenSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give this token a name so you can recognize it later.')
    .max(API_TOKEN_NAME_MAX, `Token names must be ${API_TOKEN_NAME_MAX} characters or fewer.`),
})

export async function listApiTokens(request: Request): Promise<Response> {
  return withTokenApp(request, async ({ session, plan }) => {
    if (!isPlanActive(plan)) throw planLimit(MCP_UPGRADE_MESSAGE)
    const rows = await dbAll<ApiTokenRow>(
      `SELECT id, workspace_id, name, token_hash, prefix, last_used_at, created_at
       FROM api_tokens
       WHERE workspace_id = ?
       ORDER BY created_at DESC`,
      session.workspace.id,
    )
    return jsonResponse({ tokens: rows.map(toTokenSummary) })
  })
}

export async function createApiToken(request: Request): Promise<Response> {
  return withTokenApp(request, async ({ session, plan, now }) => {
    if (!isPlanActive(plan)) throw planLimit(MCP_UPGRADE_MESSAGE)
    const body = parseWith(createTokenSchema, await readJson(request, 8 * 1024))

    const countRow = await dbFirst<{ count: number }>(
      'SELECT COUNT(*) AS count FROM api_tokens WHERE workspace_id = ?',
      session.workspace.id,
    )
    const count = Number(countRow?.count ?? 0)
    if (count >= MAX_API_TOKENS_PER_WORKSPACE) {
      throw new HttpError(
        409,
        'token_limit',
        `You can have up to ${MAX_API_TOKENS_PER_WORKSPACE} active tokens. Revoke one before creating another.`,
      )
    }

    const id = randomId('tok')
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const rawToken = generateApiToken()
      const prefix = apiTokenPrefix(rawToken)
      const tokenHash = await hashApiToken(rawToken)
      try {
        await dbRun(
          `INSERT INTO api_tokens (id, workspace_id, name, token_hash, prefix, last_used_at, created_at)
           VALUES (?, ?, ?, ?, ?, NULL, ?)`,
          id,
          session.workspace.id,
          body.name,
          tokenHash,
          prefix,
          now,
        )
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error)
        // Extremely unlikely hash collision: retry with a fresh secret.
        if (/UNIQUE constraint failed/i.test(message) && /token_hash/i.test(message) && attempt < 2) continue
        throw error
      }
      // The raw token is returned exactly once and is never stored or logged.
      return jsonResponse({ token: { id, name: body.name, prefix, createdAt: now, rawToken } }, 201)
    }
    throw new Error('Could not generate a unique API token.')
  })
}

export async function revokeApiToken(request: Request, tokenId: string): Promise<Response> {
  return withTokenApp(request, async ({ session }) => {
    const id = (tokenId ?? '').trim()
    if (!id || id.length > 100) throw new HttpError(404, 'not_found', 'Token not found.')
    const existing = await dbFirst<{ id: string }>(
      'SELECT id FROM api_tokens WHERE id = ? AND workspace_id = ?',
      id,
      session.workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Token not found.')
    await dbRun('DELETE FROM api_tokens WHERE id = ? AND workspace_id = ?', id, session.workspace.id)
    return jsonResponse({ ok: true, id })
  })
}
