import type { WorkspaceRow } from './db.server'
import { dbFirst } from './db.server'
import { HttpError } from './http.server'

export type PlanTier = 'FREE' | 'PRO'

export type Usage = {
  projects: number
  notesThisMonth: number
  integrations: number
}

export type Limits = {
  projects: number | null
  notesPerMonth: number | null
  integrations: number | null
  composio: boolean
  mcp: boolean
  screenshots: boolean
  team: boolean
  badge: boolean
}

export const FREE_NOTES_PER_MONTH = 20
const DAY_MS = 86_400_000
const PAST_DUE_GRACE_MS = 7 * DAY_MS

export function normalizePlanTier(value: string | null | undefined): PlanTier {
  const upper = (value ?? '').toUpperCase()
  // STUDIO and AGENCY are legacy plan names from earlier paid tiers. Both now mean Pro.
  return upper === 'PRO' || upper === 'STUDIO' || upper === 'AGENCY' ? 'PRO' : 'FREE'
}

export type EntitlementWorkspace = Pick<
  WorkspaceRow,
  'plan' | 'subscription_status' | 'current_period_end' | 'cancel_at_period_end' | 'past_due_ends_at'
>

// Timestamps are epoch milliseconds everywhere.
export function effectivePlan(workspace: EntitlementWorkspace, now: number = Date.now()): PlanTier {
  const tier = normalizePlanTier(workspace.plan)
  if (tier === 'FREE') return 'FREE'
  const status = (workspace.subscription_status ?? '').toUpperCase()
  const periodEnd = typeof workspace.current_period_end === 'number' ? workspace.current_period_end : null

  if (status === 'ACTIVE' && periodEnd !== null && periodEnd > now) return tier

  if (status === 'PAST_DUE' || status === 'ON_HOLD') {
    const graceEnd = workspace.past_due_ends_at ?? (periodEnd !== null ? periodEnd + PAST_DUE_GRACE_MS : null)
    if (graceEnd !== null && graceEnd > now) return tier
  }

  if (status === 'CANCELLED' && Boolean(workspace.cancel_at_period_end) && periodEnd !== null && periodEnd > now) {
    return tier
  }

  return 'FREE'
}

export function limitsForPlan(plan: PlanTier): Limits {
  if (plan === 'PRO') {
    return {
      projects: null,
      notesPerMonth: null,
      integrations: null,
      composio: true,
      mcp: true,
      screenshots: true,
      team: true,
      badge: false,
    }
  }
  return {
    projects: 1,
    notesPerMonth: FREE_NOTES_PER_MONTH,
    integrations: 1,
    composio: false,
    mcp: false,
    screenshots: false,
    team: false,
    badge: true,
  }
}

export function startOfUtcMonth(now: number = Date.now()): number {
  const date = new Date(now)
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)
}

export async function getUsage(workspaceId: string, now: number = Date.now()): Promise<Usage> {
  const row = await dbFirst<{ projects: number; notes_this_month: number; integrations: number }>(
    `SELECT
       (SELECT COUNT(*) FROM projects WHERE workspace_id = ? AND archived_at IS NULL) AS projects,
       (SELECT COUNT(*) FROM notes n JOIN projects p ON p.id = n.project_id WHERE p.workspace_id = ? AND n.created_at >= ?) AS notes_this_month,
       (SELECT COUNT(*) FROM integrations WHERE workspace_id = ? AND enabled = 1) AS integrations`,
    workspaceId,
    workspaceId,
    startOfUtcMonth(now),
    workspaceId,
  )
  return {
    projects: Number(row?.projects ?? 0),
    notesThisMonth: Number(row?.notes_this_month ?? 0),
    integrations: Number(row?.integrations ?? 0),
  }
}

export function planLimit(message: string): HttpError {
  return new HttpError(402, 'plan_limit', message, { upgrade: true })
}
