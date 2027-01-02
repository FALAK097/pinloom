import { trackEvent } from './analytics.server'
import { recordAuditEvent } from './audit.server'
import { randomId } from './crypto.server'
import { dbAll, dbFirst, type WorkspaceRow } from './db.server'
import { effectivePlan, getUsage, limitsForPlan } from './entitlements.server'
import { env } from './env.server'
import { invalidateReviewCacheForProject } from './review-cache.server'

export type ImportFormat = 'csv' | 'markdown'

export type ImportedNote = {
  text: string
  type: 'change' | 'copy' | 'bug' | 'question'
  selector: string | null
  url: string | null
  author: string | null
  createdAt: number | null
}

const MAX_IMPORT_NOTES = 500
const VALID_TYPES = new Set(['change', 'copy', 'bug', 'question'])

function normalizeType(raw: string | null | undefined): ImportedNote['type'] {
  const value = (raw ?? '').trim().toLowerCase()
  if (VALID_TYPES.has(value)) return value as ImportedNote['type']
  if (value === 'issue' || value === 'error' || value === 'defect') return 'bug'
  if (value === 'text' || value === 'content' || value === 'wording') return 'copy'
  if (value === 'question' || value === 'query') return 'question'
  return 'change'
}

function parseTimestamp(raw: string | null | undefined): number | null {
  if (!raw) return null
  const value = raw.trim()
  if (!value) return null
  if (/^\d{10,13}$/.test(value)) {
    const n = Number(value)
    return Number.isFinite(n) ? (value.length === 10 ? n * 1000 : n) : null
  }
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

function safeImportUrl(raw: string | null | undefined): string | null {
  if (!raw) return null
  const value = raw.trim().slice(0, 2000)
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname) return null
    return value
  } catch {
    return null
  }
}

export function parseCsvRows(input: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const text = input.replace(/^\uFEFF/, '')
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i += 1
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
      continue
    }
    if (ch === '"') {
      if (cell === '') inQuotes = true
      else cell += ch
    } else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      row.push(cell)
      cell = ''
      if (row.some((value) => value.trim() !== '')) rows.push(row)
      row = []
    } else {
      cell += ch
    }
  }
  row.push(cell)
  if (row.some((value) => value.trim() !== '')) rows.push(row)
  return rows
}

export function parseImportNotes(format: ImportFormat, content: string): ImportedNote[] {
  const text = content.trim()
  if (!text) return []
  if (format === 'markdown') {
    const notes: ImportedNote[] = []
    for (const line of text.split(/\r?\n/)) {
      const match = /^\s*(?:[-*+]|\d+[.)])\s+(.*)$/.exec(line)
      if (!match) continue
      let body = match[1].trim()
      if (!body) continue
      let type: ImportedNote['type'] = 'change'
      const typeMatch = /^\[(bug|copy|change|question|issue|text|error|wording|query)\]\s*/i.exec(body)
      if (typeMatch) {
        type = normalizeType(typeMatch[1])
        body = body.slice(typeMatch[0].length).trim()
      }
      if (!body) continue
      notes.push({ text: body.slice(0, 2000), type, selector: null, url: null, author: null, createdAt: null })
      if (notes.length >= MAX_IMPORT_NOTES) break
    }
    return notes
  }
  const rows = parseCsvRows(text)
  if (rows.length < 2) return []
  const header = rows[0].map((cell) => cell.trim().toLowerCase())
  const indexOf = (...names: string[]) => header.findIndex((name) => names.includes(name))
  const textIdx = indexOf('text', 'note', 'comment', 'description', 'body')
  if (textIdx < 0) return []
  const typeIdx = indexOf('type', 'category', 'kind')
  const selectorIdx = indexOf('selector', 'css', 'css_selector')
  const urlIdx = indexOf('url', 'page', 'page_url', 'link')
  const authorIdx = indexOf('author', 'name', 'client', 'reviewer')
  const createdIdx = indexOf('created_at', 'createdat', 'date', 'timestamp')
  const notes: ImportedNote[] = []
  for (const row of rows.slice(1)) {
    const noteText = (row[textIdx] ?? '').trim()
    if (!noteText) continue
    notes.push({
      text: noteText.slice(0, 2000),
      type: normalizeType(typeIdx >= 0 ? row[typeIdx] : ''),
      selector: selectorIdx >= 0 && row[selectorIdx]?.trim() ? row[selectorIdx].trim().slice(0, 240) : null,
      url: urlIdx >= 0 ? safeImportUrl(row[urlIdx]) : null,
      author: authorIdx >= 0 && row[authorIdx]?.trim() ? row[authorIdx].trim().slice(0, 80) : null,
      createdAt: parseTimestamp(createdIdx >= 0 ? row[createdIdx] : null),
    })
    if (notes.length >= MAX_IMPORT_NOTES) break
  }
  return notes
}

export async function importNotesForProject(input: {
  workspaceId: string
  projectId: string
  format: ImportFormat
  content: string
  reviewLinkId?: string | null
  reviewerName?: string | null
  actor?: { id?: string | null; name?: string | null; email?: string | null } | null
  now?: number
}): Promise<{ roundId: string; imported: number; noteIds: string[] }> {
  const project = await dbFirst<{ id: string; name: string }>(
    'SELECT id, name FROM projects WHERE id = ? AND workspace_id = ? AND archived_at IS NULL LIMIT 1',
    input.projectId,
    input.workspaceId,
  )
  if (!project) throw new Error('Project not found.')
  const parsed = parseImportNotes(input.format, input.content)
  if (parsed.length === 0) {
    throw new Error('No notes were found in the import. Check the format and try again.')
  }
  const now = input.now ?? Date.now()
  const workspaceRow = await dbFirst<WorkspaceRow>('SELECT * FROM workspaces WHERE id = ? LIMIT 1', input.workspaceId)
  if (!workspaceRow) throw new Error('Workspace not found.')
  const plan = effectivePlan(workspaceRow, now)
  const limits = limitsForPlan(plan)
  if (!limits.active) {
    throw new Error('An active paid Pinloom workspace is required to import notes.')
  }
  if (limits.notesPerMonth !== null) {
    const usage = await getUsage(input.workspaceId, now)
    if (usage.notesThisMonth + parsed.length > limits.notesPerMonth) {
      throw new Error(`This workspace has reached its monthly note limit of ${limits.notesPerMonth}.`)
    }
  }
  let linkId: string | null = null
  if (input.reviewLinkId) {
    const link = await dbFirst<{ id: string }>(
      'SELECT id FROM review_links WHERE id = ? AND project_id = ? AND revoked_at IS NULL LIMIT 1',
      input.reviewLinkId,
      input.projectId,
    )
    if (!link) throw new Error('Review link not found for this project.')
    linkId = link.id
  } else {
    const link = await dbFirst<{ id: string }>(
      'SELECT id FROM review_links WHERE project_id = ? AND revoked_at IS NULL ORDER BY created_at DESC LIMIT 1',
      input.projectId,
    )
    linkId = link?.id ?? null
  }
  const roundId = randomId('rnd')
  const maxRow = await dbFirst<{ max_ordinal: number | null }>(
    'SELECT MAX(ordinal) AS max_ordinal FROM notes WHERE project_id = ?',
    input.projectId,
  )
  const startOrdinal = Number(maxRow?.max_ordinal ?? 0)
  const reviewer = (input.reviewerName || parsed.find((note) => note.author)?.author || 'Imported').slice(0, 80)
  const roundInsert = env.DB.prepare(
    `INSERT INTO rounds (id, project_id, review_link_id, client_key, reviewer_name, reviewer_email, created_at)
     VALUES (?, ?, ?, ?, ?, NULL, ?)`,
  ).bind(roundId, input.projectId, linkId, `import:${randomId('imp')}`.slice(0, 100), reviewer, now)
  const noteIds: string[] = []
  const notes = parsed.slice(0, MAX_IMPORT_NOTES)
  const contextJson = JSON.stringify({ source: 'import', format: input.format })
  const chunks: D1PreparedStatement[][] = []
  for (let i = 0; i < notes.length; i += 1) {
    const note = notes[i]
    const noteId = randomId('note')
    noteIds.push(noteId)
    const createdAt = note.createdAt && note.createdAt > 0 ? Math.min(note.createdAt, now) : now
    const stmt = env.DB.prepare(
      `INSERT INTO notes (id, project_id, round_id, review_link_id, ordinal, type, text, status, url, selector, selector_quality, target_text, target_html, target_rect, viewport, user_agent, context_json, screenshot_key, created_at, resolved_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, NULL, NULL, NULL, NULL, NULL, NULL, ?, NULL, ?, NULL)`,
    ).bind(
      noteId,
      input.projectId,
      roundId,
      linkId,
      startOrdinal + i + 1,
      note.type,
      note.text,
      note.url,
      note.selector,
      contextJson,
      createdAt,
    )
    if (i === 0) chunks.push([roundInsert])
    const lastChunk = chunks[chunks.length - 1]
    lastChunk.push(stmt)
    if (lastChunk.length >= 40) chunks.push([])
  }
  for (const chunk of chunks) {
    if (chunk.length > 0) await env.DB.batch(chunk)
  }
  await invalidateReviewCacheForProject(input.projectId)
  await recordAuditEvent({
    workspaceId: input.workspaceId,
    actor: input.actor ?? null,
    action: 'notes.imported',
    targetType: 'project',
    targetId: input.projectId,
    summary: `Imported ${notes.length} ${notes.length === 1 ? 'note' : 'notes'} into ${project.name}`,
    metadata: { format: input.format, roundId, count: notes.length },
    createdAt: now,
  })
  void trackEvent(input.workspaceId, 'notes.imported', {
    projectId: input.projectId,
    format: input.format,
    count: notes.length,
  })
  return { roundId, imported: notes.length, noteIds }
}

export async function exportWorkspaceData(workspaceId: string, projectId?: string | null) {
  const workspace = await dbFirst<{ id: string; name: string; slug: string | null; brand_color: string | null; logo_url: string | null; created_at: number }>(
    'SELECT id, name, slug, brand_color, logo_url, created_at FROM workspaces WHERE id = ? LIMIT 1',
    workspaceId,
  )
  if (!workspace) throw new Error('Workspace not found.')
  const projectFilter = projectId ? ' AND p.id = ?' : ''
  const params = projectId ? [workspaceId, projectId] : [workspaceId]
  const projects = await dbAll<Record<string, unknown>>(
    `SELECT p.id, p.name, p.site_url, p.allowed_origins, p.public_key, p.badge_visible, p.brand_color, p.created_at, p.archived_at
     FROM projects p WHERE p.workspace_id = ?${projectFilter} ORDER BY p.created_at ASC`,
    ...params,
  )
  const projectIds = projects.map((project) => String(project.id))
  const empty = () => Promise.resolve([] as Array<Record<string, unknown>>)
  const scoped = (sqlBase: string, column: string) => {
    if (projectIds.length === 0) return empty()
    const placeholders = projectIds.map(() => '?').join(',')
    return dbAll<Record<string, unknown>>(`${sqlBase} WHERE ${column} IN (${placeholders}) ORDER BY created_at ASC`, ...projectIds)
  }
  const [reviewLinks, rounds, notes, noteMessages, receipts, integrations] = await Promise.all([
    scoped('SELECT id, project_id, token, label, client_name, target_url, expires_at, revoked_at, created_at FROM review_links', 'project_id'),
    scoped('SELECT id, project_id, review_link_id, client_key, reviewer_name, reviewer_email, created_at FROM rounds', 'project_id'),
    scoped('SELECT id, project_id, round_id, review_link_id, ordinal, type, text, status, url, selector, selector_quality, target_text, target_html, target_rect, viewport, user_agent, context_json, screenshot_key, created_at, resolved_at, client_verification, client_verified_at FROM notes', 'project_id'),
    projectIds.length === 0
      ? empty()
      : dbAll<Record<string, unknown>>(
          `SELECT m.id, m.note_id, m.author_kind, m.author_name, m.body, COALESCE(m.visibility, 'client') AS visibility, m.created_at
           FROM note_messages m JOIN notes n ON n.id = m.note_id
           WHERE n.project_id IN (${projectIds.map(() => '?').join(',')}) ORDER BY m.created_at ASC`,
          ...projectIds,
        ),
    scoped('SELECT id, project_id, review_link_id, round_id, decision, reviewer_name, reviewer_email, comment, target_url, open_note_count, total_note_count, resolved_note_count, verified_fixed_count, device, created_at FROM round_receipts', 'project_id'),
    dbAll<Record<string, unknown>>(
      `SELECT id, kind, name, config_json, enabled, created_at, updated_at FROM integrations WHERE workspace_id = ? ORDER BY created_at ASC`,
      workspaceId,
    ).then((rows) =>
      rows.map((row) => {
        let config: Record<string, unknown> = {}
        try {
          const parsed = JSON.parse(String(row.config_json ?? '{}')) as unknown
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            const { signingSecret: _signingSecret, ...safeConfig } = parsed as Record<string, unknown>
            config = safeConfig
          }
        } catch {
          config = {}
        }
        return {
          id: row.id,
          kind: row.kind,
          name: row.name,
          config,
          enabled: row.enabled,
          createdAt: row.created_at,
          updatedAt: row.updated_at,
        }
      }),
    ),
  ])
  return {
    exportedAt: Date.now(),
    format: 'pinloom-workspace-export-v1',
    workspace,
    projects,
    reviewLinks,
    rounds,
    notes,
    noteMessages,
    roundReceipts: receipts,
    integrations: projectId ? [] : integrations,
  }
}
