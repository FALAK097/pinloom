import { randomId } from './crypto.server'
import { dbRun } from './db.server'

export type AuditActor = {
  id?: string | null
  name?: string | null
  email?: string | null
}

export type AuditEventInput = {
  workspaceId: string
  actor?: AuditActor | null
  action: string
  summary: string
  targetType?: string | null
  targetId?: string | null
  metadata?: Record<string, unknown>
  createdAt?: number
}

function trimTo(value: string | null | undefined, max: number): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null
  return trimmed.slice(0, max)
}

/**
 * Best-effort audit trail. Never let a logging failure block the mutation.
 */
export async function recordAuditEvent(input: AuditEventInput): Promise<void> {
  try {
    let metadataJson = '{}'
    if (input.metadata) {
      try {
        metadataJson = JSON.stringify(input.metadata).slice(0, 4000)
      } catch {
        metadataJson = '{}'
      }
    }
    await dbRun(
      `INSERT INTO audit_events
         (id, workspace_id, actor_user_id, actor_name, actor_email, action, target_type, target_id, summary, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomId('evt'),
      input.workspaceId,
      trimTo(input.actor?.id, 120),
      trimTo(input.actor?.name, 120),
      trimTo(input.actor?.email, 254),
      trimTo(input.action, 80) ?? 'event',
      trimTo(input.targetType, 40),
      trimTo(input.targetId, 120),
      trimTo(input.summary, 300) ?? 'Workspace activity',
      metadataJson,
      input.createdAt ?? Date.now(),
    )
  } catch (error) {
    console.warn('audit_event_failed', {
      action: input.action,
      message: error instanceof Error ? error.message : String(error),
    })
  }
}
