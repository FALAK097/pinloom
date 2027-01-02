import { randomId } from './crypto.server'
import { dbRun } from './db.server'

/**
 * Best-effort, workspace-scoped product analytics. Never include client
 * personal data, note text, or tokens in event properties.
 */
export async function trackEvent(
  workspaceId: string | null | undefined,
  eventName: string,
  properties: Record<string, string | number | boolean | null> = {},
): Promise<void> {
  if (!workspaceId) return
  try {
    await dbRun(
      'INSERT INTO analytics_events (id, workspace_id, event_name, properties_json, created_at) VALUES (?, ?, ?, ?, ?)',
      randomId('evt'),
      workspaceId,
      eventName.slice(0, 80),
      JSON.stringify(properties).slice(0, 2000),
      Date.now(),
    )
  } catch {
    // Analytics must never block the product action.
  }
}
