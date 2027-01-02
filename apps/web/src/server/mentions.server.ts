import { randomId } from './crypto.server'
import { dbAll, dbFirst, dbRun } from './db.server'
import { noteMentionEmail } from './email-templates.server'
import { sendPlatformEmail } from './email.server'
import { env, getAppUrl } from './env.server'

const MENTION_RE = /@([A-Za-z0-9._%+-]+)/g
const MAX_MENTION_TOKENS = 10
const MAX_MENTION_RECIPIENTS = 10

type WorkspaceMemberUserRow = {
  id: string
  email: string
  name: string | null
}

/**
 * Extract unique @mention tokens from a message body.
 * Tokens are lowercased, at least 2 characters long, and capped at 10.
 */
export function extractMentionTokens(body: string): string[] {
  if (typeof body !== 'string' || !body) return []
  const seen = new Set<string>()
  const tokens: string[] = []
  for (const match of body.matchAll(MENTION_RE)) {
    const token = (match[1] ?? '').toLowerCase()
    if (token.length < 2) continue
    if (seen.has(token)) continue
    seen.add(token)
    tokens.push(token)
    if (tokens.length >= MAX_MENTION_TOKENS) break
  }
  return tokens
}

function mentionMatchKeys(user: WorkspaceMemberUserRow): string[] {
  const email = (user.email ?? '').trim().toLowerCase()
  const localPart = email.includes('@') ? email.slice(0, email.indexOf('@')) : email
  const name = (user.name ?? '').trim().toLowerCase()
  const compactName = name.replace(/\s+/g, '')
  const firstName = name.split(/\s+/)[0] ?? ''
  return [email, localPart, name, compactName, firstName].filter((key) => key.length >= 2)
}

export async function notifyInternalMentions(input: {
  workspaceId: string
  noteId: string
  messageId: string
  body: string
  actorUserId?: string | null
  actorName?: string | null
  actorEmail?: string | null
  projectId?: string | null
  projectName?: string | null
  now?: number
}): Promise<{ mentionedUserIds: string[] }> {
  const tokens = extractMentionTokens(input.body ?? '')
  if (tokens.length === 0) return { mentionedUserIds: [] }

  let members: WorkspaceMemberUserRow[] = []
  try {
    members = await dbAll<WorkspaceMemberUserRow>(
      `SELECT u.id, u.email, u.name
       FROM workspace_members m
       JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ?
       ORDER BY m.created_at ASC
       LIMIT 500`,
      input.workspaceId,
    )
  } catch (error) {
    console.warn('note_mention_member_query_failed', {
      workspaceId: input.workspaceId,
      name: error instanceof Error ? error.name : 'unknown',
    })
    return { mentionedUserIds: [] }
  }

  const tokenSet = new Set(tokens)
  const actorId = input.actorUserId ?? null
  const matched = members
    .filter((member) => {
      if (actorId && member.id === actorId) return false
      return mentionMatchKeys(member).some((key) => tokenSet.has(key))
    })
    .slice(0, MAX_MENTION_RECIPIENTS)

  if (matched.length === 0) return { mentionedUserIds: [] }

  const now = input.now ?? Date.now()
  const appUrl = getAppUrl(env)

  let noteText: string | null = null
  try {
    const note = await dbFirst<{ text: string | null }>(
      `SELECT n.text
       FROM notes n
       JOIN projects p ON p.id = n.project_id
       WHERE n.id = ? AND p.workspace_id = ?
       LIMIT 1`,
      input.noteId,
      input.workspaceId,
    )
    noteText = note?.text ?? null
  } catch {
    noteText = null
  }

  const mentionedUserIds: string[] = []

  for (const member of matched) {
    mentionedUserIds.push(member.id)

    try {
      await dbRun(
        `INSERT OR IGNORE INTO note_mentions
           (id, workspace_id, note_id, message_id, mentioned_user_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        randomId('mnt'),
        input.workspaceId,
        input.noteId,
        input.messageId,
        member.id,
        now,
      )
    } catch (error) {
      console.warn('note_mention_insert_failed', {
        workspaceId: input.workspaceId,
        noteId: input.noteId,
        name: error instanceof Error ? error.name : 'unknown',
      })
    }

    try {
      const content = noteMentionEmail({
        name: member.name,
        actorName: input.actorName,
        projectName: input.projectName,
        noteText,
        messageBody: input.body,
        appUrl,
      })
      await sendPlatformEmail(env, {
        to: member.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        template: 'note_mention',
        userId: member.id,
        workspaceId: input.workspaceId,
        idempotencyKey: `mention:${input.messageId}:${member.id}`,
      })
    } catch (error) {
      console.warn('note_mention_email_failed', {
        workspaceId: input.workspaceId,
        noteId: input.noteId,
        name: error instanceof Error ? error.name : 'unknown',
      })
    }
  }

  return { mentionedUserIds }
}
