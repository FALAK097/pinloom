import { z } from 'zod'

import { trackEvent } from './analytics.server'
import { recordAuditEvent } from './audit.server'
import { requireCookieSession, type SessionContext } from './auth.server'
import { dbFirst, dbRun } from './db.server'
import { SUBSCRIPTION_REQUIRED_MESSAGE, planLimit, resolveWorkspaceAccess } from './entitlements.server'
import { getAppUrl } from './env.server'
import { HttpError, isSameOrigin, jsonResponse, parseWith, readJson, toErrorResponse } from './http.server'
import { createProjectWithInitialLink, normalizeSiteUrl } from './app-api.server'

const ROLES = ['freelancer', 'studio', 'agency', 'developer', 'other'] as const
const FOCUSES = ['client_reviews', 'staging_qa', 'design_handoff', 'site_maintenance'] as const
const REFERRAL_SOURCES = [
  'google',
  'ai_assistant',
  'friend_colleague',
  'x_twitter',
  'linkedin',
  'newsletter_blog',
  'product_hunt',
  'other',
] as const
const PLAN_INTERVALS = ['lifetime', 'monthly'] as const
const STEPS = ['questions', 'workspace', 'agent', 'plan'] as const

type OnboardingStep = (typeof STEPS)[number] | 'done'

type OnboardingRow = {
  workspace_id: string
  user_id: string | null
  step: string | null
  role: string | null
  focus: string | null
  referral_source: string | null
  referral_detail: string | null
  first_site_url: string | null
  plan_interval: string | null
  team_size: string | null
  channels_json: string
  completed_at: number | null
  created_at: number
  updated_at: number
}

type OnboardingContext = {
  session: SessionContext
  now: number
}

async function withOnboarding(
  request: Request,
  handler: (ctx: OnboardingContext) => Promise<Response> | Response,
): Promise<Response> {
  try {
    if (
      request.method !== 'GET' &&
      request.method !== 'HEAD' &&
      !isSameOrigin(request, getAppUrl())
    ) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireCookieSession(request)
    return await handler({ session, now: Date.now() })
  } catch (error) {
    return toErrorResponse(error)
  }
}

function loadOnboarding(workspaceId: string): Promise<OnboardingRow | null> {
  return dbFirst<OnboardingRow>('SELECT * FROM workspace_onboarding WHERE workspace_id = ?', workspaceId)
}

function resolvedStep(row: OnboardingRow | null): OnboardingStep {
  if (!row) return 'questions'
  const step = (row.step ?? '').trim().toLowerCase()
  if (step === 'workspace' || step === 'agent' || step === 'plan' || step === 'done') return step
  // Legacy rows (and completed workspaces from the old flow) never replay the
  // questions wizard: completed_at lands them on the plan/paywall step.
  if (row.completed_at) return 'plan'
  return 'questions'
}

function serializeOnboarding(row: OnboardingRow | null) {
  return {
    step: resolvedStep(row),
    role: row?.role ?? null,
    focus: row?.focus ?? null,
    referralSource: row?.referral_source ?? null,
    referralDetail: row?.referral_detail ?? null,
    firstSiteUrl: row?.first_site_url ?? null,
    planInterval: row?.plan_interval ?? null,
    completedAt: row?.completed_at ?? null,
  }
}

function clearableEnum<const T extends readonly [string, ...string[]]>(values: T) {
  return z.union([z.enum(values), z.literal(''), z.null()]).optional()
}

function normalizeNullable<T>(value: T | '' | null | undefined): T | null | undefined {
  if (value === undefined) return undefined
  if (value === null || value === '') return null
  return value
}

function actorOf(session: SessionContext) {
  return { id: session.user.id, name: session.user.name, email: session.user.email }
}

async function upsertOnboarding(input: {
  workspaceId: string
  userId: string
  step: string
  role: string | null
  focus: string | null
  referralSource: string | null
  referralDetail: string | null
  firstSiteUrl: string | null
  planInterval: string | null
  completedAt: number | null
  existingCreatedAt: number | null
  now: number
}): Promise<void> {
  await dbRun(
    `INSERT INTO workspace_onboarding
       (workspace_id, user_id, step, role, focus, referral_source, referral_detail, first_site_url, plan_interval, completed_at, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(workspace_id) DO UPDATE SET
       user_id = excluded.user_id,
       step = excluded.step,
       role = excluded.role,
       focus = excluded.focus,
       referral_source = excluded.referral_source,
       referral_detail = excluded.referral_detail,
       first_site_url = excluded.first_site_url,
       plan_interval = excluded.plan_interval,
       completed_at = excluded.completed_at,
       updated_at = excluded.updated_at`,
    input.workspaceId,
    input.userId,
    input.step,
    input.role,
    input.focus,
    input.referralSource,
    input.referralDetail,
    input.firstSiteUrl,
    input.planInterval,
    input.completedAt,
    input.existingCreatedAt ?? input.now,
    input.now,
  )
}

async function hasAgentKey(workspaceId: string): Promise<boolean> {
  const row = await dbFirst<{ count: number }>(
    'SELECT COUNT(*) AS count FROM api_tokens WHERE workspace_id = ?',
    workspaceId,
  ).catch(() => null)
  return Number(row?.count ?? 0) > 0
}

export async function getOnboarding(request: Request): Promise<Response> {
  return withOnboarding(request, async ({ session, now }) => {
    const row = await loadOnboarding(session.workspace.id)
    return jsonResponse({
      onboarding: serializeOnboarding(row),
      workspaceName: session.workspace.name,
      access: resolveWorkspaceAccess(session.workspace, now),
      hasAgentKey: await hasAgentKey(session.workspace.id),
    })
  })
}

const optionalText = (max: number) =>
  z
    .union([z.string().trim().max(max), z.null()])
    .optional()

const patchOnboardingSchema = z.strictObject({
  step: z.enum(STEPS).optional(),
  role: clearableEnum(ROLES),
  focus: clearableEnum(FOCUSES),
  referralSource: clearableEnum(REFERRAL_SOURCES),
  referralDetail: optionalText(500),
  workspaceName: z
    .string()
    .trim()
    .min(2, 'Use at least 2 characters for the workspace name.')
    .max(80, 'Workspace name must be 80 characters or fewer.')
    .optional(),
  firstSiteUrl: optionalText(500),
  planInterval: clearableEnum(PLAN_INTERVALS),
  // Legacy clients sent `completed`; accepted for compatibility but it only
  // advances to the locked plan step and never grants product access.
  completed: z.boolean().optional(),
})

export async function saveOnboarding(request: Request): Promise<Response> {
  return withOnboarding(request, async ({ session, now }) => {
    const body = parseWith(patchOnboardingSchema, await readJson(request, 16 * 1024))
    const existing = await loadOnboarding(session.workspace.id)

    const role =
      body.role === undefined ? (existing?.role ?? null) : (normalizeNullable(body.role) ?? null)
    const focus =
      body.focus === undefined ? (existing?.focus ?? null) : (normalizeNullable(body.focus) ?? null)
    const referralSource =
      body.referralSource === undefined
        ? (existing?.referral_source ?? null)
        : (normalizeNullable(body.referralSource) ?? null)
    const referralDetail =
      body.referralDetail === undefined
        ? (existing?.referral_detail ?? null)
        : (normalizeNullable(body.referralDetail) ?? null)
    const planInterval =
      body.planInterval === undefined
        ? (existing?.plan_interval ?? null)
        : (normalizeNullable(body.planInterval) ?? null)

    let firstSiteUrl = existing?.first_site_url ?? null
    if (body.firstSiteUrl !== undefined) {
      const raw = normalizeNullable(body.firstSiteUrl) ?? null
      if (raw === null) {
        firstSiteUrl = null
      } else {
        if (raw.length > 500) {
          throw new HttpError(400, 'invalid_request', 'firstSiteUrl must be 500 characters or fewer.')
        }
        const normalized = normalizeSiteUrl(raw)
        if (!normalized || normalized.length > 500) {
          throw new HttpError(400, 'invalid_request', 'firstSiteUrl must be a valid http(s) URL.')
        }
        firstSiteUrl = normalized
      }
    }

    const workspaceRole = (session.role || 'MEMBER').toUpperCase()
    const canRenameWorkspace = workspaceRole === 'OWNER' || workspaceRole === 'ADMIN'
    let workspaceName = session.workspace.name
    let workspaceRenamed = false
    if (body.workspaceName !== undefined && body.workspaceName !== session.workspace.name) {
      if (!canRenameWorkspace) {
        throw new HttpError(403, 'forbidden', 'Only workspace owners and admins can rename the workspace.')
      }
      workspaceName = body.workspaceName
      workspaceRenamed = true
      await dbRun('UPDATE workspaces SET name = ? WHERE id = ?', workspaceName, session.workspace.id)
    }

    const requestedStep = body.step
    let nextStep: OnboardingStep = resolvedStep(existing)
    if (requestedStep) {
      nextStep = requestedStep
    } else if (body.completed === true && nextStep !== 'done') {
      nextStep = 'plan'
    }

    // Reaching the plan step marks setup finished so the workspace lands on the
    // locked paywall, but onboarding itself never grants entitlement.
    const completedAt = existing?.completed_at ?? (nextStep === 'plan' ? now : null)

    await upsertOnboarding({
      workspaceId: session.workspace.id,
      userId: session.user.id,
      step: nextStep,
      role,
      focus,
      referralSource,
      referralDetail,
      firstSiteUrl,
      planInterval,
      completedAt,
      existingCreatedAt: existing?.created_at ?? null,
      now,
    })

    if (nextStep === 'plan' && !existing?.completed_at) {
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: actorOf(session),
        action: 'onboarding.completed',
        targetType: 'workspace',
        targetId: session.workspace.id,
        summary: 'Finished onboarding setup and reached plan selection',
        metadata: {
          step: nextStep,
          role,
          focus,
          referralSource,
          referralDetail,
          firstSiteUrl,
          planInterval,
          workspaceName,
        },
        createdAt: now,
      })
    }
    if (workspaceRenamed) {
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: actorOf(session),
        action: 'workspace.updated',
        targetType: 'workspace',
        targetId: session.workspace.id,
        summary: `Renamed workspace from ${session.workspace.name} to ${workspaceName}`,
        metadata: { previousName: session.workspace.name, name: workspaceName },
        createdAt: now,
      })
    }

    const saved = await loadOnboarding(session.workspace.id)
    return jsonResponse({
      onboarding: serializeOnboarding(saved),
      workspaceName,
      access: resolveWorkspaceAccess(session.workspace, now),
      hasAgentKey: await hasAgentKey(session.workspace.id),
    })
  })
}

export async function completeOnboarding(request: Request): Promise<Response> {
  return withOnboarding(request, async ({ session, now }) => {
    const access = resolveWorkspaceAccess(session.workspace, now)
    if (!access.active) {
      throw planLimit(SUBSCRIPTION_REQUIRED_MESSAGE)
    }

    const existing = await loadOnboarding(session.workspace.id)
    const completedAt = existing?.completed_at ?? now

    await upsertOnboarding({
      workspaceId: session.workspace.id,
      userId: session.user.id,
      step: 'done',
      role: existing?.role ?? null,
      focus: existing?.focus ?? null,
      referralSource: existing?.referral_source ?? null,
      referralDetail: existing?.referral_detail ?? null,
      firstSiteUrl: existing?.first_site_url ?? null,
      planInterval: existing?.plan_interval ?? null,
      completedAt,
      existingCreatedAt: existing?.created_at ?? null,
      now,
    })

    if (resolvedStep(existing) !== 'done') {
      await recordAuditEvent({
        workspaceId: session.workspace.id,
        actor: actorOf(session),
        action: 'onboarding.setup_completed',
        targetType: 'workspace',
        targetId: session.workspace.id,
        summary: 'Completed onboarding and unlocked workspace access',
        createdAt: now,
      })
      void trackEvent(session.workspace.id, 'onboarding.completed', {
        plan: access.state,
      })
    }

    let projectId: string | null = null
    const existingProject = await dbFirst<{ id: string }>(
      `SELECT id FROM projects
       WHERE workspace_id = ? AND archived_at IS NULL AND is_sample = 0
       ORDER BY created_at ASC
       LIMIT 1`,
      session.workspace.id,
    )
    if (existingProject) {
      projectId = existingProject.id
    } else if (existing?.first_site_url) {
      const siteUrl = normalizeSiteUrl(existing.first_site_url)
      if (siteUrl) {
        const fallbackName = (() => {
          try {
            return new URL(siteUrl).hostname.slice(0, 80)
          } catch {
            return 'First project'
          }
        })()
        const projectName = (session.workspace.name.trim() || fallbackName).slice(0, 80)
        try {
          const created = await createProjectWithInitialLink({
            workspaceId: session.workspace.id,
            name: projectName,
            siteUrl,
            now,
          })
          projectId = created.projectId
          await recordAuditEvent({
            workspaceId: session.workspace.id,
            actor: actorOf(session),
            action: 'project.created',
            targetType: 'project',
            targetId: created.projectId,
            summary: `Created project ${projectName}`,
            metadata: { siteUrl: created.siteUrl, onboarding: true },
            createdAt: now,
          })
        } catch (error) {
          console.warn('onboarding_first_project_failed', {
            workspaceId: session.workspace.id,
            name: error instanceof Error ? error.name : 'unknown',
          })
          // A concurrent completion request may have created the project already.
          const raced = await dbFirst<{ id: string }>(
            `SELECT id FROM projects
             WHERE workspace_id = ? AND archived_at IS NULL AND is_sample = 0
             ORDER BY created_at ASC
             LIMIT 1`,
            session.workspace.id,
          )
          projectId = raced?.id ?? null
        }
      } else {
        console.warn('onboarding_first_site_url_invalid', { workspaceId: session.workspace.id })
      }
    }

    const saved = await loadOnboarding(session.workspace.id)
    return jsonResponse({
      ok: true,
      projectId,
      onboarding: serializeOnboarding(saved),
      workspaceName: session.workspace.name,
    })
  })
}
