import { randomId } from './crypto.server'
import { dbAll, dbFirst, dbRun, parseJson } from './db.server'

export type SnapshotNote = {
  id: string
  ordinal: number
  type: string
  text: string
  status: 'OPEN' | 'RESOLVED'
  selector: string | null
  url: string | null
  clientVerification: 'fixed' | 'still_broken' | null
  verifiedAt: number | null
  createdAt: number
}

export type SnapshotDiff = {
  added: number
  removed: number
  resolved: number
  reopened: number
  verifiedFixed: number
  stillBroken: number
  addedNotes: Array<{ id: string; ordinal: number; text: string }>
  resolvedNotes: Array<{ id: string; ordinal: number; text: string }>
  reopenedNotes: Array<{ id: string; ordinal: number; text: string }>
}

export type RoundSnapshotSummary = {
  id: string
  version: number
  decision: string
  reviewerName: string | null
  roundId: string | null
  reviewLinkId: string | null
  createdAt: number
  noteCount: number
  diff: SnapshotDiff
}

/** Raw DB shape of a `round_receipts` row, including the additive version/snapshot columns. */
export type ReceiptRecord = {
  id: string
  workspace_id: string
  project_id: string
  review_link_id: string | null
  round_id: string | null
  decision: 'approved' | 'changes_requested' | string
  reviewer_name: string | null
  reviewer_email: string | null
  comment: string | null
  target_url: string | null
  open_note_count: number
  total_note_count: number
  resolved_note_count: number
  verified_fixed_count: number
  device: string | null
  user_agent: string | null
  round_version?: number | null
  snapshot_id?: string | null
  created_at: number
}

export type ReceiptProject = {
  id: string
  name: string
  site_url: string
}

export type ReceiptWithSnapshot = {
  receipt: ReceiptRecord
  notes: SnapshotNote[]
  project: ReceiptProject
}

const MAX_DIFF_NOTE_LIST = 20
const MAX_INITIAL_NOTE_LIST = 50
const SNAPSHOT_NOTE_COLUMNS =
  'id, ordinal, type, text, status, selector, url, client_verification, client_verified_at, created_at'

type SnapshotRow = {
  id: string
  workspace_id?: string
  project_id?: string
  review_link_id: string | null
  round_id: string | null
  version: number
  decision: string
  reviewer_name: string | null
  snapshot_json?: string | null
  note_count?: number | null
  diff_json?: string | null
  created_at: number
}

type SnapshotNoteRow = {
  id: string
  ordinal: number
  type: string
  text: string
  status: string
  selector: string | null
  url: string | null
  client_verification: string | null
  client_verified_at: number | null
  created_at: number
}

function normalizeStatus(value: string | null | undefined): SnapshotNote['status'] {
  return (value ?? '').toUpperCase() === 'RESOLVED' ? 'RESOLVED' : 'OPEN'
}

function normalizeVerification(value: string | null | undefined): SnapshotNote['clientVerification'] {
  if (value === 'fixed') return 'fixed'
  if (value === 'still_broken') return 'still_broken'
  return null
}

function mapSnapshotNoteRow(row: SnapshotNoteRow): SnapshotNote {
  return {
    id: row.id,
    ordinal: Number(row.ordinal ?? 0),
    type: row.type,
    text: row.text,
    status: normalizeStatus(row.status),
    selector: row.selector ?? null,
    url: row.url ?? null,
    clientVerification: normalizeVerification(row.client_verification),
    verifiedAt: row.client_verified_at === null || row.client_verified_at === undefined ? null : Number(row.client_verified_at),
    createdAt: Number(row.created_at ?? 0),
  }
}

function parseSnapshotNotes(raw: string | null | undefined): SnapshotNote[] | null {
  const parsed = parseJson<{ notes?: unknown } | null>(raw, null)
  if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.notes)) return null
  return parsed.notes
    .filter((note): note is Partial<SnapshotNote> => Boolean(note) && typeof note === 'object' && typeof (note as SnapshotNote).id === 'string')
    .map((note) => ({
      id: note.id as string,
      ordinal: Number(note.ordinal ?? 0),
      type: typeof note.type === 'string' ? note.type : 'change',
      text: typeof note.text === 'string' ? note.text : '',
      status: normalizeStatus(note.status),
      selector: typeof note.selector === 'string' ? note.selector : null,
      url: typeof note.url === 'string' ? note.url : null,
      clientVerification: normalizeVerification(note.clientVerification),
      verifiedAt: typeof note.verifiedAt === 'number' ? note.verifiedAt : null,
      createdAt: Number(note.createdAt ?? 0),
    }))
}

function noteListEntry(note: SnapshotNote): { id: string; ordinal: number; text: string } {
  return { id: note.id, ordinal: note.ordinal, text: note.text }
}

function parseDiffNoteList(raw: unknown): Array<{ id: string; ordinal: number; text: string }> {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is { id: string; ordinal?: unknown; text?: unknown } => Boolean(item) && typeof item === 'object' && typeof (item as { id?: unknown }).id === 'string')
    .slice(0, MAX_DIFF_NOTE_LIST)
    .map((item) => ({
      id: item.id,
      ordinal: Number(item.ordinal ?? 0),
      text: typeof item.text === 'string' ? item.text : '',
    }))
}

function parseSnapshotDiff(raw: string | null | undefined): SnapshotDiff | null {
  const parsed = parseJson<Partial<SnapshotDiff> | null>(raw, null)
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0)
  return {
    added: count(parsed.added),
    removed: count(parsed.removed),
    resolved: count(parsed.resolved),
    reopened: count(parsed.reopened),
    verifiedFixed: count(parsed.verifiedFixed),
    stillBroken: count(parsed.stillBroken),
    addedNotes: parseDiffNoteList(parsed.addedNotes),
    resolvedNotes: parseDiffNoteList(parsed.resolvedNotes),
    reopenedNotes: parseDiffNoteList(parsed.reopenedNotes),
  }
}

/**
 * Compare two note snapshots by note id. `previous` is the earlier version (null for v1).
 * Resolved/reopened track status transitions; verifiedFixed/stillBroken track newly observed
 * client verification states that were not present on the same note in the previous snapshot.
 */
export function diffSnapshots(previous: SnapshotNote[] | null, current: SnapshotNote[]): SnapshotDiff {
  if (previous === null) {
    return {
      added: current.length,
      removed: 0,
      resolved: 0,
      reopened: 0,
      verifiedFixed: 0,
      stillBroken: 0,
      addedNotes: current.slice(0, MAX_INITIAL_NOTE_LIST).map(noteListEntry),
      resolvedNotes: [],
      reopenedNotes: [],
    }
  }

  const prevById = new Map(previous.map((note) => [note.id, note]))
  const currentIds = new Set(current.map((note) => note.id))

  const addedNotes: SnapshotDiff['addedNotes'] = []
  const resolvedNotes: SnapshotDiff['resolvedNotes'] = []
  const reopenedNotes: SnapshotDiff['reopenedNotes'] = []
  let added = 0
  let resolved = 0
  let reopened = 0
  let verifiedFixed = 0
  let stillBroken = 0

  for (const note of current) {
    const prev = prevById.get(note.id)
    if (!prev) {
      added += 1
      if (addedNotes.length < MAX_DIFF_NOTE_LIST) addedNotes.push(noteListEntry(note))
    } else {
      if (prev.status === 'OPEN' && note.status === 'RESOLVED') {
        resolved += 1
        if (resolvedNotes.length < MAX_DIFF_NOTE_LIST) resolvedNotes.push(noteListEntry(note))
      } else if (prev.status === 'RESOLVED' && note.status === 'OPEN') {
        reopened += 1
        if (reopenedNotes.length < MAX_DIFF_NOTE_LIST) reopenedNotes.push(noteListEntry(note))
      }
    }
    if (note.clientVerification === 'fixed' && prev?.clientVerification !== 'fixed') verifiedFixed += 1
    if (note.clientVerification === 'still_broken' && prev?.clientVerification !== 'still_broken') stillBroken += 1
  }

  let removed = 0
  for (const note of previous) {
    if (!currentIds.has(note.id)) removed += 1
  }

  return {
    added,
    removed,
    resolved,
    reopened,
    verifiedFixed,
    stillBroken,
    addedNotes,
    resolvedNotes,
    reopenedNotes,
  }
}

function cleanInline(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

function escapeCell(value: string | null | undefined): string {
  const text = cleanInline(value)
  if (!text) return '-'
  return text.replace(/\\/g, '\\\\').replace(/\|/g, '\\|')
}

function formatIsoDate(ms: number): string {
  if (!Number.isFinite(ms)) return 'Unknown'
  try {
    return new Date(ms).toISOString()
  } catch {
    return 'Unknown'
  }
}

function decisionLabel(decision: string): string {
  if (decision === 'approved') return 'Approved'
  if (decision === 'changes_requested') return 'Changes requested'
  return decision || 'Unknown'
}

function verificationLabel(verification: SnapshotNote['clientVerification']): string {
  if (verification === 'fixed') return 'Verified fixed'
  if (verification === 'still_broken') return 'Still broken'
  return '-'
}

function formatReviewer(input: { reviewerName?: string | null; reviewerEmail?: string | null }): string {
  const name = cleanInline(input.reviewerName)
  const email = cleanInline(input.reviewerEmail)
  if (name && email) return `${name} <${email}>`
  return name || email || 'Client'
}

/** Render a clean, shareable Markdown receipt for a sign-off and its snapshotted notes. */
export function buildReceiptMarkdown(input: {
  projectName: string
  projectSiteUrl?: string | null
  workspaceName?: string | null
  receipt: {
    id: string
    decision: string
    reviewerName?: string | null
    reviewerEmail?: string | null
    comment?: string | null
    createdAt: number
    openNoteCount?: number
    totalNoteCount?: number
    resolvedNoteCount?: number
    verifiedFixedCount?: number
    device?: string | null
    targetUrl?: string | null
    roundVersion?: number | null
  }
  notes: SnapshotNote[]
}): string {
  const { receipt, notes } = input
  const projectName = cleanInline(input.projectName) || 'Untitled project'
  const siteUrl = cleanInline(input.projectSiteUrl)
  const workspaceName = cleanInline(input.workspaceName)

  const total = receipt.totalNoteCount ?? notes.length
  const open = receipt.openNoteCount ?? notes.filter((note) => note.status === 'OPEN').length
  const resolved = receipt.resolvedNoteCount ?? notes.filter((note) => note.status === 'RESOLVED').length
  const verifiedFixed = receipt.verifiedFixedCount ?? notes.filter((note) => note.clientVerification === 'fixed').length

  const lines: string[] = []
  lines.push(`# Client sign-off receipt – ${projectName}`)
  lines.push('')
  lines.push(`- **Decision:** ${decisionLabel(receipt.decision)}`)
  lines.push(`- **Reviewer:** ${cleanInline(formatReviewer(receipt))}`)
  lines.push(`- **Date:** ${formatIsoDate(receipt.createdAt)}`)
  if (workspaceName) lines.push(`- **Workspace:** ${workspaceName}`)
  lines.push(`- **Project:** ${projectName}${siteUrl ? ` (${siteUrl})` : ''}`)
  const targetUrl = cleanInline(receipt.targetUrl)
  if (targetUrl) lines.push(`- **Target URL:** ${targetUrl}`)
  if (receipt.roundVersion !== null && receipt.roundVersion !== undefined) {
    lines.push(`- **Round version:** v${receipt.roundVersion}`)
  }
  const device = cleanInline(receipt.device)
  if (device) lines.push(`- **Device:** ${device}`)
  lines.push(`- **Notes:** ${total} total · ${open} open · ${resolved} resolved · ${verifiedFixed} verified fixed`)
  lines.push(`- **Receipt ID:** \`${cleanInline(receipt.id)}\``)
  lines.push('')
  lines.push('## Comment')
  lines.push('')
  const rawComment = (receipt.comment ?? '').replace(/\r\n?/g, '\n').trim()
  if (rawComment) {
    for (const line of rawComment.split('\n')) {
      lines.push(line.trim() ? `> ${line.trim()}` : '>')
    }
  } else {
    lines.push('_No comment provided._')
  }
  lines.push('')
  lines.push('## Notes')
  lines.push('')
  if (notes.length === 0) {
    lines.push('_No notes were captured._')
  } else {
    lines.push('| # | Type | Status | Verification | Note | Selector | URL |')
    lines.push('| --- | --- | --- | --- | --- | --- | --- |')
    for (const note of notes) {
      lines.push(
        `| ${note.ordinal} | ${escapeCell(note.type)} | ${note.status} | ${verificationLabel(note.clientVerification)} | ${escapeCell(note.text)} | ${escapeCell(note.selector)} | ${escapeCell(note.url)} |`,
      )
    }
  }
  lines.push('')
  return lines.join('\n')
}

/** Read the project's current notes in the canonical snapshot shape. */
export async function snapshotCurrentNotes(projectId: string, now: number): Promise<SnapshotNote[]> {
  void now
  const rows = await dbAll<SnapshotNoteRow>(
    `SELECT ${SNAPSHOT_NOTE_COLUMNS} FROM notes WHERE project_id = ? ORDER BY ordinal ASC, created_at ASC`,
    projectId,
  )
  return rows.map(mapSnapshotNoteRow)
}

/**
 * Create a new immutable round snapshot for a project. Version starts at 1 and increments
 * from the latest existing snapshot regardless of review link.
 */
export async function createRoundSnapshot(input: {
  workspaceId: string
  projectId: string
  reviewLinkId: string | null
  roundId: string | null
  decision: 'approved' | 'changes_requested'
  reviewerName?: string | null
  now?: number
}): Promise<{ snapshotId: string; version: number; diff: SnapshotDiff }> {
  const now = input.now ?? Date.now()
  const project = await dbFirst<{ id: string }>(
    'SELECT id FROM projects WHERE id = ? AND workspace_id = ? LIMIT 1',
    input.projectId,
    input.workspaceId,
  )
  if (!project) throw new Error('Project not found')

  const previousRow = await dbFirst<SnapshotRow>(
    'SELECT id, version, snapshot_json FROM round_snapshots WHERE project_id = ? AND workspace_id = ? ORDER BY version DESC, rowid DESC LIMIT 1',
    input.projectId,
    input.workspaceId,
  )
  const previousNotes = previousRow ? parseSnapshotNotes(previousRow.snapshot_json) : null
  const currentNotes = await snapshotCurrentNotes(input.projectId, now)
  const diff = diffSnapshots(previousNotes, currentNotes)
  const version = previousRow ? Number(previousRow.version) + 1 : 1
  const snapshotId = randomId('snap')
  const reviewerName = cleanInline(input.reviewerName) || null
  const snapshotJson = JSON.stringify({ notes: currentNotes })
  const diffJson = JSON.stringify(diff)

  await dbRun(
    'INSERT INTO round_snapshots (id, workspace_id, project_id, review_link_id, round_id, version, decision, reviewer_name, snapshot_json, note_count, diff_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    snapshotId,
    input.workspaceId,
    input.projectId,
    input.reviewLinkId,
    input.roundId,
    version,
    input.decision,
    reviewerName,
    snapshotJson,
    currentNotes.length,
    diffJson,
    now,
  )

  return { snapshotId, version, diff }
}

/**
 * List snapshots for a project ordered newest first, each with a diff against the
 * immediately preceding version (v1 diffs against an empty baseline).
 */
export async function listRoundSnapshots(
  projectId: string,
  workspaceId: string,
  limit = 20,
): Promise<RoundSnapshotSummary[]> {
  const project = await dbFirst<{ id: string }>(
    'SELECT id FROM projects WHERE id = ? AND workspace_id = ? LIMIT 1',
    projectId,
    workspaceId,
  )
  if (!project) return []

  const safeLimit = Math.max(1, Math.min(100, Math.trunc(limit)))
  const rows = await dbAll<SnapshotRow>(
    'SELECT id, workspace_id, project_id, review_link_id, round_id, version, decision, reviewer_name, note_count, diff_json, CASE WHEN diff_json IS NULL THEN snapshot_json END AS snapshot_json, created_at FROM round_snapshots WHERE project_id = ? AND workspace_id = ? ORDER BY version DESC, rowid DESC LIMIT ?',
    projectId,
    workspaceId,
    safeLimit,
  )

  const parsedNotes = rows.map((row) => (row.diff_json ? null : parseSnapshotNotes(row.snapshot_json) ?? []))

  return rows.map((row, index) => {
    const notes = parsedNotes[index]
    const stored = row.diff_json ? parseSnapshotDiff(row.diff_json) : null
    const previousParsed = index + 1 < rows.length ? parsedNotes[index + 1] : null
    const previous = previousParsed
    return {
      id: row.id,
      version: Number(row.version),
      decision: row.decision,
      reviewerName: row.reviewer_name ?? null,
      roundId: row.round_id ?? null,
      reviewLinkId: row.review_link_id ?? null,
      createdAt: Number(row.created_at),
      noteCount: stored ? Number(row.note_count ?? 0) : (notes ?? []).length,
      diff: stored ?? diffSnapshots(previous, notes ?? []),
    }
  })
}

async function loadReceiptWithSnapshot(
  workspaceId: string,
  projectId: string,
  receipt: ReceiptRecord | null,
): Promise<ReceiptWithSnapshot | null> {
  if (!receipt) return null
  const project = await dbFirst<ReceiptProject>(
    'SELECT id, name, site_url FROM projects WHERE id = ? AND workspace_id = ? LIMIT 1',
    projectId,
    workspaceId,
  )
  if (!project) return null

  let notes: SnapshotNote[] | null = null
  if (receipt.snapshot_id) {
    const snapshot = await dbFirst<{ snapshot_json: string }>(
      'SELECT snapshot_json FROM round_snapshots WHERE id = ? AND project_id = ? AND workspace_id = ? LIMIT 1',
      receipt.snapshot_id,
      projectId,
      workspaceId,
    )
    if (snapshot) notes = parseSnapshotNotes(snapshot.snapshot_json)
  }
  if (!notes) {
    notes = await snapshotCurrentNotes(projectId, Date.now())
  }

  return {
    receipt: {
      ...receipt,
      round_version: receipt.round_version ?? null,
      snapshot_id: receipt.snapshot_id ?? null,
    },
    notes,
    project,
  }
}

/**
 * Load a receipt plus the exact notes snapshot captured with it (if available), or the
 * project's current notes for legacy receipts with no snapshot/version.
 * `receipt` is the raw snake_case `round_receipts` row, `project` is `{ id, name, site_url }`.
 */
export async function getReceiptWithSnapshot(input: {
  workspaceId: string
  projectId: string
  receiptId: string
}): Promise<ReceiptWithSnapshot | null> {
  const receipt = await dbFirst<ReceiptRecord>(
    'SELECT * FROM round_receipts WHERE id = ? AND project_id = ? AND workspace_id = ? LIMIT 1',
    input.receiptId,
    input.projectId,
    input.workspaceId,
  )
  return loadReceiptWithSnapshot(input.workspaceId, input.projectId, receipt)
}

/** Load the most recent receipt for a project with its snapshot/current notes. */
export async function getLatestReceiptForProject(input: {
  workspaceId: string
  projectId: string
}): Promise<ReceiptWithSnapshot | null> {
  const receipt = await dbFirst<ReceiptRecord>(
    'SELECT * FROM round_receipts WHERE project_id = ? AND workspace_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1',
    input.projectId,
    input.workspaceId,
  )
  return loadReceiptWithSnapshot(input.workspaceId, input.projectId, receipt)
}
