import { recordAuditEvent } from './audit.server'
import { randomId } from './crypto.server'
import { dbAll, dbFirst, dbRun } from './db.server'
import { clientSignoffEmail, clientVerificationEmail } from './email-templates.server'
import { sendPlatformEmail } from './email.server'
import { env, getAppUrl } from './env.server'
import { invalidateReviewCacheByToken } from './review-cache.server'
import { createRoundSnapshot } from './rounds.server'

export type SignoffDecision = 'approved' | 'changes_requested'
export type NoteVerificationState = 'fixed' | 'still_broken'

export type RoundReceiptRow = {
  id: string
  workspace_id: string
  project_id: string
  review_link_id: string | null
  round_id: string | null
  decision: SignoffDecision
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

export type PublicSignoff = {
  id: string
  decision: SignoffDecision
  reviewerName: string | null
  comment: string | null
  targetUrl: string | null
  openNoteCount: number
  totalNoteCount: number
  resolvedNoteCount: number
  verifiedFixedCount: number
  device: string | null
  createdAt: number
}

export type VerificationSummary = {
  totalNotes: number
  openNotes: number
  resolvedNotes: number
  verifiedFixed: number
  stillBroken: number
  pendingVerification: number
}

export class ClientLoopError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ClientLoopError'
    this.status = status
    this.code = code
  }
}

export function describeDevice(userAgent: string | null | undefined): string | null {
  const ua = (userAgent ?? '').trim()
  if (!ua) return null
  const lower = ua.toLowerCase()
  const os = /iphone|ipad|ipod/.test(lower)
    ? 'iOS'
    : /android/.test(lower)
      ? 'Android'
      : /macintosh|mac os x/.test(lower)
        ? 'macOS'
        : /windows/.test(lower)
          ? 'Windows'
          : /cros/.test(lower)
            ? 'ChromeOS'
            : /linux/.test(lower)
              ? 'Linux'
              : null
  const browser = /edg\//.test(lower)
    ? 'Edge'
    : /opr\/|opera/.test(lower)
      ? 'Opera'
      : /firefox\//.test(lower)
        ? 'Firefox'
        : /chrome\/|crios\//.test(lower)
          ? 'Chrome'
          : /safari\//.test(lower)
            ? 'Safari'
            : null
  const parts = [os, browser].filter(Boolean)
  if (parts.length > 0) return parts.join(' · ')
  return /mobile/.test(lower) ? 'Mobile browser' : 'Desktop browser'
}

export function serializeSignoff(row: RoundReceiptRow): PublicSignoff {
  return {
    id: row.id,
    decision: row.decision === 'changes_requested' ? 'changes_requested' : 'approved',
    reviewerName: row.reviewer_name ?? null,
    comment: row.comment ?? null,
    targetUrl: row.target_url ?? null,
    openNoteCount: Number(row.open_note_count ?? 0),
    totalNoteCount: Number(row.total_note_count ?? 0),
    resolvedNoteCount: Number(row.resolved_note_count ?? 0),
    verifiedFixedCount: Number(row.verified_fixed_count ?? 0),
    device: row.device ?? null,
    createdAt: row.created_at,
  }
}

export async function loadLatestSignoff(
  projectId: string,
  reviewLinkId?: string | null,
): Promise<RoundReceiptRow | null> {
  if (reviewLinkId) {
    return dbFirst<RoundReceiptRow>(
      'SELECT * FROM round_receipts WHERE project_id = ? AND review_link_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1',
      projectId,
      reviewLinkId,
    )
  }
  return dbFirst<RoundReceiptRow>(
    'SELECT * FROM round_receipts WHERE project_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 1',
    projectId,
  )
}

export async function loadVerificationSummary(projectId: string): Promise<VerificationSummary> {
  const row = await dbFirst<{
    total_notes: number
    open_notes: number
    resolved_notes: number
    verified_fixed: number
    still_broken: number
    pending_verification: number
  }>(
    `SELECT
       COUNT(*) AS total_notes,
       SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) AS open_notes,
       SUM(CASE WHEN status = 'RESOLVED' THEN 1 ELSE 0 END) AS resolved_notes,
       SUM(CASE WHEN client_verification = 'fixed' THEN 1 ELSE 0 END) AS verified_fixed,
       SUM(CASE WHEN client_verification = 'still_broken' THEN 1 ELSE 0 END) AS still_broken,
       SUM(CASE WHEN status = 'RESOLVED' AND (client_verification IS NULL OR client_verification = '') THEN 1 ELSE 0 END) AS pending_verification
     FROM notes WHERE project_id = ?`,
    projectId,
  )
  return {
    totalNotes: Number(row?.total_notes ?? 0),
    openNotes: Number(row?.open_notes ?? 0),
    resolvedNotes: Number(row?.resolved_notes ?? 0),
    verifiedFixed: Number(row?.verified_fixed ?? 0),
    stillBroken: Number(row?.still_broken ?? 0),
    pendingVerification: Number(row?.pending_verification ?? 0),
  }
}

function cleanText(value: string | null | undefined, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, max) : null
}

export async function recordRoundSignoff(input: {
  workspaceId: string
  projectId: string
  projectName: string
  reviewLinkId: string
  token: string
  decision: SignoffDecision
  reviewerName?: string | null
  reviewerEmail?: string | null
  comment?: string | null
  targetUrl?: string | null
  userAgent?: string | null
  actorName?: string | null
  now?: number
}): Promise<{ receipt: RoundReceiptRow; signoff: PublicSignoff }> {
  const now = input.now ?? Date.now()
  const counts = await loadVerificationSummary(input.projectId)
  if (counts.totalNotes === 0) {
    throw new ClientLoopError(400, 'no_notes', 'There are no notes to sign off yet.')
  }
  const latestRound = await dbFirst<{ id: string }>(
    'SELECT id FROM rounds WHERE project_id = ? AND (review_link_id = ? OR review_link_id IS NULL) ORDER BY created_at DESC, rowid DESC LIMIT 1',
    input.projectId,
    input.reviewLinkId,
  )
  const reviewerName = cleanText(input.reviewerName, 80)
  const comment = cleanText(input.comment, 2000)
  const snapshot = await createRoundSnapshot({
    workspaceId: input.workspaceId,
    projectId: input.projectId,
    reviewLinkId: input.reviewLinkId,
    roundId: latestRound?.id ?? null,
    decision: input.decision,
    reviewerName,
    now,
  })
  const id = randomId('rcpt')
  const receipt: RoundReceiptRow = {
    id,
    workspace_id: input.workspaceId,
    project_id: input.projectId,
    review_link_id: input.reviewLinkId,
    round_id: latestRound?.id ?? null,
    decision: input.decision,
    reviewer_name: reviewerName,
    reviewer_email: cleanText(input.reviewerEmail, 254)?.toLowerCase() ?? null,
    comment,
    target_url: cleanText(input.targetUrl, 2000),
    open_note_count: counts.openNotes,
    total_note_count: counts.totalNotes,
    resolved_note_count: counts.resolvedNotes,
    verified_fixed_count: counts.verifiedFixed,
    device: describeDevice(input.userAgent),
    user_agent: cleanText(input.userAgent, 400),
    round_version: snapshot.version,
    snapshot_id: snapshot.snapshotId,
    created_at: now,
  }
  await dbRun(
    'INSERT INTO round_receipts (id, workspace_id, project_id, review_link_id, round_id, decision, reviewer_name, reviewer_email, comment, target_url, open_note_count, total_note_count, resolved_note_count, verified_fixed_count, device, user_agent, round_version, snapshot_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    receipt.id,
    receipt.workspace_id,
    receipt.project_id,
    receipt.review_link_id,
    receipt.round_id,
    receipt.decision,
    receipt.reviewer_name,
    receipt.reviewer_email,
    receipt.comment,
    receipt.target_url,
    receipt.open_note_count,
    receipt.total_note_count,
    receipt.resolved_note_count,
    receipt.verified_fixed_count,
    receipt.device,
    receipt.user_agent,
    receipt.round_version ?? null,
    receipt.snapshot_id ?? null,
    receipt.created_at,
  )
  await invalidateReviewCacheByToken(input.token)
  const approved = input.decision === 'approved'
  await recordAuditEvent({
    workspaceId: input.workspaceId,
    actor: {
      name: input.actorName ?? (receipt.reviewer_name || 'Client'),
      email: receipt.reviewer_email,
    },
    action: approved ? 'review.approved' : 'review.changes_requested',
    targetType: 'project',
    targetId: input.projectId,
    summary: approved
      ? `${receipt.reviewer_name || 'Client'} approved ${input.projectName}`
      : `${receipt.reviewer_name || 'Client'} requested changes on ${input.projectName}`,
    metadata: {
      receiptId: receipt.id,
      reviewLinkId: input.reviewLinkId,
      openNoteCount: receipt.open_note_count,
      totalNoteCount: receipt.total_note_count,
      device: receipt.device,
    },
    createdAt: now,
  })
  return { receipt, signoff: serializeSignoff(receipt) }
}

export async function recordNoteVerification(input: {
  workspaceId: string
  projectId: string
  projectName: string
  noteId: string
  token: string
  state: NoteVerificationState
  reviewerName?: string | null
  comment?: string | null
  now?: number
}): Promise<{
  noteId: string
  ordinal: number
  noteText: string
  state: NoteVerificationState
  verifiedAt: number
  status: 'OPEN' | 'RESOLVED'
}> {
  const now = input.now ?? Date.now()
  const note = await dbFirst<{ id: string; ordinal: number; status: string; text: string; project_id: string }>(
    'SELECT id, ordinal, status, text, project_id FROM notes WHERE id = ? AND project_id = ? LIMIT 1',
    input.noteId,
    input.projectId,
  )
  if (!note) throw new ClientLoopError(404, 'not_found', 'Note not found.')
  if (note.status !== 'RESOLVED') {
    throw new ClientLoopError(409, 'note_not_resolved', 'This note is not resolved yet.')
  }
  const reviewerName = cleanText(input.reviewerName, 80)
  const comment = cleanText(input.comment, 1000)
  const fixed = input.state === 'fixed'
  const suffix = comment ? ': ' + comment : ''
  const messageBody = fixed
    ? 'Client confirmed this looks fixed' + suffix
    : 'Client reported this is still broken' + suffix
  if (fixed) {
    await env.DB.batch([
      env.DB.prepare('UPDATE notes SET client_verification = ?, client_verified_at = ? WHERE id = ?').bind(
        'fixed',
        now,
        note.id,
      ),
      env.DB.prepare(
        'INSERT INTO note_messages (id, note_id, author_kind, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).bind(randomId('msg'), note.id, 'system', null, messageBody, now),
    ])
  } else {
    await env.DB.batch([
      env.DB.prepare(
        "UPDATE notes SET status = 'OPEN', resolved_at = NULL, client_verification = ?, client_verified_at = ? WHERE id = ?",
      ).bind('still_broken', now, note.id),
      env.DB.prepare(
        'INSERT INTO note_messages (id, note_id, author_kind, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      ).bind(randomId('msg'), note.id, 'system', null, messageBody, now),
    ])
  }
  await invalidateReviewCacheByToken(input.token)
  await recordAuditEvent({
    workspaceId: input.workspaceId,
    actor: { name: reviewerName || 'Client' },
    action: fixed ? 'note.verified_fixed' : 'note.reported_still_broken',
    targetType: 'note',
    targetId: note.id,
    summary: fixed
      ? `${reviewerName || 'Client'} confirmed note #${note.ordinal} looks fixed on ${input.projectName}`
      : `${reviewerName || 'Client'} reported note #${note.ordinal} is still broken on ${input.projectName}`,
    metadata: { noteId: note.id, projectId: input.projectId, state: input.state, comment },
    createdAt: now,
  })
  return {
    noteId: note.id,
    ordinal: note.ordinal,
    noteText: note.text,
    state: input.state,
    verifiedAt: now,
    status: fixed ? 'RESOLVED' : 'OPEN',
  }
}

type RecipientRow = { id: string; email: string }

async function loadNotificationRecipients(workspaceId: string): Promise<RecipientRow[]> {
  return dbAll<RecipientRow>(
    "SELECT u.id, u.email FROM workspace_members m JOIN users u ON u.id = m.user_id WHERE m.workspace_id = ? AND UPPER(m.role) IN ('OWNER', 'ADMIN') ORDER BY CASE UPPER(m.role) WHEN 'OWNER' THEN 0 ELSE 1 END, m.created_at ASC LIMIT 10",
    workspaceId,
  )
}

export async function deliverSignoffNotification(receiptId: string): Promise<void> {
  const receipt = await dbFirst<RoundReceiptRow>('SELECT * FROM round_receipts WHERE id = ?', receiptId)
  if (!receipt) return
  const project = await dbFirst<{ name: string }>('SELECT name FROM projects WHERE id = ?', receipt.project_id)
  const workspace = await dbFirst<{ name: string }>('SELECT name FROM workspaces WHERE id = ?', receipt.workspace_id)
  if (!project || !workspace) return
  const recipients = await loadNotificationRecipients(receipt.workspace_id)
  if (recipients.length === 0) return
  const appUrl = getAppUrl()
  const content = clientSignoffEmail({
    projectName: project.name,
    workspaceName: workspace.name,
    projectId: receipt.project_id,
    decision: receipt.decision === 'changes_requested' ? 'changes_requested' : 'approved',
    reviewerName: receipt.reviewer_name,
    comment: receipt.comment,
    openNoteCount: receipt.open_note_count,
    totalNoteCount: receipt.total_note_count,
    resolvedNoteCount: receipt.resolved_note_count,
    verifiedFixedCount: receipt.verified_fixed_count,
    device: receipt.device,
    targetUrl: receipt.target_url,
    appUrl,
  })
  await Promise.all(
    recipients.map((recipient) =>
      sendPlatformEmail(env, {
        to: recipient.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'client_signoff',
        userId: recipient.id,
        workspaceId: receipt.workspace_id,
        idempotencyKey: 'signoff:' + receipt.id + ':' + recipient.email.toLowerCase(),
      }).catch(() => undefined),
    ),
  )
}

export async function deliverVerificationNotification(input: {
  workspaceId: string
  projectId: string
  noteId: string
  ordinal: number
  noteText: string
  state: NoteVerificationState
  reviewerName: string | null
  comment: string | null
  verifiedAt: number
}): Promise<void> {
  const project = await dbFirst<{ name: string }>('SELECT name FROM projects WHERE id = ?', input.projectId)
  const workspace = await dbFirst<{ name: string }>('SELECT name FROM workspaces WHERE id = ?', input.workspaceId)
  if (!project || !workspace) return
  const recipients = await loadNotificationRecipients(input.workspaceId)
  if (recipients.length === 0) return
  const appUrl = getAppUrl()
  const content = clientVerificationEmail({
    projectName: project.name,
    workspaceName: workspace.name,
    projectId: input.projectId,
    noteOrdinal: input.ordinal,
    noteText: input.noteText,
    state: input.state,
    reviewerName: input.reviewerName,
    comment: input.comment,
    appUrl,
  })
  await Promise.all(
    recipients.map((recipient) =>
      sendPlatformEmail(env, {
        to: recipient.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'client_verification',
        userId: recipient.id,
        workspaceId: input.workspaceId,
        idempotencyKey: 'verify:' + input.noteId + ':' + input.verifiedAt + ':' + recipient.email.toLowerCase(),
      }).catch(() => undefined),
    ),
  )
}
