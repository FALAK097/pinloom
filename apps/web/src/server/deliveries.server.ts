import { randomId, randomUUID } from './crypto.server'
import { parseJson, type IntegrationRow, type NoteRow, type ProjectRow, type RoundRow } from './db.server'
import { roundSummaryEmail } from './email-templates.server'
import { sendPlatformEmail } from './email.server'
import { getAppUrl, type AppEnv } from './env.server'
import {
  hasCompleteComposioConfig,
  isComposioActionToolkit,
  listWorkspaceConnections,
  runComposioRoundAction,
  type ComposioActionToolkit,
  type WorkspaceConnection,
} from './composio.server'
import { sendSignedWebhook, validateWebhookTargetUrl } from './webhooks.server'

type IntegrationConfig = { to?: string; signingSecret?: string }

type SendResult = {
  ok: boolean
  errorCode?: string
  providerRef?: string | null
}

type QueryableEnv = Pick<AppEnv, 'DB'>

async function first<T>(api: QueryableEnv, sql: string, ...params: (string | number | null)[]): Promise<T | null> {
  const row = await api.DB.prepare(sql)
    .bind(...params)
    .first<T>()
  return row ?? null
}

async function all<T>(api: QueryableEnv, sql: string, ...params: (string | number | null)[]): Promise<T[]> {
  const result = await api.DB.prepare(sql)
    .bind(...params)
    .all<T>()
  return result.results ?? []
}

async function run(api: QueryableEnv, sql: string, ...params: (string | number | null)[]): Promise<D1Result> {
  return api.DB.prepare(sql)
    .bind(...params)
    .run()
}

function escapeSlack(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function truncate(value: string, max: number): string {
  if (value.length <= max) return value
  if (max <= 3) return value.slice(0, max)
  return `${value.slice(0, max - 3).trimEnd()}...`
}

function singleLine(value: string, max: number): string {
  return truncate(value.replace(/\s+/g, ' ').trim(), max)
}

function isSlackWebhook(url: string | null | undefined): url is string {
  return typeof url === 'string' && url.startsWith('https://hooks.slack.com/services/') && url.length <= 500
}

function isGoogleChatWebhook(url: string | null | undefined): url is string {
  return (
    typeof url === 'string' &&
    url.startsWith('https://chat.googleapis.com/v1/spaces/') &&
    url.includes('/messages') &&
    url.length <= 1000
  )
}

async function postJson(
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<{ ok: boolean; status: number; json: unknown } | { networkError: true }> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    })
    const text = await response.text().catch(() => '')
    let json: unknown = null
    if (text) {
      try {
        json = JSON.parse(text) as unknown
      } catch {
        json = null
      }
    }
    return { ok: response.ok, status: response.status, json }
  } catch {
    return { networkError: true }
  }
}

function providerRefFrom(json: unknown, key: string): string | null {
  if (!json || typeof json !== 'object') return null
  const value = (json as Record<string, unknown>)[key]
  return typeof value === 'string' && value.length > 0 && value.length <= 200 ? value : null
}

async function sendRoundEmail(
  api: AppEnv,
  input: { to: string; subject: string; html: string; text: string; workspaceId?: string; template: string },
): Promise<SendResult> {
  const result = await sendPlatformEmail(api, {
    to: input.to,
    subject: input.subject,
    html: input.html,
    text: input.text,
    template: input.template,
    workspaceId: input.workspaceId,
    allowComposioFallback: true,
  })
  if (result.ok) return { ok: true, providerRef: result.providerRef ?? result.provider ?? null }
  return { ok: false, errorCode: result.error ?? 'send_failed' }
}

function buildRoundEmail(project: ProjectRow, notes: NoteRow[], appUrl: string, kind: 'email' | 'test', workspaceName?: string) {
  return roundSummaryEmail({
    projectName: project.name,
    notes: notes.map((note) => ({
      ordinal: note.ordinal,
      type: note.type,
      text: note.text,
      selector: note.selector,
      url: note.url,
    })),
    workspaceName,
    appUrl,
    kind,
  })
}

function buildRoundSlackPayload(projectName: string, notes: NoteRow[], appUrl: string) {
  const count = notes.length
  const header = singleLine(`New feedback for ${projectName}`, 150)
  const lines = notes.map((note) => {
    const text = escapeSlack(singleLine(note.text, 300))
    const selector = escapeSlack(singleLine(note.selector ?? 'n/a', 120))
    return `*#${note.ordinal} [${escapeSlack(note.type)}]* ${text} - \`${selector}\``
  })
  let sectionText = lines.join('\n')
  if (sectionText.length > 2800) {
    sectionText = `${truncate(sectionText, 2700)}\n...${count} notes total in Pinloom.`
  }
  return {
    text: `New feedback for ${projectName}: ${count} ${count === 1 ? 'note' : 'notes'}`,
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: header } },
      { type: 'section', text: { type: 'mrkdwn', text: sectionText || 'No note text.' } },
      { type: 'context', elements: [{ type: 'mrkdwn', text: `View in Pinloom: ${appUrl}/app` }] },
    ],
  }
}

function buildRoundGoogleChatText(projectName: string, notes: NoteRow[], appUrl: string) {
  const count = notes.length
  const lines = [`New feedback for ${projectName} (${count} ${count === 1 ? 'note' : 'notes'})`, '']
  for (const note of notes) {
    lines.push(`${note.ordinal}. [${note.type}] ${singleLine(note.text, 400)}`)
    lines.push(`   Selector: ${singleLine(note.selector ?? 'n/a', 200)}`)
  }
  lines.push('', `View in Pinloom: ${appUrl}/app`)
  return truncate(lines.join('\n'), 4000)
}

function buildTestSlackPayload() {
  return {
    text: 'Pinloom test: your Slack integration is connected.',
    blocks: [
      { type: 'header', text: { type: 'plain_text', text: 'Pinloom is connected' } },
      {
        type: 'section',
        text: { type: 'mrkdwn', text: 'This channel will get a message whenever a client sends new feedback.' },
      },
    ],
  }
}

function buildWebhookRoundPayload(
  project: ProjectRow,
  round: RoundRow,
  notes: NoteRow[],
  workspaceId: string,
) {
  const clientName = round.reviewer_name ?? null
  return {
    event: 'review.round',
    workspaceId,
    project: {
      id: project.id,
      name: project.name,
      siteUrl: project.site_url,
    },
    round: {
      id: round.id,
      reviewerName: round.reviewer_name ?? null,
      createdAt: round.created_at,
    },
    notes: notes.map((note) => ({
      id: note.id,
      ordinal: note.ordinal,
      type: note.type,
      text: note.text,
      url: note.url ?? null,
      selector: note.selector ?? null,
      viewport: note.viewport ?? null,
      clientName,
      createdAt: note.created_at,
    })),
  }
}

function buildWebhookTestPayload(projectName: string) {
  return {
    event: 'integration.test',
    projectName,
    message: 'Pinloom test: your webhook integration is connected. New client feedback will arrive here.',
  }
}

async function sendWebhook(
  url: string,
  payload: unknown,
  signingSecret: string,
  event: string,
): Promise<SendResult> {
  const result = await sendSignedWebhook(url, payload, signingSecret, event)
  if (!result.ok) return { ok: false, errorCode: result.errorCode ?? 'send_failed' }
  return { ok: true, providerRef: null }
}

async function sendSlack(url: string, payload: unknown): Promise<SendResult> {
  const result = await postJson(url, payload)
  if ('networkError' in result) return { ok: false, errorCode: 'network_error' }
  if (!result.ok) return { ok: false, errorCode: `http_${result.status}` }
  return { ok: true, providerRef: null }
}

async function sendGoogleChat(url: string, text: string): Promise<SendResult> {
  const result = await postJson(url, { text })
  if ('networkError' in result) return { ok: false, errorCode: 'network_error' }
  if (!result.ok) return { ok: false, errorCode: `http_${result.status}` }
  return { ok: true, providerRef: providerRefFrom(result.json, 'name') }
}

async function dispatchIntegration(
  integration: IntegrationRow,
  build: {
    email: (to: string) => Promise<SendResult>
    slack: (url: string) => Promise<SendResult>
    googleChat: (url: string) => Promise<SendResult>
    webhook: (url: string, signingSecret: string) => Promise<SendResult>
  },
): Promise<SendResult> {
  try {
    if (integration.kind === 'email') {
      const config = parseJson<IntegrationConfig>(integration.config_json, {})
      const to = typeof config.to === 'string' ? config.to.trim() : ''
      if (!to) return { ok: false, errorCode: 'invalid_integration' }
      return await build.email(to)
    }
    if (integration.kind === 'slack') {
      if (!isSlackWebhook(integration.secret)) return { ok: false, errorCode: 'invalid_integration' }
      return await build.slack(integration.secret)
    }
    if (integration.kind === 'google_chat') {
      if (!isGoogleChatWebhook(integration.secret)) return { ok: false, errorCode: 'invalid_integration' }
      return await build.googleChat(integration.secret)
    }
    if (integration.kind === 'webhook') {
      const url = validateWebhookTargetUrl(integration.secret ?? '')
      if (!url) return { ok: false, errorCode: 'invalid_integration' }
      const config = parseJson<IntegrationConfig>(integration.config_json, {})
      const signingSecret = typeof config.signingSecret === 'string' ? config.signingSecret.trim() : ''
      if (!signingSecret) return { ok: false, errorCode: 'invalid_integration' }
      return await build.webhook(url, signingSecret)
    }
    return { ok: false, errorCode: 'unsupported_channel' }
  } catch {
    return { ok: false, errorCode: 'network_error' }
  }
}

async function claimRoundDelivery(
  api: AppEnv,
  input: { workspaceId: string; roundId: string; integrationId: string; channel: string; idempotencyKey: string; now: number },
): Promise<boolean> {
  const result = await run(
    api,
    `INSERT INTO deliveries (id, workspace_id, round_id, note_id, integration_id, channel, idempotency_key, status, error_code, provider_ref, created_at, updated_at)
     VALUES (?, ?, ?, NULL, ?, ?, ?, 'PENDING', NULL, NULL, ?, ?)
     ON CONFLICT(idempotency_key) DO UPDATE SET
       status = 'PENDING',
       error_code = NULL,
       provider_ref = NULL,
       updated_at = excluded.updated_at
     WHERE deliveries.status = 'FAILED'`,
    randomId('del'),
    input.workspaceId,
    input.roundId,
    input.integrationId,
    input.channel,
    input.idempotencyKey,
    input.now,
    input.now,
  )
  return Number(result.meta?.changes ?? 0) > 0
}

async function finalizeDelivery(api: AppEnv, idempotencyKey: string, result: SendResult, now: number): Promise<void> {
  await run(
    api,
    'UPDATE deliveries SET status = ?, error_code = ?, provider_ref = ?, updated_at = ? WHERE idempotency_key = ?',
    result.ok ? 'SENT' : 'FAILED',
    result.ok ? null : (result.errorCode ?? 'send_failed'),
    result.providerRef ?? null,
    now,
    idempotencyKey,
  )
}

function buildComposioRoundContent(project: ProjectRow, round: RoundRow, notes: NoteRow[], appUrl: string) {
  const count = notes.length
  const noun = count === 1 ? 'note' : 'notes'
  const title = `New feedback for ${project.name}: ${count} ${noun}`
  const lines: string[] = [`## ${title}`, '']
  if (round.reviewer_name) lines.push(`Client: ${singleLine(round.reviewer_name, 120)}`)
  if (project.site_url) lines.push(`Site: ${singleLine(project.site_url, 300)}`)
  lines.push('')
  for (const note of notes) {
    lines.push(`${note.ordinal}. **[${note.type}]** ${singleLine(note.text, 600)}`)
    if (note.url) lines.push(`   - Page: ${singleLine(note.url, 300)}`)
    if (note.selector) lines.push(`   - Element: \`${singleLine(note.selector, 200)}\``)
  }
  lines.push('', `Open the inbox: ${appUrl}/app`)
  const body = truncate(lines.join('\n'), 4000)

  const slackLines = [title, '']
  for (const note of notes) {
    slackLines.push(`${note.ordinal}. [${note.type}] ${singleLine(note.text, 300)}`)
    if (note.url) slackLines.push(`   ${singleLine(note.url, 240)}`)
  }
  slackLines.push('', `Open the inbox: ${appUrl}/app`)
  const slackText = truncate(slackLines.join('\n'), 3900)

  const slackMarkdownLines = [`**${title}**`, '']
  for (const note of notes) {
    slackMarkdownLines.push(`${note.ordinal}. **[${note.type}]** ${singleLine(note.text, 300)}`)
    if (note.url) slackMarkdownLines.push(`   ${singleLine(note.url, 240)}`)
  }
  slackMarkdownLines.push('', `Open the inbox: ${appUrl}/app`)
  const slackMarkdown = truncate(slackMarkdownLines.join('\n'), 3900)

  return { title, body, slackText, slackMarkdown }
}

/**
 * Sends one round of client feedback to every enabled integration on the workspace,
 * plus any connected Composio apps with complete settings.
 * Safe to call after ingest: delivery problems are recorded on delivery rows and never throw
 * for per-integration failures.
 */
export async function deliverRound(api: AppEnv, projectId: string, workspaceId: string, roundId: string): Promise<void> {
  const project = await first<ProjectRow>(api, 'SELECT * FROM projects WHERE id = ? AND workspace_id = ?', projectId, workspaceId)
  if (!project) return
  const round = await first<RoundRow>(api, 'SELECT * FROM rounds WHERE id = ? AND project_id = ?', roundId, projectId)
  if (!round) return
  const notes = await all<NoteRow>(api, 'SELECT * FROM notes WHERE round_id = ? ORDER BY ordinal ASC', roundId)
  if (notes.length === 0) return
  const integrations = await all<IntegrationRow>(
    api,
    'SELECT * FROM integrations WHERE workspace_id = ? AND enabled = 1 ORDER BY created_at ASC',
    workspaceId,
  )

  let composioConnections: Array<WorkspaceConnection & { toolkit: ComposioActionToolkit }> = []
  try {
    const connections = await listWorkspaceConnections(api, workspaceId)
    composioConnections = connections.filter(
      (connection): connection is WorkspaceConnection & { toolkit: ComposioActionToolkit } =>
        connection.status === 'ACTIVE' &&
        isComposioActionToolkit(connection.toolkit) &&
        hasCompleteComposioConfig(connection.toolkit, connection.config),
    )
  } catch (error) {
    console.error('composio_delivery_load_failed', { name: error instanceof Error ? error.name : 'unknown' })
  }
  if (integrations.length === 0 && composioConnections.length === 0) return

  const appUrl = getAppUrl()
  const workspace = await first<{ name: string }>(api, 'SELECT name FROM workspaces WHERE id = ?', workspaceId)
  const emailContent = buildRoundEmail(project, notes, appUrl, 'email', workspace?.name)
  const composioContent = composioConnections.length > 0 ? buildComposioRoundContent(project, round, notes, appUrl) : null

  await Promise.all([
    ...integrations.map(async (integration) => {
      const idempotencyKey = `${roundId}:${integration.id}`
      const now = Date.now()
      let claimed = false
      try {
        claimed = await claimRoundDelivery(api, {
          workspaceId,
          roundId,
          integrationId: integration.id,
          channel: integration.kind,
          idempotencyKey,
          now,
        })
      } catch (error) {
        console.error('delivery_claim_failed', {
          integrationId: integration.id,
          kind: integration.kind,
          name: error instanceof Error ? error.name : 'unknown',
        })
        return
      }
      if (!claimed) return

      const result = await dispatchIntegration(integration, {
        email: (to) =>
          sendRoundEmail(api, {
            to,
            subject: emailContent.subject,
            html: emailContent.html,
            text: emailContent.text,
            workspaceId,
            template: 'round_summary',
          }),
        slack: (url) => sendSlack(url, buildRoundSlackPayload(project.name, notes, appUrl)),
        googleChat: (url) => sendGoogleChat(url, buildRoundGoogleChatText(project.name, notes, appUrl)),
        webhook: (url, signingSecret) =>
          sendWebhook(
            url,
            buildWebhookRoundPayload(project, round, notes, workspaceId),
            signingSecret,
            'review.round',
          ),
      })

      try {
        await finalizeDelivery(api, idempotencyKey, result, Date.now())
      } catch (error) {
        console.error('delivery_finalize_failed', {
          integrationId: integration.id,
          kind: integration.kind,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
      if (!result.ok) {
        console.warn('delivery_failed', { integrationId: integration.id, kind: integration.kind, errorCode: result.errorCode ?? 'unknown' })
      }
    }),
    ...composioConnections.map(async (connection) => {
      const toolkit = connection.toolkit
      const idempotencyKey = `${roundId}:composio:${toolkit}`
      const now = Date.now()
      let claimed = false
      try {
        claimed = await claimRoundDelivery(api, {
          workspaceId,
          roundId,
          integrationId: connection.id,
          channel: `composio_${toolkit}`,
          idempotencyKey,
          now,
        })
      } catch (error) {
        console.error('composio_delivery_claim_failed', {
          toolkit,
          name: error instanceof Error ? error.name : 'unknown',
        })
        return
      }
      if (!claimed || !composioContent) return

      let result: SendResult
      try {
        const outcome = await runComposioRoundAction(api, workspaceId, toolkit, connection.config, {
          title: composioContent.title,
          body: composioContent.body,
          slackText: composioContent.slackText,
          slackMarkdown: composioContent.slackMarkdown,
        })
        result = outcome.ok
          ? { ok: true, providerRef: outcome.ref }
          : { ok: false, errorCode: outcome.error, providerRef: outcome.ref }
      } catch {
        result = { ok: false, errorCode: 'composio_error' }
      }

      try {
        await finalizeDelivery(api, idempotencyKey, result, Date.now())
      } catch (error) {
        console.error('composio_delivery_finalize_failed', {
          toolkit,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
      if (!result.ok) {
        console.warn('composio_delivery_failed', { toolkit, errorCode: result.errorCode ?? 'unknown' })
      }
    }),
  ])
}

/**
 * Sends a short test message through a single integration without creating a round.
 * Returns a client-safe result; the raw webhook URL is never logged or returned.
 */
export async function sendTestIntegration(api: AppEnv, integration: IntegrationRow): Promise<{ ok: boolean; error?: string }> {
  const appUrl = getAppUrl()
  const project = await first<ProjectRow>(
    api,
    'SELECT * FROM projects WHERE workspace_id = ? AND archived_at IS NULL ORDER BY created_at ASC LIMIT 1',
    integration.workspace_id,
  )
  const projectName = project?.name ?? 'your project'

  const result = await dispatchIntegration(integration, {
    email: (to) => {
      const content = roundSummaryEmail({
        projectName,
        notes: [],
        appUrl,
        kind: 'test',
      })
      return sendRoundEmail(api, {
        to,
        subject: content.subject,
        html: content.html,
        text: content.text,
        workspaceId: integration.workspace_id,
        template: 'integration_test',
      })
    },
    slack: (url) => sendSlack(url, buildTestSlackPayload()),
    googleChat: (url) =>
      sendGoogleChat(url, `Pinloom test: your Google Chat integration is connected. New client feedback will arrive here.\n\nOpen Pinloom: ${appUrl}/app`),
    webhook: (url, signingSecret) =>
      sendWebhook(url, buildWebhookTestPayload(projectName), signingSecret, 'integration.test'),
  })

  const now = Date.now()
  try {
    await run(
      api,
      `INSERT INTO deliveries (id, workspace_id, round_id, note_id, integration_id, channel, idempotency_key, status, error_code, provider_ref, created_at, updated_at)
       VALUES (?, ?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomId('del'),
      integration.workspace_id,
      integration.id,
      integration.kind,
      `test:${integration.id}:${randomUUID()}`,
      result.ok ? 'SENT' : 'FAILED',
      result.ok ? null : (result.errorCode ?? 'send_failed'),
      result.providerRef ?? null,
      now,
      now,
    )
  } catch (error) {
    console.error('test_delivery_record_failed', {
      integrationId: integration.id,
      kind: integration.kind,
      name: error instanceof Error ? error.name : 'unknown',
    })
  }

  if (result.ok) return { ok: true }
  return { ok: false, error: result.errorCode ?? 'send_failed' }
}
