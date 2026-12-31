import { z } from 'zod'

import {
  AGENT_UPGRADE_MESSAGE,
  API_TOKEN_PREFIX,
  authenticateAgentToken,
  hasBearerAuth,
  type AgentAuth,
  type AgentAuthResult,
} from './agent-auth.server'
import { recordAuditEvent } from './audit.server'
import { requireSession, type SessionContext } from './auth.server'
import { randomId, randomToken, sha256Hex } from './crypto.server'
import { dbAll, dbFirst, dbRun } from './db.server'
import { effectivePlan, isPlanActive, planLimit, type PlanTier } from './entitlements.server'
import { getAppUrl } from './env.server'
import { HttpError, isSameOrigin, jsonResponse, parseWith, readJson, toErrorResponse } from './http.server'

const MAX_API_TOKENS_PER_WORKSPACE = 10
const API_TOKEN_NAME_MAX = 60

type ApiTokenRow = {
  id: string
  workspace_id: string
  name: string | null
  token_hash: string
  prefix: string | null
  last_used_at: number | null
  created_at: number
}

type ApiTokenSummary = {
  id: string
  name: string
  prefix: string
  lastUsedAt: number | null
  createdAt: number
}

export type TokenAuth = AgentAuth
export type TokenAuthResult = AgentAuthResult

function generateApiToken(): string {
  return `${API_TOKEN_PREFIX}${randomToken(32)}`
}

function apiTokenPrefix(rawToken: string): string {
  return rawToken.slice(0, 8)
}

function hashApiToken(rawToken: string): Promise<string> {
  return sha256Hex(rawToken)
}

export async function authenticateMcpBearer(request: Request, now: number = Date.now()): Promise<TokenAuthResult> {
  return authenticateAgentToken(request, now, { requireActivePlan: true })
}

// ---------------------------------------------------------------------------
// Token management (session or agent bearer auth, Pro / self-hosted only)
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
    if (
      request.method !== 'GET' &&
      request.method !== 'HEAD' &&
      !hasBearerAuth(request) &&
      !isSameOrigin(request, getAppUrl())
    ) {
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
    if (!isPlanActive(plan)) throw planLimit(AGENT_UPGRADE_MESSAGE)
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
    if (!isPlanActive(plan)) throw planLimit(AGENT_UPGRADE_MESSAGE)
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
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: { id: session.user.id, name: session.user.name, email: session.user.email },
        action: 'api_key.created',
        targetType: 'api_token',
        targetId: id,
        summary: `Created API key ${body.name}`,
        createdAt: now,
      })
      return jsonResponse({ token: { id, name: body.name, prefix, createdAt: now, rawToken } }, 201)
    }
    throw new Error('Could not generate a unique API token.')
  })
}

export async function revokeApiToken(request: Request, tokenId: string): Promise<Response> {
  return withTokenApp(request, async ({ session, now }) => {
    const id = (tokenId ?? '').trim()
    if (!id || id.length > 100) throw new HttpError(404, 'not_found', 'Token not found.')
    const existing = await dbFirst<{ id: string; name: string | null }>(
      'SELECT id, name FROM api_tokens WHERE id = ? AND workspace_id = ?',
      id,
      session.workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Token not found.')
    await dbRun('DELETE FROM api_tokens WHERE id = ? AND workspace_id = ?', id, session.workspace.id)
    await recordAuditEvent({
      workspaceId: session.workspace.id,
      actor: { id: session.user.id, name: session.user.name, email: session.user.email },
      action: 'api_key.revoked',
      targetType: 'api_token',
      targetId: id,
      summary: `Revoked API key ${existing.name || 'token'}`,
      createdAt: now,
    })
    return jsonResponse({ ok: true, id })
  })
}
