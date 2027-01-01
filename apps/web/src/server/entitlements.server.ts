import type { WorkspaceRow } from './db.server'
import { dbFirst } from './db.server'
import { env, isSelfHosted, type AppEnv } from './env.server'
import { HttpError } from './http.server'

export type PlanTier = 'NONE' | 'PRO' | 'ENTERPRISE'

export type Usage = {
  projects: number
  notesThisMonth: number
  integrations: number
}

export type Limits = {
  active: boolean
  projects: number | null
  notesPerMonth: number | null
  integrations: number | null
  composio: boolean
  mcp: boolean
  screenshots: boolean
  team: boolean
  badge: boolean
}

export const REFUND_POLICY_DAYS = 7
const DAY_MS = 86_400_000
const PAST_DUE_GRACE_MS = 7 * DAY_MS

export function normalizePlanTier(value: string | null | undefined): PlanTier {
  const upper = (value ?? '').toUpperCase()
  if (upper === 'ENTERPRISE') return 'ENTERPRISE'
  // STUDIO and AGENCY are legacy plan names from earlier paid tiers. Both now mean Pro.
  if (upper === 'PRO' || upper === 'STUDIO' || upper === 'AGENCY') return 'PRO'
  // Legacy FREE rows normalize to NONE on Pinloom Cloud (self-hosted unlocks PRO automatically).
  return 'NONE'
}

export type EntitlementWorkspace = Pick<
  WorkspaceRow,
  'plan' | 'subscription_status' | 'current_period_end' | 'cancel_at_period_end' | 'past_due_ends_at'
>

// Timestamps are epoch milliseconds everywhere.
export function effectivePlan(
  workspace: EntitlementWorkspace,
  now: number = Date.now(),
  api: Pick<AppEnv, 'SELF_HOSTED'> = env,
): PlanTier {
  if (isSelfHosted(api)) return 'PRO'

  const tier = normalizePlanTier(workspace.plan)
  if (tier === 'NONE') return 'NONE'

  const status = (workspace.subscription_status ?? '').toUpperCase()
  const periodEnd = typeof workspace.current_period_end === 'number' ? workspace.current_period_end : null

  if (tier === 'ENTERPRISE') {
    if (status === 'EXPIRED' || status === 'FAILED' || status === 'REFUNDED') return 'NONE'
    if (status === 'CANCELLED' && periodEnd !== null && periodEnd <= now) return 'NONE'
    if (periodEnd !== null && periodEnd <= now && status !== 'ACTIVE') return 'NONE'
    return 'ENTERPRISE'
  }

  if (status === 'LIFETIME') return 'PRO'

  if (status === 'ACTIVE' && periodEnd !== null && periodEnd > now) return 'PRO'

  if (status === 'PAST_DUE' || status === 'ON_HOLD') {
    const graceEnd = workspace.past_due_ends_at ?? (periodEnd !== null ? periodEnd + PAST_DUE_GRACE_MS : null)
    if (graceEnd !== null && graceEnd > now) return 'PRO'
  }

  if (status === 'CANCELLED' && Boolean(workspace.cancel_at_period_end) && periodEnd !== null && periodEnd > now) {
    return 'PRO'
  }

  return 'NONE'
}

export function isPlanActive(plan: PlanTier): boolean {
  return plan === 'PRO' || plan === 'ENTERPRISE'
}

export function limitsForPlan(plan: PlanTier): Limits {
  if (plan === 'PRO' || plan === 'ENTERPRISE') {
    return {
      active: true,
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
    active: false,
    projects: 0,
    notesPerMonth: 0,
    integrations: 0,
    composio: false,
    mcp: false,
    screenshots: false,
    team: false,
    badge: true,
  }
}

function startOfUtcMonth(now: number = Date.now()): number {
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

export const SUBSCRIPTION_REQUIRED_MESSAGE =
  'Activate Pinloom Pro ($19 one-time or $5/month, backed by a 7-day full refund policy) to unlock your workspace - or self-host for free under MIT.'

export function planLimit(message: string = SUBSCRIPTION_REQUIRED_MESSAGE, code = 'subscription_required'): HttpError {
  return new HttpError(402, code, message, { upgrade: true })
}
