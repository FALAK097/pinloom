import { z } from 'zod'

import { randomId } from './crypto.server'
import { dbAll, dbFirst, parseJson, type DbValue, type NoteMessageRow, type NoteRow } from './db.server'
import { env } from './env.server'
import { createRateLimiter } from './http.server'
import { authenticateMcpBearer, type TokenAuth } from './token-auth.server'

// ---------------------------------------------------------------------------
// Remote MCP server for Pinloom (Streamable HTTP, stateless, bearer token).
//
// Every tool is scoped to the workspace that owns the bearer token. Tool
// arguments are validated strictly and never include a workspace id.
// ---------------------------------------------------------------------------

export const MCP_PROTOCOL_VERSION = '2025-06-18'
export const MCP_SUPPORTED_PROTOCOL_VERSIONS = ['2025-06-18', '2025-03-26', '2024-11-05'] as const
export const MCP_SERVER_INFO = { name: 'pinloom', version: '1.0.0' } as const

const MAX_BODY_BYTES = 128 * 1024
const MAX_BATCH_SIZE = 20
const MAX_NOTES_PER_CALL = 50
const MAX_PACKET_CHARS = 48_000
const MAX_LIST_HTML_CHARS = 2_000
const ID_RE = /^[A-Za-z0-9_-]{1,100}$/

export const MCP_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, MCP-Protocol-Version',
  'Access-Control-Max-Age': '86400',
}

const allowMcpRequest = createRateLimiter(60_000, 240)

type JsonRpcId = string | number | null

type JsonRpcErrorObject = { code: number; message: string; data?: unknown }

type JsonRpcResponse = {
  jsonrpc: '2.0'
  id: JsonRpcId
  result?: unknown
  error?: JsonRpcErrorObject
}

export type ToolTextContent = { type: 'text'; text: string }

export type CallToolResult = {
  content: ToolTextContent[]
  structuredContent?: Record<string, unknown>
  isError?: boolean
}

type McpContext = {
  auth: TokenAuth
  now: number
}

// ---------------------------------------------------------------------------
// Response helpers
// ---------------------------------------------------------------------------

function withCors(headers?: HeadersInit): Headers {
  const out = new Headers(headers)
  for (const [key, value] of Object.entries(MCP_CORS_HEADERS)) out.set(key, value)
  return out
}

function mcpJson(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = withCors(extraHeaders)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  headers.set('Cache-Control', 'no-store')
  return new Response(JSON.stringify(data), { status, headers })
}

function rpcError(id: JsonRpcId, code: number, message: string, data?: unknown): JsonRpcResponse {
  const error: JsonRpcErrorObject = data === undefined ? { code, message } : { code, message, data }
  return { jsonrpc: '2.0', id, error }
}

function rpcResult(id: JsonRpcId, result: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, result }
}

function errorHttpResponse(
  status: number,
  code: number,
  message: string,
  options?: { extraHeaders?: HeadersInit; data?: unknown },
): Response {
  return mcpJson(rpcError(null, code, message, options?.data), status, options?.extraHeaders)
}

export function mcpPreflight(): Response {
  return new Response(null, { status: 204, headers: withCors() })
}

export function mcpMethodNotAllowed(): Response {
  return errorHttpResponse(405, -32600, 'Method not allowed. Send MCP JSON-RPC requests with POST.', {
    extraHeaders: { Allow: 'POST, OPTIONS' },
  })
}

// ---------------------------------------------------------------------------
// Tool schemas
// ---------------------------------------------------------------------------

const noteStatusSchema = z.enum(['open', 'resolved', 'all'])
const idSchema = z.string().trim().regex(ID_RE, 'Expected a valid id.')

const listProjectsArgsSchema = z.strictObject({})

const listNotesArgsSchema = z.strictObject({
  projectId: idSchema.optional(),
  status: noteStatusSchema.optional(),
  limit: z.number().int().min(1).max(MAX_NOTES_PER_CALL).optional(),
})

const getFixPacketArgsSchema = z
  .strictObject({
    noteIds: z.array(idSchema).min(1, 'Provide at least one note id.').max(MAX_NOTES_PER_CALL).optional(),
    projectId: idSchema.optional(),
    status: noteStatusSchema.optional(),
  })
  .refine((value) => Boolean(value.noteIds?.length) || Boolean(value.projectId), {
    message: 'Provide noteIds or projectId.',
  })

const replyToNoteArgsSchema = z.strictObject({
  noteId: idSchema,
  body: z
    .string()
    .trim()
    .min(1, 'Reply text is required.')
    .max(4000, 'Replies must be 4000 characters or fewer.'),
})

const resolveNoteArgsSchema = z.strictObject({
  noteId: idSchema,
  summary: z.string().trim().max(2000, 'Summary must be 2000 characters or fewer.').optional(),
})

type ToolDefinition = {
  name: string
  title: string
  description: string
  inputSchema: Record<string, unknown>
  annotations: {
    title: string
    readOnlyHint: boolean
    destructiveHint: boolean
    idempotentHint: boolean
    openWorldHint: boolean
  }
}

function toolAnnotations(title: string, options: { readOnly: boolean; destructive?: boolean; idempotent?: boolean }) {
  return {
    title,
    readOnlyHint: options.readOnly,
    destructiveHint: options.destructive ?? false,
    idempotentHint: options.idempotent ?? options.readOnly,
    openWorldHint: false,
  }
}

export const MCP_TOOLS: ToolDefinition[] = [
  {
    name: 'list_projects',
    title: 'List projects',
    description:
      'List the website projects in this Pinloom workspace with their ids, site URLs, and open and total note counts. Call this first to find a projectId.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: toolAnnotations('List projects', { readOnly: true }),
  },
  {
    name: 'list_notes',
    title: 'List client notes',
    description:
      'List client feedback notes in this workspace, newest first. Defaults to open notes and returns up to 50. Filter by projectId and status (open, resolved, or all). Each note includes its selector, target text, page URL, and conversation.',
    inputSchema: {
      type: 'object',
      properties: {
        projectId: { type: 'string', description: 'Only return notes for this project id (from list_projects).' },
        status: { type: 'string', enum: ['open', 'resolved', 'all'], default: 'open', description: 'Note status filter. Defaults to open.' },
        limit: { type: 'integer', minimum: 1, maximum: MAX_NOTES_PER_CALL, default: MAX_NOTES_PER_CALL, description: 'Maximum notes to return (1 to 50).' },
      },
      additionalProperties: false,
    },
    annotations: toolAnnotations('List client notes', { readOnly: true }),
  },
  {
    name: 'get_fix_packet',
    title: 'Get fix packet',
    description:
      'Build a markdown fix packet for specific noteIds or for a projectId (defaults to open notes, up to 50 notes). The packet includes project, page, viewport, selector, element, type, client note, status, and conversation, ready to hand to a coding agent.',
    inputSchema: {
      type: 'object',
      properties: {
        noteIds: {
          type: 'array',
          items: { type: 'string' },
          minItems: 1,
          maxItems: MAX_NOTES_PER_CALL,
          description: 'Specific note ids to include. Required unless projectId is provided.',
        },
        projectId: { type: 'string', description: 'Include notes from this project. Required unless noteIds is provided.' },
        status: { type: 'string', enum: ['open', 'resolved', 'all'], default: 'open', description: 'Status filter when selecting by projectId. Defaults to open.' },
      },
      additionalProperties: false,
    },
    annotations: toolAnnotations('Get fix packet', { readOnly: true }),
  },
  {
    name: 'reply_to_note',
    title: 'Reply to a note',
    description:
      'Post a studio reply on a client note in this workspace. The client and your team see it in the note conversation.',
    inputSchema: {
      type: 'object',
      properties: {
        noteId: { type: 'string', description: 'The note id from list_notes.' },
        body: { type: 'string', minLength: 1, maxLength: 4000, description: 'Reply text, up to 4000 characters.' },
      },
      required: ['noteId', 'body'],
      additionalProperties: false,
    },
    annotations: toolAnnotations('Reply to a note', { readOnly: false, idempotent: false }),
  },
  {
    name: 'resolve_note',
    title: 'Resolve a note',
    description:
      'Mark a client note as resolved and optionally add a short summary. Resolving an already resolved note is safe and reports that it was already resolved.',
    inputSchema: {
      type: 'object',
      properties: {
        noteId: { type: 'string', description: 'The note id from list_notes.' },
        summary: { type: 'string', maxLength: 2000, description: 'Optional short summary of what changed, added to the note as a system message.' },
      },
      required: ['noteId'],
      additionalProperties: false,
    },
    annotations: toolAnnotations('Resolve a note', { readOnly: false, idempotent: true }),
  },
]

// ---------------------------------------------------------------------------
// Note loading (workspace scoped)
// ---------------------------------------------------------------------------

type McpNoteRow = NoteRow & {
  project_name: string
  link_label: string | null
  link_client_name: string | null
  reviewer_name: string | null
}

type ProjectWithCountsRow = {
  id: string
  workspace_id: string
  name: string
  site_url: string
  open_notes: number
  total_notes: number
  created_at: number
}

const NOTE_SELECT = `SELECT n.*,
    p.name AS project_name,
    rl.label AS link_label,
    rl.client_name AS link_client_name,
    rd.reviewer_name AS reviewer_name
  FROM notes n
  JOIN projects p ON p.id = n.project_id
  LEFT JOIN review_links rl ON rl.id = n.review_link_id
  LEFT JOIN rounds rd ON rd.id = n.round_id`

type McpMessage = {
  id: string
  authorKind: 'client' | 'studio' | 'system'
  authorName: string | null
  body: string
  createdAt: number
}

function authorKindOf(value: string): McpMessage['authorKind'] {
  return value === 'studio' || value === 'system' ? value : 'client'
}

async function loadMessagesByNoteIds(noteIds: string[]): Promise<Map<string, McpMessage[]>> {
  const grouped = new Map<string, McpMessage[]>()
  for (let offset = 0; offset < noteIds.length; offset += 50) {
    const chunk = noteIds.slice(offset, offset + 50)
    if (chunk.length === 0) continue
    const placeholders = chunk.map(() => '?').join(', ')
    const rows = await dbAll<NoteMessageRow>(
      `SELECT * FROM note_messages WHERE note_id IN (${placeholders}) ORDER BY created_at ASC, rowid ASC`,
      ...chunk,
    )
    for (const row of rows) {
      const message: McpMessage = {
        id: row.id,
        authorKind: authorKindOf(row.author_kind),
        authorName: row.author_name ?? null,
        body: row.body.slice(0, 4000),
        createdAt: row.created_at,
      }
      const list = grouped.get(row.note_id)
      if (list) list.push(message)
      else grouped.set(row.note_id, [message])
    }
  }
  return grouped
}

function clampText(value: string | null | undefined, max: number): string | null {
  if (typeof value !== 'string' || !value) return null
  if (value.length <= max) return value
  return `${value.slice(0, max)}\n[truncated]`
}

type McpListNote = {
  id: string
  projectId: string
  projectName: string
  ordinal: number
  type: string
  text: string
  status: 'OPEN' | 'RESOLVED'
  url: string | null
  selector: string | null
  targetText: string | null
  viewport: Record<string, unknown> | null
  clientName: string | null
  createdAt: number
  resolvedAt: number | null
  messages: McpMessage[]
  screenshotUrl: null
}

type McpPacketNote = McpListNote & {
  selectorQuality: string | null
  targetHtml: string | null
  reviewLinkLabel: string | null
}

function toMcpListNote(row: McpNoteRow, messages: McpMessage[]): McpListNote {
  return {
    id: row.id,
    projectId: row.project_id,
    projectName: row.project_name,
    ordinal: row.ordinal,
    type: row.type,
    text: row.text,
    status: row.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN',
    url: row.url ?? null,
    selector: row.selector ?? null,
    targetText: clampText(row.target_text, 500),
    viewport: parseJson<Record<string, unknown> | null>(row.viewport, null),
    clientName: row.link_client_name ?? row.reviewer_name ?? null,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at ?? null,
    messages,
    screenshotUrl: null,
  }
}

function toMcpPacketNote(row: McpNoteRow, messages: McpMessage[]): McpPacketNote {
  return {
    ...toMcpListNote(row, messages),
    selectorQuality: row.selector_quality ?? null,
    targetHtml: clampText(row.target_html, MAX_LIST_HTML_CHARS),
    reviewLinkLabel: row.link_label ?? null,
  }
}

function statusToSql(status: 'open' | 'resolved' | 'all' | undefined): 'OPEN' | 'RESOLVED' | 'ALL' {
  if (status === 'resolved') return 'RESOLVED'
  if (status === 'all') return 'ALL'
  return 'OPEN'
}

async function loadNotesForWorkspace(
  workspaceId: string,
  filters: { projectId?: string; status?: 'open' | 'resolved' | 'all'; limit: number },
): Promise<McpNoteRow[]> {
  const where: string[] = ['p.workspace_id = ?', 'p.archived_at IS NULL']
  const params: DbValue[] = [workspaceId]
  if (filters.projectId) {
    where.push('n.project_id = ?')
    params.push(filters.projectId)
  }
  const status = statusToSql(filters.status)
  if (status !== 'ALL') {
    where.push('n.status = ?')
    params.push(status)
  }
  params.push(filters.limit)
  return dbAll<McpNoteRow>(
    `${NOTE_SELECT} WHERE ${where.join(' AND ')} ORDER BY n.created_at DESC, n.ordinal ASC LIMIT ?`,
    ...params,
  )
}

async function projectBelongsToWorkspace(projectId: string, workspaceId: string): Promise<{ id: string; name: string; site_url: string } | null> {
  return dbFirst<{ id: string; name: string; site_url: string }>(
    'SELECT id, name, site_url FROM projects WHERE id = ? AND workspace_id = ? AND archived_at IS NULL',
    projectId,
    workspaceId,
  )
}

// ---------------------------------------------------------------------------
// Fix packet
// ---------------------------------------------------------------------------

function fixInstruction(type: string): string {
  switch (type) {
    case 'copy':
      return "Rewrite or replace the text in the pinned element to address the client's note. Keep it concise, match the voice of the page, and leave the surrounding layout untouched."
    case 'bug':
      return 'Find the cause of the problem described for the pinned element, fix it with the smallest safe change, and note how to verify the fix.'
    case 'question':
      return "Answer the client's question about the pinned element. If the answer implies a small code or copy change, make it and explain what changed."
    default:
      return 'Apply the change the client described to the pinned element. Keep the surrounding layout, spacing, typography, and design tokens intact.'
  }
}

function typeLabel(type: string): string {
  const t = (type ?? '').toLowerCase()
  if (t === 'copy') return 'Copy'
  if (t === 'bug') return 'Bug'
  if (t === 'question') return 'Question'
  return 'Change'
}

function formatTimestamp(value: number | null | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'Unknown'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return `${date.toISOString().slice(0, 16).replace('T', ' ')} UTC`
}

function viewportLabel(viewport: unknown): string {
  if (!viewport) return 'Unknown'
  let value: unknown = viewport
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return 'Unknown'
    try {
      value = JSON.parse(trimmed)
    } catch {
      return trimmed.slice(0, 60)
    }
  }
  if (typeof value === 'object' && value !== null) {
    const v = value as Record<string, unknown>
    const width = Number(v.width ?? v.w)
    const height = Number(v.height ?? v.h)
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return `${Math.round(width)} x ${Math.round(height)}`
    }
  }
  return 'Unknown'
}

function oneLine(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

export function buildFixPacketMarkdown(notes: McpPacketNote[], options: { generatedAt?: number; missingCount?: number } = {}): string {
  const lines: string[] = []
  const generatedAt = options.generatedAt ?? Date.now()
  const projects = [...new Set(notes.map((note) => note.projectName).filter(Boolean))]

  lines.push(`# Pinloom fix packet${projects.length === 1 ? `: ${projects[0]}` : projects.length > 1 ? ` (${projects.length} projects)` : ''}`)
  lines.push('')
  lines.push(`- Notes: ${notes.length}`)
  lines.push(`- Generated: ${formatTimestamp(generatedAt)}`)
  if (options.missingCount && options.missingCount > 0) {
    lines.push(`- Skipped: ${options.missingCount} note id(s) were not found in this workspace`)
  }

  for (const note of notes) {
    lines.push('')
    lines.push('---')
    lines.push('')
    lines.push(`## Fix packet: ${note.projectName || 'Client site'} (pin #${note.ordinal})`)
    lines.push('')
    lines.push(`- Project: ${note.projectName || 'Client site'}`)
    if (note.url) lines.push(`- Page: ${note.url}`)
    lines.push(`- Viewport: ${viewportLabel(note.viewport)}`)
    if (note.selector) lines.push(`- Selector: \`${note.selector}\``)
    if (note.targetText) lines.push(`- Element: ${oneLine(note.targetText)}`)
    lines.push(`- Type: ${typeLabel(note.type)}`)
    lines.push(`- Status: ${note.status === 'RESOLVED' ? 'Resolved' : 'Open'}`)
    lines.push(`- Note id: ${note.id}`)
    if (note.clientName) lines.push(`- Client: ${note.clientName}`)
    if (note.reviewLinkLabel) lines.push(`- Review link: ${note.reviewLinkLabel}`)
    lines.push(`- Captured: ${formatTimestamp(note.createdAt)}`)
    lines.push('')
    lines.push('### Client note')
    lines.push(note.text.trim() || '(No note text)')

    if (note.targetHtml) {
      lines.push('')
      lines.push('### Element HTML')
      lines.push('```html')
      lines.push(note.targetHtml.trim())
      lines.push('```')
    }

    const conversation = note.messages.filter((message) => message.authorKind !== 'system' && message.body.trim())
    if (conversation.length > 0) {
      lines.push('')
      lines.push('### Conversation')
      for (const message of conversation) {
        const author =
          message.authorKind === 'studio'
            ? message.authorName || 'Studio'
            : message.authorName || note.clientName || 'Client'
        const who = message.authorKind === 'studio' ? `${author} (studio)` : `${author} (client)`
        lines.push(`- ${who}, ${formatTimestamp(message.createdAt)}: ${oneLine(message.body)}`)
      }
    }

    if (note.selector) {
      lines.push('')
      lines.push('### Where to look')
      lines.push(`Find the element with \`document.querySelector(${JSON.stringify(note.selector)})\` on the page above.`)
    }

    lines.push('')
    lines.push('### What to do')
    lines.push(fixInstruction(note.type))
  }

  let markdown = lines.join('\n')
  if (markdown.length > MAX_PACKET_CHARS) {
    markdown = `${markdown.slice(0, MAX_PACKET_CHARS).trimEnd()}\n\n[Packet truncated to ${MAX_PACKET_CHARS} characters. Request fewer notes for the full detail.]`
  }
  return markdown
}

// ---------------------------------------------------------------------------
// Tool results
// ---------------------------------------------------------------------------

function textResult(text: string, structuredContent?: Record<string, unknown>): CallToolResult {
  return structuredContent ? { content: [{ type: 'text', text }], structuredContent } : { content: [{ type: 'text', text }] }
}

function toolError(text: string): CallToolResult {
  return { content: [{ type: 'text', text }], isError: true }
}

function formatZodIssues(error: z.ZodError): string {
  const issue = error.issues[0]
  if (!issue) return 'Invalid arguments.'
  const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : ''
  return `${path}${issue.message}`
}

// ---------------------------------------------------------------------------
// Tools
// ---------------------------------------------------------------------------

async function toolListProjects(ctx: McpContext): Promise<CallToolResult> {
  const rows = await dbAll<ProjectWithCountsRow>(
    `SELECT p.id, p.workspace_id, p.name, p.site_url, p.created_at,
       (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.status = 'OPEN') AS open_notes,
       (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id) AS total_notes
     FROM projects p
     WHERE p.workspace_id = ? AND p.archived_at IS NULL
     ORDER BY p.created_at DESC`,
    ctx.auth.workspace.id,
  )
  const projects = rows.map((row) => ({
    id: row.id,
    name: row.name,
    siteUrl: row.site_url,
    openNotes: Number(row.open_notes ?? 0),
    totalNotes: Number(row.total_notes ?? 0),
  }))
  if (projects.length === 0) {
    return textResult('No projects in this workspace yet.', { projects: [] })
  }
  const lines = projects.map(
    (project) =>
      `- ${project.name} (id: ${project.id})\n  site: ${project.siteUrl}\n  open notes: ${project.openNotes}, total notes: ${project.totalNotes}`,
  )
  return textResult(`Projects in this workspace:\n${lines.join('\n')}`, { projects })
}

async function toolListNotes(rawArgs: unknown, ctx: McpContext): Promise<CallToolResult> {
  const parsed = listNotesArgsSchema.safeParse(rawArgs ?? {})
  if (!parsed.success) return toolError(formatZodIssues(parsed.error))
  const args = parsed.data

  if (args.projectId) {
    const project = await projectBelongsToWorkspace(args.projectId, ctx.auth.workspace.id)
    if (!project) return toolError('Project not found in this workspace. Call list_projects for valid project ids.')
  }

  const limit = Math.min(MAX_NOTES_PER_CALL, Math.max(1, args.limit ?? MAX_NOTES_PER_CALL))
  const rows = await loadNotesForWorkspace(ctx.auth.workspace.id, {
    projectId: args.projectId,
    status: args.status ?? 'open',
    limit,
  })
  const messages = await loadMessagesByNoteIds(rows.map((row) => row.id))
  const notes = rows.map((row) => toMcpListNote(row, messages.get(row.id) ?? []))
  const payload = {
    count: notes.length,
    status: args.status ?? 'open',
    projectId: args.projectId ?? null,
    notes,
  }
  if (notes.length === 0) {
    const scope = args.projectId ? ' for that project' : ''
    return textResult(`No ${args.status === 'all' ? '' : `${args.status ?? 'open'} `}notes found${scope}.`, { ...payload })
  }
  return textResult(JSON.stringify(payload, null, 2), { ...payload })
}

async function toolGetFixPacket(rawArgs: unknown, ctx: McpContext): Promise<CallToolResult> {
  const parsed = getFixPacketArgsSchema.safeParse(rawArgs ?? {})
  if (!parsed.success) return toolError(formatZodIssues(parsed.error))
  const args = parsed.data

  let rows: McpNoteRow[] = []
  let missingCount = 0

  if (args.noteIds && args.noteIds.length > 0) {
    const uniqueIds = [...new Set(args.noteIds)].slice(0, MAX_NOTES_PER_CALL)
    const placeholders = uniqueIds.map(() => '?').join(', ')
    const found = await dbAll<McpNoteRow>(
      `${NOTE_SELECT}
       WHERE n.id IN (${placeholders}) AND p.workspace_id = ? AND p.archived_at IS NULL`,
      ...uniqueIds,
      ctx.auth.workspace.id,
    )
    const byId = new Map(found.map((row) => [row.id, row]))
    rows = uniqueIds.map((id) => byId.get(id)).filter((row): row is McpNoteRow => Boolean(row))
    missingCount = uniqueIds.length - rows.length
    if (rows.length === 0) {
      return toolError('No matching notes were found in this workspace. Call list_notes for valid note ids.')
    }
  } else if (args.projectId) {
    const project = await projectBelongsToWorkspace(args.projectId, ctx.auth.workspace.id)
    if (!project) return toolError('Project not found in this workspace. Call list_projects for valid project ids.')
    rows = await loadNotesForWorkspace(ctx.auth.workspace.id, {
      projectId: args.projectId,
      status: args.status ?? 'open',
      limit: MAX_NOTES_PER_CALL,
    })
    if (rows.length === 0) {
      const statusLabel = args.status === 'all' ? '' : `${args.status ?? 'open'} `
      return textResult(`No ${statusLabel}notes found for ${project.name}.`, {
        packet: { count: 0, noteIds: [], markdown: '' },
      })
    }
  }

  const messages = await loadMessagesByNoteIds(rows.map((row) => row.id))
  const notes = rows.map((row) => toMcpPacketNote(row, messages.get(row.id) ?? []))
  const markdown = buildFixPacketMarkdown(notes, { generatedAt: ctx.now, missingCount })
  return textResult(markdown, {
    packet: {
      count: notes.length,
      noteIds: notes.map((note) => note.id),
      markdown,
    },
  })
}

async function toolReplyToNote(rawArgs: unknown, ctx: McpContext): Promise<CallToolResult> {
  const parsed = replyToNoteArgsSchema.safeParse(rawArgs ?? {})
  if (!parsed.success) return toolError(formatZodIssues(parsed.error))
  const args = parsed.data

  const note = await dbFirst<{ id: string; ordinal: number; project_name: string }>(
    `SELECT n.id, n.ordinal, p.name AS project_name
     FROM notes n
     JOIN projects p ON p.id = n.project_id
     WHERE n.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL
     LIMIT 1`,
    args.noteId,
    ctx.auth.workspace.id,
  )
  if (!note) return toolError('Note not found in this workspace. Call list_notes for valid note ids.')

  const authorName = ctx.auth.tokenName ? `Pinloom agent (${ctx.auth.tokenName})` : 'Pinloom agent'
  const messageId = randomId('msg')
  await env.DB.prepare(
    'INSERT INTO note_messages (id, note_id, author_kind, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(messageId, note.id, 'studio', authorName, args.body, ctx.now)
    .run()

  return textResult(`Reply added to note #${note.ordinal} (${note.project_name}).`, {
    message: {
      id: messageId,
      noteId: note.id,
      authorKind: 'studio',
      authorName,
      body: args.body,
      createdAt: ctx.now,
    },
  })
}

async function toolResolveNote(rawArgs: unknown, ctx: McpContext): Promise<CallToolResult> {
  const parsed = resolveNoteArgsSchema.safeParse(rawArgs ?? {})
  if (!parsed.success) return toolError(formatZodIssues(parsed.error))
  const args = parsed.data
  const summary = args.summary?.trim() ? args.summary.trim() : null

  const note = await dbFirst<{ id: string; ordinal: number; status: string; project_name: string }>(
    `SELECT n.id, n.ordinal, n.status, p.name AS project_name
     FROM notes n
     JOIN projects p ON p.id = n.project_id
     WHERE n.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL
     LIMIT 1`,
    args.noteId,
    ctx.auth.workspace.id,
  )
  if (!note) return toolError('Note not found in this workspace. Call list_notes for valid note ids.')

  if (note.status === 'RESOLVED') {
    return textResult(`Note #${note.ordinal} (${note.project_name}) is already resolved.`, {
      noteId: note.id,
      status: 'RESOLVED',
      alreadyResolved: true,
    })
  }

  const messageBody = summary ? `Resolved by agent: ${summary}` : 'Resolved by agent'
  await env.DB.batch([
    env.DB.prepare(`UPDATE notes SET status = 'RESOLVED', resolved_at = ? WHERE id = ?`).bind(ctx.now, note.id),
    env.DB.prepare(
      'INSERT INTO note_messages (id, note_id, author_kind, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    ).bind(randomId('msg'), note.id, 'system', null, messageBody, ctx.now),
  ])

  return textResult(`Resolved note #${note.ordinal} (${note.project_name}).`, {
    noteId: note.id,
    status: 'RESOLVED',
    resolvedAt: ctx.now,
    alreadyResolved: false,
    summary,
  })
}

type ToolHandler = (rawArgs: unknown, ctx: McpContext) => Promise<CallToolResult>

const TOOL_HANDLERS: Record<string, ToolHandler> = {
  list_projects: (rawArgs, ctx) => {
    const parsed = listProjectsArgsSchema.safeParse(rawArgs ?? {})
    if (!parsed.success) return Promise.resolve(toolError(formatZodIssues(parsed.error)))
    return toolListProjects(ctx)
  },
  list_notes: toolListNotes,
  get_fix_packet: toolGetFixPacket,
  reply_to_note: toolReplyToNote,
  resolve_note: toolResolveNote,
}

export async function executeMcpTool(name: string, rawArgs: unknown, ctx: McpContext): Promise<CallToolResult> {
  const handler = TOOL_HANDLERS[name]
  if (!handler) return toolError(`Unknown tool: ${name}`)
  try {
    return await handler(rawArgs, ctx)
  } catch (error) {
    console.error('MCP tool failed', {
      tool: name,
      workspaceId: ctx.auth.workspace.id,
      tokenId: ctx.auth.tokenId,
      name: error instanceof Error ? error.name : 'unknown',
      message: error instanceof Error ? error.message : String(error),
    })
    return toolError('The tool could not complete. Try again in a moment.')
  }
}

// ---------------------------------------------------------------------------
// JSON-RPC dispatch
// ---------------------------------------------------------------------------

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidId(value: unknown): value is JsonRpcId {
  return value === null || typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))
}

export async function handleMcpRpcMessage(message: unknown, ctx: McpContext): Promise<JsonRpcResponse | null> {
  if (!isPlainObject(message)) {
    return rpcError(null, -32600, 'Invalid Request: expected a JSON-RPC object.')
  }
  const rawId = 'id' in message ? message.id : undefined
  if (rawId !== undefined && !isValidId(rawId)) {
    return rpcError(null, -32600, 'Invalid Request: id must be a string, number, or null.')
  }
  const id: JsonRpcId = rawId === undefined ? null : rawId
  const isNotification = rawId === undefined

  if (message.jsonrpc !== '2.0' || typeof message.method !== 'string' || !message.method.trim()) {
    return rpcError(id, -32600, 'Invalid Request: jsonrpc must be "2.0" and method must be a string.')
  }
  const method = message.method

  // Notifications never receive a JSON-RPC response (HTTP 202 is returned instead).
  if (isNotification) return null

  const params = 'params' in message ? message.params : undefined

  switch (method) {
    case 'initialize': {
      const requested = isPlainObject(params) && typeof params.protocolVersion === 'string' ? params.protocolVersion : ''
      const protocolVersion = (MCP_SUPPORTED_PROTOCOL_VERSIONS as readonly string[]).includes(requested)
        ? requested
        : MCP_PROTOCOL_VERSION
      return rpcResult(id, {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: MCP_SERVER_INFO,
        instructions:
          'Pinloom holds client website feedback for this workspace. Use list_projects and list_notes to read feedback, get_fix_packet to build a fix brief, reply_to_note to answer the client, and resolve_note when a fix is done. Access is limited to this workspace.',
      })
    }
    case 'ping':
      return rpcResult(id, {})
    case 'tools/list':
      return rpcResult(id, { tools: MCP_TOOLS })
    case 'tools/call': {
      if (!isPlainObject(params) || typeof params.name !== 'string' || !params.name.trim()) {
        return rpcError(id, -32602, 'Invalid params: tools/call requires a tool name.')
      }
      const toolName = params.name
      if (!(toolName in TOOL_HANDLERS)) {
        return rpcError(id, -32602, `Unknown tool: ${toolName}`)
      }
      const rawArgs = params.arguments === undefined || params.arguments === null ? {} : params.arguments
      if (!isPlainObject(rawArgs)) {
        return rpcError(id, -32602, 'Invalid params: tool arguments must be an object.')
      }
      const result = await executeMcpTool(toolName, rawArgs, ctx)
      return rpcResult(id, result)
    }
    default:
      return rpcError(id, -32601, `Method not found: ${method}`)
  }
}

// ---------------------------------------------------------------------------
// HTTP entry point (POST /api/mcp)
// ---------------------------------------------------------------------------

function byteLength(value: string): number {
  return new TextEncoder().encode(value).byteLength
}

export async function handleMcpRequest(request: Request, now: number = Date.now()): Promise<Response> {
  if (request.method === 'OPTIONS') return mcpPreflight()
  if (request.method !== 'POST') return mcpMethodNotAllowed()

  const authResult = await authenticateMcpBearer(request, now)
  if (!authResult.ok) {
    return errorHttpResponse(authResult.status, authResult.upgrade ? -32003 : -32001, authResult.message, {
      extraHeaders: authResult.status === 401 ? { 'WWW-Authenticate': 'Bearer realm="pinloom"' } : undefined,
      data: authResult.upgrade ? { upgrade: true } : undefined,
    })
  }
  const ctx: McpContext = { auth: authResult.auth, now }

  if (!allowMcpRequest(authResult.auth.tokenId, now)) {
    return errorHttpResponse(429, -32029, 'Too many requests. Slow down and try again in a minute.', {
      extraHeaders: { 'Retry-After': '60' },
    })
  }

  const declared = Number(request.headers.get('content-length') || '0')
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return errorHttpResponse(413, -32600, 'Request body is too large.')
  }
  let raw: string
  try {
    raw = await request.text()
  } catch {
    return errorHttpResponse(400, -32700, 'Parse error: could not read the request body.')
  }
  if (byteLength(raw) > MAX_BODY_BYTES) {
    return errorHttpResponse(413, -32600, 'Request body is too large.')
  }
  if (!raw.trim()) {
    return errorHttpResponse(400, -32700, 'Parse error: request body is empty.')
  }

  let payload: unknown
  try {
    payload = JSON.parse(raw)
  } catch {
    return errorHttpResponse(400, -32700, 'Parse error: invalid JSON.')
  }

  if (Array.isArray(payload)) {
    if (payload.length === 0) {
      return mcpJson(rpcError(null, -32600, 'Invalid Request: empty batch.'), 400)
    }
    if (payload.length > MAX_BATCH_SIZE) {
      return mcpJson(rpcError(null, -32600, `Invalid Request: batches are limited to ${MAX_BATCH_SIZE} messages.`), 400)
    }
    const responses: JsonRpcResponse[] = []
    for (const message of payload) {
      const response = await handleMcpRpcMessage(message, ctx)
      if (response) responses.push(response)
    }
    if (responses.length === 0) return new Response(null, { status: 202, headers: withCors() })
    return mcpJson(responses, 200)
  }

  const response = await handleMcpRpcMessage(payload, ctx)
  if (!response) {
    // Notification accepted; no body per Streamable HTTP.
    return new Response(null, { status: 202, headers: withCors() })
  }
  return mcpJson(response, 200)
}
