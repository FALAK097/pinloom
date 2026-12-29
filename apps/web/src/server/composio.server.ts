import { Composio } from '@composio/core'

type RuntimeEnv = {
  DB: D1Database
  CACHE?: KVNamespace
  COMPOSIO_API_KEY?: string
  APP_URL?: string
}

export const COMPOSIO_TOOLKITS = [
  { slug: 'gmail', name: 'Gmail', description: 'Send feedback emails from your own Gmail.' },
  { slug: 'slack', name: 'Slack', description: 'Connect your Slack workspace for agent handoff.' },
  { slug: 'linear', name: 'Linear', description: 'Connect Linear for agent workflows.' },
  { slug: 'github', name: 'GitHub', description: 'Connect GitHub for agent workflows.' },
  { slug: 'notion', name: 'Notion', description: 'Connect Notion for agent workflows.' },
  { slug: 'jira', name: 'Jira', description: 'Connect Jira for agent workflows.' },
] as const

export type ComposioToolkitSlug = (typeof COMPOSIO_TOOLKITS)[number]['slug']

export function isComposioToolkit(value: unknown): value is ComposioToolkitSlug {
  return typeof value === 'string' && COMPOSIO_TOOLKITS.some((toolkit) => toolkit.slug === value)
}

export class ComposioNotConfiguredError extends Error {
  constructor() {
    super('Composio is not configured for this deployment.')
    this.name = 'ComposioNotConfiguredError'
  }
}

function composioClient(env: RuntimeEnv) {
  const key = env.COMPOSIO_API_KEY?.trim()
  if (!key) throw new ComposioNotConfiguredError()
  if (key.startsWith('uak_')) {
    return new Composio({ apiKey: null, userApiKey: key })
  }
  return new Composio({ apiKey: key })
}

function appUrl(env: RuntimeEnv) {
  return (env.APP_URL || 'https://pinloom.morrowoodstudio.dev').replace(/\/$/, '')
}

export function composioUserId(workspaceId: string) {
  return `org_${workspaceId}`
}

export async function listWorkspaceConnections(env: RuntimeEnv, workspaceId: string) {
  const result = await env.DB.prepare(
    'SELECT toolkit, status, connected_account_id, created_at FROM composio_connections WHERE workspace_id = ? ORDER BY created_at DESC',
  )
    .bind(workspaceId)
    .all<{ toolkit: string; status: string; connected_account_id: string; created_at: number }>()
  const rows = result.results || []
  return rows.map((row) => ({
    toolkit: row.toolkit,
    status: row.status,
    connectedAccountId: row.connected_account_id,
    createdAt: row.created_at,
  }))
}

export async function saveWorkspaceConnection(
  env: RuntimeEnv,
  workspaceId: string,
  toolkit: string,
  connectedAccountId: string,
) {
  const now = Date.now()
  await env.DB.prepare(
    `INSERT INTO composio_connections (id, workspace_id, toolkit, connected_account_id, status, created_at)
     VALUES (?, ?, ?, ?, 'ACTIVE', ?)
     ON CONFLICT(workspace_id, toolkit) DO UPDATE SET
       connected_account_id = excluded.connected_account_id,
       status = excluded.status`,
  )
    .bind(`cmp_${crypto.randomUUID()}`, workspaceId, toolkit, connectedAccountId, now)
    .run()
}

export async function startComposioConnect(env: RuntimeEnv, workspaceId: string, toolkit: ComposioToolkitSlug) {
  const composio = composioClient(env)
  if (!env.CACHE) throw new ComposioNotConfiguredError()
  const state = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '').slice(0, 8)
  await env.CACHE.put(
    `composio:connect:${state}`,
    JSON.stringify({ workspaceId, toolkit, createdAt: Date.now() }),
    { expirationTtl: 900 },
  )
  const session = await composio.sessions.create(composioUserId(workspaceId), { manageConnections: false })
  const request = await session.authorize(toolkit, {
    callbackUrl: `${appUrl(env)}/api/integrations/composio/callback?state=${encodeURIComponent(state)}`,
  })
  return { redirectUrl: request.redirectUrl }
}

export async function completeComposioConnect(env: RuntimeEnv, state: string) {
  if (!env.CACHE) throw new ComposioNotConfiguredError()
  const key = `composio:connect:${state}`
  const raw = await env.CACHE.get(key)
  if (!raw) return { ok: false as const, error: 'expired' }
  await env.CACHE.delete(key)
  let parsed: { workspaceId?: string; toolkit?: string }
  try {
    parsed = JSON.parse(raw) as { workspaceId?: string; toolkit?: string }
  } catch {
    return { ok: false as const, error: 'invalid_state' }
  }
  if (!parsed.workspaceId || !isComposioToolkit(parsed.toolkit)) {
    return { ok: false as const, error: 'invalid_state' }
  }
  const composio = composioClient(env)
  const accounts = await composio.connectedAccounts.list({
    userIds: [composioUserId(parsed.workspaceId)],
    toolkitSlugs: [parsed.toolkit],
    limit: 20,
  })
  const items = accounts.items || []
  const active = items.find((account) => account.status === 'ACTIVE')
  if (!active) return { ok: false as const, error: 'not_connected', toolkit: parsed.toolkit }
  await saveWorkspaceConnection(env, parsed.workspaceId, parsed.toolkit, active.id)
  return { ok: true as const, toolkit: parsed.toolkit, workspaceId: parsed.workspaceId }
}

async function connectedAccount(env: RuntimeEnv, workspaceId: string, toolkit: string) {
  const row = await env.DB.prepare(
    "SELECT connected_account_id FROM composio_connections WHERE workspace_id = ? AND toolkit = ? AND status = 'ACTIVE'",
  )
    .bind(workspaceId, toolkit)
    .first<{ connected_account_id: string }>()
  return row?.connected_account_id || null
}

function resultSucceeded(result: unknown) {
  if (!result || typeof result !== 'object') return false
  const value = result as { resultType?: string; successful?: boolean }
  return value.resultType === 'completed' || value.successful === true
}

export async function sendComposioGmail(
  env: RuntimeEnv,
  workspaceId: string,
  input: { to: string; subject: string; text: string },
) {
  try {
    const accountId = await connectedAccount(env, workspaceId, 'gmail')
    if (!accountId) return { ok: false as const, error: 'gmail_not_connected' }
    const composio = composioClient(env)
    const session = await composio.sessions.create(composioUserId(workspaceId), {
      toolkits: ['gmail'],
      connectedAccounts: { gmail: accountId },
      tools: { gmail: { enable: ['GMAIL_SEND_EMAIL'] } },
      manageConnections: false,
      tags: { disable: ['destructiveHint'] },
    } as Parameters<Composio['sessions']['create']>[1])
    const result = await session.execute('GMAIL_SEND_EMAIL', {
      recipient_email: input.to,
      subject: input.subject,
      body: input.text,
      is_html: false,
    })
    const ok = resultSucceeded(result)
    const anyResult = result as { logId?: string; error?: string } | undefined
    return ok
      ? { ok: true as const, ref: anyResult?.logId }
      : { ok: false as const, error: 'composio_failed' }
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof ComposioNotConfiguredError ? 'composio_not_configured' : 'composio_error',
    }
  }
}

export async function createComposioIssue(
  env: RuntimeEnv,
  workspaceId: string,
  toolkit: 'linear' | 'github' | 'jira' | 'notion',
  input: { title: string; body: string },
) {
  try {
    const accountId = await connectedAccount(env, workspaceId, toolkit)
    if (!accountId) return { ok: false as const, error: `${toolkit}_not_connected` }
    const composio = composioClient(env)
    const session = await composio.sessions.create(composioUserId(workspaceId), {
      toolkits: [toolkit],
      connectedAccounts: { [toolkit]: accountId },
      manageConnections: false,
      tags: { disable: ['destructiveHint'] },
    } as Parameters<Composio['sessions']['create']>[1])
    if (toolkit === 'github') {
      const result = await session.execute('GITHUB_CREATE_AN_ISSUE', {
        owner: input.title.split('/')[0],
        repo: input.title.split('/')[1] || '',
        title: input.title,
        body: input.body,
      })
      return resultSucceeded(result) ? { ok: true as const } : { ok: false as const, error: 'composio_failed' }
    }
    return { ok: false as const, error: 'not_implemented' }
  } catch {
    return { ok: false as const, error: 'composio_error' }
  }
}
