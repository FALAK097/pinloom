import { Composio } from '@composio/core'

type RuntimeEnv = {
  DB: D1Database
  CACHE?: KVNamespace
  COMPOSIO_API_KEY?: string
  APP_URL?: string
}

export const COMPOSIO_TOOLKITS = [
  { slug: 'gmail', name: 'Gmail', description: 'Send feedback emails from your own Gmail.' },
  { slug: 'slack', name: 'Slack', description: 'Post a round summary to a Slack channel.' },
  { slug: 'linear', name: 'Linear', description: 'Create a Linear issue from each new round.' },
  { slug: 'github', name: 'GitHub', description: 'Open a GitHub issue for each new round.' },
  { slug: 'notion', name: 'Notion', description: 'Add a row to a Notion database for each round.' },
  { slug: 'jira', name: 'Jira', description: 'Create a Jira issue from each new round.' },
] as const

export type ComposioToolkitSlug = (typeof COMPOSIO_TOOLKITS)[number]['slug']

export function isComposioToolkit(value: unknown): value is ComposioToolkitSlug {
  return typeof value === 'string' && COMPOSIO_TOOLKITS.some((toolkit) => toolkit.slug === value)
}

export const COMPOSIO_ACTION_TOOLKITS = ['github', 'linear', 'notion', 'jira', 'slack'] as const
export type ComposioActionToolkit = (typeof COMPOSIO_ACTION_TOOLKITS)[number]

export function isComposioActionToolkit(value: unknown): value is ComposioActionToolkit {
  return typeof value === 'string' && (COMPOSIO_ACTION_TOOLKITS as readonly string[]).includes(value)
}

export type ComposioStoredConfig = Record<string, string>

export type WorkspaceConnection = {
  id: string
  toolkit: string
  status: string
  connectedAccountId: string
  config: ComposioStoredConfig
  createdAt: number
}

/**
 * Tool slugs verified against Composio REST (GET /api/v3/tools/{slug}) on 2026-12-29.
 * Every slug below is a non-destructive create/send tool.
 */
export const COMPOSIO_ROUND_ACTION_SLUGS: Record<ComposioActionToolkit, string> = {
  github: 'GITHUB_CREATE_AN_ISSUE',
  linear: 'LINEAR_CREATE_LINEAR_ISSUE',
  notion: 'NOTION_INSERT_ROW_DATABASE',
  jira: 'JIRA_CREATE_ISSUE',
  slack: 'SLACK_SEND_MESSAGE',
}

const NOTION_LOOKUP_TOOL_SLUG = 'NOTION_FETCH_DATABASE'

export class ComposioNotConfiguredError extends Error {
  constructor() {
    super('Composio is not configured for this deployment.')
    this.name = 'ComposioNotConfiguredError'
  }
}

export class ComposioConfigError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ComposioConfigError'
  }
}

const GITHUB_OWNER_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/
const GITHUB_REPO_RE = /^[A-Za-z0-9._-]{1,100}$/
const LINEAR_TEAM_RE = /^[A-Za-z0-9_-]{1,80}$/
const NOTION_ID_RE = /^[0-9a-fA-F]{32}$|^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/
const JIRA_PROJECT_KEY_RE = /^[A-Z][A-Z0-9_]{1,9}$/
const JIRA_ISSUE_TYPE_RE = /^[A-Za-z][A-Za-z0-9 _-]{0,40}$/
const JIRA_CLOUD_ID_RE = /^[A-Za-z0-9-]{1,64}$/
const SLACK_CHANNEL_ID_RE = /^[CGD][A-Z0-9]{6,}$/
const SLACK_CHANNEL_NAME_RE = /^[a-z0-9][a-z0-9_-]{0,79}$/

const CONFIG_KEYS: Record<ComposioActionToolkit, readonly string[]> = {
  github: ['owner', 'repo'],
  linear: ['teamId'],
  notion: ['databaseId'],
  jira: ['projectKey', 'issueType', 'cloudId'],
  slack: ['channel'],
}

function readConfigObject(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ComposioConfigError('Send settings as an object.')
  }
  const object = input as Record<string, unknown>
  if (Object.keys(object).length > 8) {
    throw new ComposioConfigError('Too many settings.')
  }
  return object
}

function assertAllowedKeys(object: Record<string, unknown>, toolkit: ComposioActionToolkit) {
  const allowed = CONFIG_KEYS[toolkit]
  for (const key of Object.keys(object)) {
    if (!allowed.includes(key)) {
      throw new ComposioConfigError('Unknown setting for this app.')
    }
  }
}

function requiredSetting(object: Record<string, unknown>, key: string, message: string): string {
  const value = object[key]
  if (typeof value !== 'string') throw new ComposioConfigError(message)
  const trimmed = value.trim()
  if (!trimmed) throw new ComposioConfigError(message)
  if (trimmed.length > 200) throw new ComposioConfigError('That setting is too long.')
  return trimmed
}

function optionalSetting(object: Record<string, unknown>, key: string): string {
  const value = object[key]
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') throw new ComposioConfigError('Settings must be text values.')
  const trimmed = value.trim()
  if (trimmed.length > 200) throw new ComposioConfigError('That setting is too long.')
  return trimmed
}

/**
 * Validates and normalizes per-app settings. Only whitelisted keys are stored.
 * Throws ComposioConfigError with a short user-facing message on bad input.
 */
export function validateComposioConfig(toolkit: ComposioActionToolkit, input: unknown): ComposioStoredConfig {
  const object = readConfigObject(input)
  assertAllowedKeys(object, toolkit)

  if (toolkit === 'github') {
    const owner = requiredSetting(object, 'owner', 'Enter the GitHub repository as owner/repo.')
    const repo = requiredSetting(object, 'repo', 'Enter the GitHub repository as owner/repo.')
    if (!GITHUB_OWNER_RE.test(owner)) {
      throw new ComposioConfigError('Use a valid GitHub owner, like studio or your username.')
    }
    if (!GITHUB_REPO_RE.test(repo) || repo === '.' || repo === '..') {
      throw new ComposioConfigError('Use a valid GitHub repository name, like website or my-site.')
    }
    return { owner, repo }
  }

  if (toolkit === 'linear') {
    const teamId = requiredSetting(object, 'teamId', 'Enter a Linear team ID.')
    if (!LINEAR_TEAM_RE.test(teamId)) {
      throw new ComposioConfigError('Use a Linear team ID with letters, numbers, dashes, or underscores.')
    }
    return { teamId }
  }

  if (toolkit === 'notion') {
    const databaseId = requiredSetting(object, 'databaseId', 'Enter a Notion database ID.')
    if (!NOTION_ID_RE.test(databaseId)) {
      throw new ComposioConfigError('Use a Notion database ID with 32 letters and numbers.')
    }
    const hex = databaseId.replace(/-/g, '').toLowerCase()
    return {
      databaseId: `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`,
    }
  }

  if (toolkit === 'jira') {
    const projectKey = requiredSetting(object, 'projectKey', 'Enter a Jira project key, like PROJ.').toUpperCase()
    if (!JIRA_PROJECT_KEY_RE.test(projectKey)) {
      throw new ComposioConfigError('Use a Jira project key like PROJ (2 to 10 letters or numbers).')
    }
    const config: ComposioStoredConfig = { projectKey }
    const issueType = optionalSetting(object, 'issueType')
    if (issueType) {
      if (!JIRA_ISSUE_TYPE_RE.test(issueType)) {
        throw new ComposioConfigError('Use a Jira issue type like Bug, Task, or Story.')
      }
      config.issueType = issueType
    }
    const cloudId = optionalSetting(object, 'cloudId')
    if (cloudId) {
      if (!JIRA_CLOUD_ID_RE.test(cloudId)) {
        throw new ComposioConfigError('Use a Jira cloud ID with letters, numbers, and dashes.')
      }
      config.cloudId = cloudId
    }
    return config
  }

  // Slack
  let channel = requiredSetting(object, 'channel', 'Enter a Slack channel name or ID.').replace(/^#/, '')
  if (!SLACK_CHANNEL_ID_RE.test(channel)) {
    channel = channel.toLowerCase()
    if (!SLACK_CHANNEL_NAME_RE.test(channel)) {
      throw new ComposioConfigError('Use a channel name like general or a channel ID like C0123456789.')
    }
  }
  return { channel }
}

function parseStoredConfig(toolkit: string, raw: string | null | undefined): ComposioStoredConfig {
  if (!raw || !isComposioActionToolkit(toolkit)) return {}
  try {
    return validateComposioConfig(toolkit, JSON.parse(raw) as unknown)
  } catch {
    return {}
  }
}

export function hasCompleteComposioConfig(toolkit: string, config: ComposioStoredConfig | null | undefined): boolean {
  if (!isComposioActionToolkit(toolkit) || !config) return false
  try {
    validateComposioConfig(toolkit, config)
    return true
  } catch {
    return false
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

export async function listWorkspaceConnections(env: RuntimeEnv, workspaceId: string): Promise<WorkspaceConnection[]> {
  const result = await env.DB.prepare(
    'SELECT id, toolkit, status, connected_account_id, config_json, created_at FROM composio_connections WHERE workspace_id = ? ORDER BY created_at DESC',
  )
    .bind(workspaceId)
    .all<{
      id: string
      toolkit: string
      status: string
      connected_account_id: string
      config_json: string | null
      created_at: number
    }>()
  const rows = result.results || []
  return rows.map((row) => ({
    id: row.id,
    toolkit: row.toolkit,
    status: row.status,
    connectedAccountId: row.connected_account_id,
    config: parseStoredConfig(row.toolkit, row.config_json),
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

export async function saveWorkspaceConnectionConfig(
  env: RuntimeEnv,
  workspaceId: string,
  toolkit: string,
  input: unknown,
): Promise<ComposioStoredConfig> {
  if (!isComposioActionToolkit(toolkit)) {
    throw new ComposioConfigError(toolkit === 'gmail' ? 'Gmail does not need any settings.' : 'Choose a supported app.')
  }
  const config = validateComposioConfig(toolkit, input)
  const existing = await env.DB.prepare(
    "SELECT id FROM composio_connections WHERE workspace_id = ? AND toolkit = ? AND status = 'ACTIVE'",
  )
    .bind(workspaceId, toolkit)
    .first<{ id: string }>()
  if (!existing) {
    throw new ComposioConfigError('Connect this app before saving settings.')
  }
  await env.DB.prepare(
    "UPDATE composio_connections SET config_json = ? WHERE workspace_id = ? AND toolkit = ? AND status = 'ACTIVE'",
  )
    .bind(JSON.stringify(config), workspaceId, toolkit)
    .run()
  return config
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

function sessionConfig(toolkit: ComposioToolkitSlug, accountId: string, enabledTools: string[]) {
  return {
    toolkits: [toolkit],
    connectedAccounts: { [toolkit]: accountId },
    tools: { [toolkit]: { enable: enabledTools } },
    manageConnections: false,
    tags: { disable: ['destructiveHint'] },
  } as Parameters<Composio['sessions']['create']>[1]
}

function resultSucceeded(result: unknown) {
  if (!result || typeof result !== 'object') return false
  const value = result as { resultType?: string; successful?: boolean }
  return value.resultType === 'completed' || value.successful === true
}

function resultRef(result: unknown): string | null {
  if (!result || typeof result !== 'object') return null
  const logId = (result as { logId?: unknown }).logId
  return typeof logId === 'string' && logId.length > 0 && logId.length <= 200 ? logId : null
}

export type ComposioActionResult =
  | { ok: true; ref: string | null }
  | { ok: false; error: string; ref: string | null }

export async function sendComposioGmail(
  env: RuntimeEnv,
  workspaceId: string,
  input: { to: string; subject: string; text: string },
) {
  try {
    const accountId = await connectedAccount(env, workspaceId, 'gmail')
    if (!accountId) return { ok: false as const, error: 'gmail_not_connected' }
    const composio = composioClient(env)
    const session = await composio.sessions.create(
      composioUserId(workspaceId),
      sessionConfig('gmail', accountId, ['GMAIL_SEND_EMAIL']),
    )
    const result = await session.execute('GMAIL_SEND_EMAIL', {
      recipient_email: input.to,
      subject: input.subject,
      body: input.text,
      is_html: false,
    })
    return resultSucceeded(result)
      ? { ok: true as const, ref: resultRef(result) }
      : { ok: false as const, error: 'composio_failed' }
  } catch (error) {
    return {
      ok: false as const,
      error: error instanceof ComposioNotConfiguredError ? 'composio_not_configured' : 'composio_error',
    }
  }
}

export type ComposioRoundActionInput = {
  title: string
  body: string
  slackText?: string
  slackMarkdown?: string
}

function notionTitlePropertyName(result: unknown): string | null {
  const data = (result as { data?: unknown } | undefined)?.data
  if (!data || typeof data !== 'object') return null
  const candidates: unknown[] = [data]
  const record = data as Record<string, unknown>
  if (record.response_data && typeof record.response_data === 'object') candidates.push(record.response_data)
  if (record.data && typeof record.data === 'object') candidates.push(record.data)
  for (const candidate of candidates) {
    const properties = (candidate as { properties?: unknown }).properties
    if (!properties || typeof properties !== 'object' || Array.isArray(properties)) continue
    for (const [name, definition] of Object.entries(properties as Record<string, unknown>)) {
      if (definition && typeof definition === 'object' && (definition as { type?: unknown }).type === 'title') {
        return name
      }
    }
  }
  return null
}

function buildNotionBlocks(body: string): Array<{ content: string; block_property: string }> {
  const blocks: Array<{ content: string; block_property: string }> = []
  for (const rawLine of body.split(/\r?\n/)) {
    if (blocks.length >= 80) break
    const line = rawLine.trim()
    if (!line) continue
    let content = line
    let block_property = 'paragraph'
    if (/^#{1,3}\s+/.test(line)) {
      block_property = 'heading_2'
      content = line.replace(/^#{1,3}\s+/, '')
    } else if (/^[-*]\s+/.test(line)) {
      block_property = 'bulleted_list_item'
      content = line.replace(/^[-*]\s+/, '')
    } else if (/^\d+\.\s+/.test(line)) {
      block_property = 'numbered_list_item'
      content = line.replace(/^\d+\.\s+/, '')
    }
    if (content.length > 1900) content = `${content.slice(0, 1897)}...`
    blocks.push({ content, block_property })
  }
  return blocks
}

/**
 * Runs the single allow-listed, non-destructive action for a connected Composio app.
 * The session is pinned to the workspace connected account, disables destructive tools,
 * and only enables the exact tool slug this action needs. Never throws.
 */
export async function runComposioRoundAction(
  env: RuntimeEnv,
  workspaceId: string,
  toolkit: ComposioActionToolkit,
  config: ComposioStoredConfig,
  input: ComposioRoundActionInput,
): Promise<ComposioActionResult> {
  try {
    const accountId = await connectedAccount(env, workspaceId, toolkit)
    if (!accountId) return { ok: false, error: `${toolkit}_not_connected`, ref: null }
    if (!hasCompleteComposioConfig(toolkit, config)) return { ok: false, error: 'config_incomplete', ref: null }
    const composio = composioClient(env)
    const userId = composioUserId(workspaceId)

    if (toolkit === 'github') {
      const session = await composio.sessions.create(
        userId,
        sessionConfig('github', accountId, [COMPOSIO_ROUND_ACTION_SLUGS.github]),
      )
      const result = await session.execute(COMPOSIO_ROUND_ACTION_SLUGS.github, {
        owner: config.owner,
        repo: config.repo,
        title: input.title,
        body: input.body,
      })
      return resultSucceeded(result)
        ? { ok: true, ref: resultRef(result) }
        : { ok: false, error: 'composio_failed', ref: resultRef(result) }
    }

    if (toolkit === 'linear') {
      const session = await composio.sessions.create(
        userId,
        sessionConfig('linear', accountId, [COMPOSIO_ROUND_ACTION_SLUGS.linear]),
      )
      const result = await session.execute(COMPOSIO_ROUND_ACTION_SLUGS.linear, {
        team_id: config.teamId,
        title: input.title,
        description: input.body,
      })
      return resultSucceeded(result)
        ? { ok: true, ref: resultRef(result) }
        : { ok: false, error: 'composio_failed', ref: resultRef(result) }
    }

    if (toolkit === 'jira') {
      const session = await composio.sessions.create(
        userId,
        sessionConfig('jira', accountId, [COMPOSIO_ROUND_ACTION_SLUGS.jira]),
      )
      const result = await session.execute(
        COMPOSIO_ROUND_ACTION_SLUGS.jira,
        config.issueType
          ? {
              project_key: config.projectKey,
              summary: input.title,
              description: input.body,
              issue_type: config.issueType,
            }
          : {
              project_key: config.projectKey,
              summary: input.title,
              description: input.body,
            },
      )
      return resultSucceeded(result)
        ? { ok: true, ref: resultRef(result) }
        : { ok: false, error: 'composio_failed', ref: resultRef(result) }
    }

    if (toolkit === 'slack') {
      const session = await composio.sessions.create(
        userId,
        sessionConfig('slack', accountId, [COMPOSIO_ROUND_ACTION_SLUGS.slack]),
      )
      const result = await session.execute(COMPOSIO_ROUND_ACTION_SLUGS.slack, {
        channel: config.channel,
        text: input.slackText ?? `${input.title}\n\n${input.body}`,
        markdown_text: input.slackMarkdown ?? input.body,
      })
      return resultSucceeded(result)
        ? { ok: true, ref: resultRef(result) }
        : { ok: false, error: 'composio_failed', ref: resultRef(result) }
    }

    // Notion: look up the database title property name, then insert the row.
    const session = await composio.sessions.create(
      userId,
      sessionConfig('notion', accountId, [COMPOSIO_ROUND_ACTION_SLUGS.notion, NOTION_LOOKUP_TOOL_SLUG]),
    )
    let titleProperty = 'Name'
    try {
      const meta = await session.execute(NOTION_LOOKUP_TOOL_SLUG, { database_id: config.databaseId })
      titleProperty = notionTitlePropertyName(meta) ?? titleProperty
    } catch {
      // Fall back to the default Notion title property if the lookup fails.
    }
    const result = await session.execute(COMPOSIO_ROUND_ACTION_SLUGS.notion, {
      database_id: config.databaseId,
      properties: [{ name: titleProperty, type: 'title', value: input.title }],
      child_blocks: buildNotionBlocks(input.body),
    })
    return resultSucceeded(result)
      ? { ok: true, ref: resultRef(result) }
      : { ok: false, error: 'composio_failed', ref: resultRef(result) }
  } catch (error) {
    return {
      ok: false,
      error: error instanceof ComposioNotConfiguredError ? 'composio_not_configured' : 'composio_error',
      ref: null,
    }
  }
}

export async function createComposioIssue(
  env: RuntimeEnv,
  workspaceId: string,
  toolkit: 'linear' | 'github' | 'jira' | 'notion',
  input: { title: string; body: string },
) {
  const row = await env.DB.prepare(
    "SELECT config_json FROM composio_connections WHERE workspace_id = ? AND toolkit = ? AND status = 'ACTIVE'",
  )
    .bind(workspaceId, toolkit)
    .first<{ config_json: string | null }>()
  if (!row) return { ok: false as const, error: `${toolkit}_not_connected` }
  const config = parseStoredConfig(toolkit, row.config_json)
  if (!hasCompleteComposioConfig(toolkit, config)) return { ok: false as const, error: 'config_incomplete' }
  const result = await runComposioRoundAction(env, workspaceId, toolkit, config, input)
  return result.ok
    ? { ok: true as const, ref: result.ref }
    : { ok: false as const, error: result.error }
}
