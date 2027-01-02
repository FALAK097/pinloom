import type { WorkspaceRow } from './db.server'
import { noteDueReminderEmail, studioDigestEmail } from './email-templates.server'
import { sendPlatformEmail, unsubscribeUrlFor } from './email.server'
import { effectivePlan, isPlanActive } from './entitlements.server'
import { getAppUrl, type AppEnv } from './env.server'

const DAY_MS = 24 * 60 * 60 * 1000
const MAX_DUE_NOTES_PER_RUN = 100
const MAX_DIGEST_WORKSPACES_PER_RUN = 50
const OWNER_ADMIN_RECIPIENTS_SQL = `SELECT u.id, u.email, u.name
  FROM workspace_members m
  JOIN users u ON u.id = m.user_id
  WHERE m.workspace_id = ?
    AND UPPER(m.role) IN ('OWNER', 'ADMIN')
  ORDER BY CASE UPPER(m.role) WHEN 'OWNER' THEN 0 ELSE 1 END, m.created_at ASC
  LIMIT 10`

type DbParam = string | number | null

async function apiAll<T>(api: AppEnv, sql: string, ...params: DbParam[]): Promise<T[]> {
  const result = await api.DB.prepare(sql).bind(...params).all<T>()
  return result.results ?? []
}

async function apiFirst<T>(api: AppEnv, sql: string, ...params: DbParam[]): Promise<T | null> {
  const row = await api.DB.prepare(sql).bind(...params).first<T>()
  return row ?? null
}

async function apiRun(api: AppEnv, sql: string, ...params: DbParam[]): Promise<void> {
  await api.DB.prepare(sql).bind(...params).run()
}

type RecipientRow = {
  id: string
  email: string
  name: string | null
}

type DueNoteRow = {
  id: string
  ordinal: number
  text: string
  due_at: number
  project_id: string
  project_name: string
  workspace_id: string
}

type DigestProjectRow = {
  id: string
  name: string
  open_notes: number
  total_notes: number
  pending_verification: number
  still_broken: number
}

export async function processDueReminders(
  api: AppEnv,
  now: number = Date.now(),
): Promise<{ sent: number; skipped: number }> {
  const summary = { sent: 0, skipped: 0 }

  let dueNotes: DueNoteRow[] = []
  try {
    dueNotes = await apiAll<DueNoteRow>(
      api,
      `SELECT n.id, n.ordinal, n.text, n.due_at,
              n.project_id, p.name AS project_name, p.workspace_id
       FROM notes n
       JOIN projects p ON p.id = n.project_id
       JOIN workspaces w ON w.id = p.workspace_id
       WHERE n.status = 'OPEN'
         AND n.due_at IS NOT NULL
         AND n.due_at <= ?
         AND (n.due_reminded_at IS NULL OR n.due_reminded_at < n.due_at)
       ORDER BY n.due_at ASC
       LIMIT ?`,
      now,
      MAX_DUE_NOTES_PER_RUN,
    )
  } catch (error) {
    console.warn('due_reminders_query_failed', {
      name: error instanceof Error ? error.name : 'unknown',
    })
    return summary
  }

  const appUrl = getAppUrl(api)

  for (const note of dueNotes) {
    try {
      const workspace = await apiFirst<WorkspaceRow>(
        api,
        'SELECT * FROM workspaces WHERE id = ? LIMIT 1',
        note.workspace_id,
      )
      if (!workspace) {
        summary.skipped += 1
        continue
      }

      const plan = effectivePlan(workspace, now, api)
      if (!isPlanActive(plan)) {
        summary.skipped += 1
        try {
          await apiRun(api, 'UPDATE notes SET due_reminded_at = ? WHERE id = ?', now, note.id)
        } catch (error) {
          console.warn('due_reminder_mark_failed', {
            noteId: note.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
        continue
      }

      const recipients = await apiAll<RecipientRow>(api, OWNER_ADMIN_RECIPIENTS_SQL, note.workspace_id)
      if (recipients.length === 0) {
        summary.skipped += 1
        try {
          await apiRun(api, 'UPDATE notes SET due_reminded_at = ? WHERE id = ?', now, note.id)
        } catch (error) {
          console.warn('due_reminder_mark_failed', {
            noteId: note.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
        continue
      }

      for (const recipient of recipients) {
        try {
          const content = noteDueReminderEmail({
            name: recipient.name,
            projectName: note.project_name,
            noteOrdinal: Number(note.ordinal),
            noteText: note.text,
            dueAt: Number(note.due_at),
            appUrl,
            projectId: note.project_id,
          })
          const result = await sendPlatformEmail(api, {
            to: recipient.email,
            subject: content.subject,
            html: content.html,
            text: content.text,
            template: 'note_due_reminder',
            userId: recipient.id,
            workspaceId: note.workspace_id,
            idempotencyKey: `due:${note.id}:${note.due_at}:${recipient.email.toLowerCase()}`,
          })
          if (result.skipped) summary.skipped += 1
          else if (result.ok) summary.sent += 1
        } catch (error) {
          console.warn('due_reminder_send_failed', {
            noteId: note.id,
            workspaceId: note.workspace_id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
      }

      try {
        await apiRun(api, 'UPDATE notes SET due_reminded_at = ? WHERE id = ?', now, note.id)
      } catch (error) {
        console.warn('due_reminder_mark_failed', {
          noteId: note.id,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
    } catch (error) {
      console.warn('due_reminder_failed', {
        noteId: note.id,
        workspaceId: note.workspace_id,
        name: error instanceof Error ? error.name : 'unknown',
      })
    }
  }

  return summary
}

export async function processStudioDigests(
  api: AppEnv,
  now: number = Date.now(),
): Promise<{ sent: number; skipped: number }> {
  const summary = { sent: 0, skipped: 0 }

  let workspaces: WorkspaceRow[] = []
  try {
    workspaces = await apiAll<WorkspaceRow>(
      api,
      `SELECT * FROM workspaces
       WHERE last_digest_at IS NULL OR last_digest_at <= ?
       ORDER BY created_at ASC
       LIMIT ?`,
      now - DAY_MS,
      MAX_DIGEST_WORKSPACES_PER_RUN,
    )
  } catch (error) {
    console.warn('studio_digest_query_failed', {
      name: error instanceof Error ? error.name : 'unknown',
    })
    return summary
  }

  const appUrl = getAppUrl(api)
  const dayKey = new Date(now).toISOString().slice(0, 10)

  for (const workspace of workspaces) {
    try {
      const plan = effectivePlan(workspace, now, api)
      if (!isPlanActive(plan)) {
        summary.skipped += 1
        try {
          await apiRun(api, 'UPDATE workspaces SET last_digest_at = ? WHERE id = ?', now, workspace.id)
        } catch (error) {
          console.warn('studio_digest_mark_failed', {
            workspaceId: workspace.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
        continue
      }

      const projectRows = await apiAll<DigestProjectRow>(
        api,
        `SELECT p.id, p.name,
           (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.status = 'OPEN') AS open_notes,
           (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id) AS total_notes,
           (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.status = 'RESOLVED' AND (n.client_verification IS NULL OR n.client_verification = '')) AS pending_verification,
           (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.client_verification = 'still_broken') AS still_broken
         FROM projects p
         WHERE p.workspace_id = ? AND p.archived_at IS NULL
         ORDER BY p.created_at ASC`,
        workspace.id,
      )

      const projects = projectRows.map((row) => ({
        name: row.name,
        openNotes: Number(row.open_notes ?? 0),
        totalNotes: Number(row.total_notes ?? 0),
        pendingVerification: Number(row.pending_verification ?? 0),
        stillBroken: Number(row.still_broken ?? 0),
      }))
      const totalOpen = projects.reduce((sum, project) => sum + project.openNotes, 0)
      const totalWaiting = projects.reduce((sum, project) => sum + (project.pendingVerification ?? 0), 0)

      if (totalOpen === 0) {
        summary.skipped += 1
        try {
          await apiRun(api, 'UPDATE workspaces SET last_digest_at = ? WHERE id = ?', now, workspace.id)
        } catch (error) {
          console.warn('studio_digest_mark_failed', {
            workspaceId: workspace.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
        continue
      }

      const recipients = await apiAll<RecipientRow>(api, OWNER_ADMIN_RECIPIENTS_SQL, workspace.id)
      if (recipients.length === 0) {
        summary.skipped += 1
        try {
          await apiRun(api, 'UPDATE workspaces SET last_digest_at = ? WHERE id = ?', now, workspace.id)
        } catch (error) {
          console.warn('studio_digest_mark_failed', {
            workspaceId: workspace.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
        continue
      }

      for (const recipient of recipients) {
        try {
          const unsubscribeUrl = await unsubscribeUrlFor(recipient.id, recipient.email, api).catch(() => null)
          const content = studioDigestEmail({
            name: recipient.name,
            workspaceName: workspace.name,
            appUrl,
            projects,
            totalOpen,
            totalWaiting,
            unsubscribeUrl,
          })
          const result = await sendPlatformEmail(api, {
            to: recipient.email,
            subject: content.subject,
            html: content.html,
            text: content.text,
            template: 'studio_digest',
            userId: recipient.id,
            workspaceId: workspace.id,
            idempotencyKey: `digest:${workspace.id}:${dayKey}:${recipient.email.toLowerCase()}`,
          })
          if (result.skipped) summary.skipped += 1
          else if (result.ok) summary.sent += 1
        } catch (error) {
          console.warn('studio_digest_send_failed', {
            workspaceId: workspace.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
        }
      }

      try {
        await apiRun(api, 'UPDATE workspaces SET last_digest_at = ? WHERE id = ?', now, workspace.id)
      } catch (error) {
        console.warn('studio_digest_mark_failed', {
          workspaceId: workspace.id,
          name: error instanceof Error ? error.name : 'unknown',
        })
      }
    } catch (error) {
      console.warn('studio_digest_failed', {
        workspaceId: workspace.id,
        name: error instanceof Error ? error.name : 'unknown',
      })
    }
  }

  return summary
}
