import { randomId, randomUUID } from './crypto.server'
import { parseJson, type IntegrationRow, type NoteRow, type ProjectRow, type RoundRow } from './db.server'
import { getAppUrl, type AppEnv } from './env.server'
import {
  hasCompleteComposioConfig,
  isComposioActionToolkit,
  listWorkspaceConnections,
  runComposioRoundAction,
  sendComposioGmail,
  type ComposioActionToolkit,
  type WorkspaceConnection,
} from './composio.server'

type IntegrationConfig = { to?: string }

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

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export function escapeSlack(value: string): string {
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

function cleanSubject(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 200)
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

async function sendResendEmail(api: AppEnv, input: { to: string; subject: string; html: string; text: string; workspaceId?: string }): Promise<SendResult> {
  const apiKey = api.RESEND_API_KEY?.trim()
  const from = api.EMAIL_FROM?.trim()
  if (!apiKey || !from) {
    if (input.workspaceId) {
      const composio = await sendComposioGmail(api, input.workspaceId, { to: input.to, subject: cleanSubject(input.subject), text: input.text })
      if (composio.ok) return { ok: true, providerRef: composio.ref ?? 'composio_gmail' }
      if (composio.error && composio.error !== 'gmail_not_connected') return { ok: false, errorCode: composio.error }
    }
    return { ok: false, errorCode: 'email_not_configured' }
  }
  const result = await postJson(
    'https://api.resend.com/emails',
    { from, to: [input.to], subject: cleanSubject(input.subject), html: input.html, text: input.text },
    { Authorization: `Bearer ${apiKey}` },
  )
  if ('networkError' in result) return { ok: false, errorCode: 'network_error' }
  if (!result.ok) return { ok: false, errorCode: `http_${result.status}` }
  return { ok: true, providerRef: providerRefFrom(result.json, 'id') }
}

function buildRoundEmail(project: ProjectRow, notes: NoteRow[], appUrl: string, kind: 'email' | 'test', workspaceName?: string) {
  const projectName = project.name
  if (kind === 'test') {
    const subject = 'Pinloom test email'
    const text = [
      'Your Pinloom email integration is working.',
      '',
      `New client feedback for ${projectName} will arrive at this address.`,
      '',
      `Open Pinloom: ${appUrl}/app`,
    ].join('\n')
    const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#F7F3EB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#14151A;">
  <div style="max-width:560px;margin:0 auto;background:#FFFDF8;border:2px solid #14151A;border-radius:18px;padding:24px;">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#4D4F59;">Pinloom</p>
    <h1 style="margin:0 0 12px;font-size:22px;line-height:1.2;">Your email integration is connected</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.55;">New client feedback for ${escapeHtml(projectName)} will arrive at this address.</p>
    <a href="${escapeHtml(`${appUrl}/app`)}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:#FF5A36;color:#14151A;font-weight:600;text-decoration:none;border:2px solid #14151A;">Open Pinloom</a>
  </div>
</body></html>`
    return { subject, html, text }
  }

  const subject = `New feedback for ${projectName}`
  const count = notes.length
  const countLabel = `${count} ${count === 1 ? 'note' : 'notes'}`
  const lines = [
    `New feedback for ${projectName}`,
    `${countLabel} from your client${workspaceName ? ` (${workspaceName})` : ''}`,
    '',
  ]
  for (const note of notes) {
    lines.push(`${note.ordinal}. [${note.type}] ${note.text}`)
    lines.push(`   Selector: ${note.selector ?? 'n/a'}`)
    if (note.url) lines.push(`   Page: ${note.url}`)
  }
  lines.push('', `Open the inbox: ${appUrl}/app`)
  const text = lines.join('\n')

  const items = notes
    .map((note) => {
      const selector = note.selector ? `<div style="margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#4D4F59;">${escapeHtml(note.selector)}</div>` : ''
      const page = note.url
        ? `<div style="margin-top:4px;font-size:12px;color:#4D4F59;">${escapeHtml(note.url)}</div>`
        : ''
      return `<li style="margin:0 0 14px;padding:0 0 14px;border-bottom:1px solid #E8E1D5;">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#DC4422;">#${note.ordinal} · ${escapeHtml(note.type)}</div>
        <div style="margin-top:4px;font-size:15px;line-height:1.5;white-space:pre-wrap;">${escapeHtml(note.text)}</div>
        ${selector}${page}
      </li>`
    })
    .join('')

  const html = `<!doctype html>
<html><body style="margin:0;padding:24px;background:#F7F3EB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#14151A;">
  <div style="max-width:600px;margin:0 auto;background:#FFFDF8;border:2px solid #14151A;border-radius:18px;padding:24px;">
    <p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#4D4F59;">Pinloom</p>
    <h1 style="margin:0 0 6px;font-size:22px;line-height:1.2;">New feedback for ${escapeHtml(projectName)}</h1>
    <p style="margin:0 0 18px;font-size:14px;color:#4D4F59;">${escapeHtml(countLabel)} from your client.</p>
    <ol style="margin:0 0 18px;padding:0;list-style:none;">${items}</ol>
    <a href="${escapeHtml(`${appUrl}/app`)}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:#FF5A36;color:#14151A;font-weight:600;text-decoration:none;border:2px solid #14151A;">Open the inbox</a>
  </div>
</body></html>`

  return { subject, html, text }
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
        email: (to) => sendResendEmail(api, { to, subject: emailContent.subject, html: emailContent.html, text: emailContent.text, workspaceId }),
        slack: (url) => sendSlack(url, buildRoundSlackPayload(project.name, notes, appUrl)),
        googleChat: (url) => sendGoogleChat(url, buildRoundGoogleChatText(project.name, notes, appUrl)),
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
      const content = project
        ? buildRoundEmail(project, [], appUrl, 'test')
        : {
            subject: 'Pinloom test email',
            text: `Your Pinloom email integration is working. New client feedback for ${projectName} will arrive at this address.\n\nOpen Pinloom: ${appUrl}/app`,
            html: `<!doctype html><html><body style="margin:0;padding:24px;background:#F7F3EB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#14151A;"><div style="max-width:560px;margin:0 auto;background:#FFFDF8;border:2px solid #14151A;border-radius:18px;padding:24px;"><h1 style="margin:0 0 12px;font-size:22px;line-height:1.2;">Your email integration is connected</h1><p style="margin:0 0 16px;font-size:15px;line-height:1.55;">New client feedback will arrive at this address.</p></div></body></html>`,
          }
      return sendResendEmail(api, { to, subject: content.subject, html: content.html, text: content.text, workspaceId: integration.workspace_id })
    },
    slack: (url) => sendSlack(url, buildTestSlackPayload()),
    googleChat: (url) =>
      sendGoogleChat(url, `Pinloom test: your Google Chat integration is connected. New client feedback will arrive here.\n\nOpen Pinloom: ${appUrl}/app`),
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
