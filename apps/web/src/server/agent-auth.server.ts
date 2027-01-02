import { sha256Hex } from './crypto.server'
import { dbFirst, dbRun, type WorkspaceRow } from './db.server'
import { effectivePlan, isPlanActive, type PlanTier } from './entitlements.server'

// ---------------------------------------------------------------------------
// Workspace-scoped agent bearer tokens (`plm_*`).
//
// A single token works across the whole product: the remote MCP server
// (`/api/mcp`), the REST app API (`/api/app/*`), `/api/auth/me`, and agent
// discovery endpoints. Tokens are stored as SHA-256 hashes and are bound to
// exactly one workspace.
// ---------------------------------------------------------------------------

export const API_TOKEN_PREFIX = 'plm_'
export const API_TOKEN_RE = /^plm_[A-Za-z0-9_-]{43}$/
const BEARER_RE = /^Bearer\s+(\S+)$/i

export const AGENT_UPGRADE_MESSAGE =
  'Agent access and API tokens require an active Pinloom Pro workspace ($19 one-time or $5/month, 7-day refund policy) - or self-host for free under MIT.'

export type AgentAuth = {
  tokenId: string
  tokenName: string
  workspace: WorkspaceRow
  plan: PlanTier
  user: {
    id: string
    name: string
    email: string
  }
  role: string
  /** Null for manually created tokens (full access), or the granted OAuth scopes. */
  scopes: string[] | null
}

export const SUPPORTED_OAUTH_SCOPES = [
  'read',
  'notes:write',
  'client:reply',
  'admin',
  'destructive',
] as const

export function tokenHasScope(scopes: string[] | null, required: string): boolean {
  if (scopes === null) return true
  if (scopes.includes(required)) return true
  if (scopes.includes('admin') && (required === 'read' || required === 'notes:write' || required === 'client:reply')) {
    return true
  }
  return false
}

function parseScopes(raw: unknown): string[] | null {
  if (raw === null || raw === undefined) return null
  if (typeof raw !== 'string') return []
  if (!raw.trim()) return []
  const parsed = raw
    .split(',')
    .map((item) => item.trim())
    .filter((item): item is (typeof SUPPORTED_OAUTH_SCOPES)[number] =>
      (SUPPORTED_OAUTH_SCOPES as readonly string[]).includes(item),
    )
  // A stored but unrecognized scope list must deny access, never fall back to full access.
  return Array.from(new Set(parsed))
}

export type AgentAuthResult =
  | { ok: true; auth: AgentAuth }
  | { ok: false; status: 401 | 403; code: string; message: string; upgrade?: boolean }

type AgentTokenLookupRow = WorkspaceRow & {
  t_id: string
  t_name: string | null
  t_scopes: string | null
  t_last_used_at: number | null
  u_id: string | null
  u_name: string | null
  u_email: string | null
  m_role: string | null
}

export function hasBearerAuth(request: Request): boolean {
  return BEARER_RE.test((request.headers.get('authorization') ?? '').trim())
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

function workspaceFromTokenRow(row: AgentTokenLookupRow): WorkspaceRow {
  return {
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
    first_paid_at: row.first_paid_at ?? null,
    last_payment_at: row.last_payment_at ?? null,
    created_at: row.created_at,
  }
}

export async function authenticateAgentToken(
  request: Request,
  now: number = Date.now(),
  options: { requireActivePlan?: boolean } = {},
): Promise<AgentAuthResult> {
  const rawToken = extractBearerToken(request)
  if (!rawToken) {
    return {
      ok: false,
      status: 401,
      code: 'unauthorized',
      message: 'Missing or invalid API token. Send Authorization: Bearer plm_...',
    }
  }

  const tokenHash = await sha256Hex(rawToken)
  const row = await dbFirst<AgentTokenLookupRow>(
    `SELECT t.id AS t_id, t.name AS t_name, t.scopes AS t_scopes, t.last_used_at AS t_last_used_at,
       w.*,
       COALESCE(cu.id, u.id) AS u_id,
       COALESCE(cu.name, u.name) AS u_name,
       COALESCE(cu.email, u.email) AS u_email,
       COALESCE(cm.role, m.role) AS m_role
     FROM api_tokens t
     JOIN workspaces w ON w.id = t.workspace_id
     LEFT JOIN workspace_members cm ON cm.workspace_id = w.id AND cm.user_id = t.created_by_user_id
     LEFT JOIN users cu ON cu.id = cm.user_id
     LEFT JOIN workspace_members m ON m.workspace_id = w.id
     LEFT JOIN users u ON u.id = m.user_id
     WHERE t.token_hash = ?
     ORDER BY
       CASE WHEN m.user_id IS NOT NULL AND m.user_id = t.created_by_user_id THEN 0 ELSE 1 END,
       CASE UPPER(COALESCE(m.role, '')) WHEN 'OWNER' THEN 0 WHEN 'ADMIN' THEN 1 ELSE 2 END,
       m.created_at ASC
     LIMIT 1`,
    tokenHash,
  )
  if (!row) {
    return { ok: false, status: 401, code: 'unauthorized', message: 'Invalid or revoked API token.' }
  }

  const workspace = workspaceFromTokenRow(row)
  const plan = effectivePlan(workspace, now)
  if (options.requireActivePlan && !isPlanActive(plan)) {
    return {
      ok: false,
      status: 403,
      code: 'plan_limit',
      message: AGENT_UPGRADE_MESSAGE,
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
      user: {
        id: row.u_id ?? workspace.id,
        name: row.u_name ?? ((row.t_name ?? '').trim() ? `Pinloom agent (${(row.t_name ?? '').trim()})` : 'Pinloom agent'),
        email: row.u_email ?? 'agent@pinloom.local',
      },
      role: (row.m_role || 'OWNER').toUpperCase(),
      scopes: parseScopes(row.t_scopes),
    },
  }
}
