import { waitUntil } from 'cloudflare:workers'
import { z } from 'zod'

import { hasBearerAuth } from './agent-auth.server'
import { trackEvent } from './analytics.server'
import { recordAuditEvent } from './audit.server'
import { EMAIL_RE, requireSession, type SessionUser } from './auth.server'
import { loadLatestSignoff, loadVerificationSummary, serializeSignoff } from './client-loop.server'
import { notifyInternalMentions } from './mentions.server'
import { exportWorkspaceData, importNotesForProject } from './migration.server'
import {
  buildReceiptMarkdown,
  getReceiptWithSnapshot,
  listRoundSnapshots,
} from './rounds.server'
import { validateWebhookTargetUrl } from './webhooks.server'
import { hashPassword, randomId, randomPublicKey, randomToken } from './crypto.server'
import {
  dbAll,
  dbFirst,
  dbRun,
  parseJson,
  type DbValue,
  type IntegrationRow,
  type NoteMessageRow,
  type NoteRow,
  type ProjectRow,
  type ReviewLinkRow,
  type WorkspaceRow,
} from './db.server'
import { sendTestIntegration } from './deliveries.server'
import {
  SUBSCRIPTION_REQUIRED_MESSAGE,
  effectivePlan,
  getUsage,
  isPlanActive,
  limitsForPlan,
  planLimit,
  type Limits,
  type PlanTier,
} from './entitlements.server'
import { env, getAppUrl } from './env.server'
import {
  HttpError,
  createRateLimiter,
  isSameOrigin,
  jsonResponse,
  parseWith,
  readJson,
  toErrorResponse,
} from './http.server'
import {
  buildInstallCheckResult,
  isIpLiteralHost,
  isPublicCheckUrl,
  isPublicDnsAddress,
  type InstallCheckResult,
} from './install-check'
import { invalidateReviewCacheByToken, invalidateReviewCacheForProject } from './review-cache.server'

const DAY_MS = 86_400_000
const COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/
const INTEGRATION_KINDS = ['email', 'slack', 'google_chat', 'webhook'] as const
type IntegrationKind = (typeof INTEGRATION_KINDS)[number]

type AppContext = {
  request: Request
  user: SessionUser
  workspace: WorkspaceRow
  plan: PlanTier
  limits: Limits
  now: number
}

async function withApp(request: Request, handler: (ctx: AppContext) => Promise<Response> | Response): Promise<Response> {
  try {
    if (
      request.method !== 'GET' &&
      request.method !== 'HEAD' &&
      !hasBearerAuth(request) &&
      !isSameOrigin(request, getAppUrl())
    ) {
      throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
    }
    const session = await requireSession(request)
    const now = Date.now()
    const plan = effectivePlan(session.workspace, now)
    if (!isPlanActive(plan)) {
      throw planLimit(SUBSCRIPTION_REQUIRED_MESSAGE)
    }
    return await handler({
      request,
      user: session.user,
      workspace: session.workspace,
      plan,
      limits: limitsForPlan(plan),
      now,
    })
  } catch (error) {
    return toErrorResponse(error)
  }
}

function requestOrigin(request: Request): string {
  try {
    return new URL(request.url).origin
  } catch {
    return getAppUrl()
  }
}

function parseHttpUrl(value: string): URL | null {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname) return null
    return url
  } catch {
    return null
  }
}

export function normalizeSiteUrl(raw: string): string | null {
  let value = raw.trim()
  if (!value || value.length > 500) return null
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`
  const url = parseHttpUrl(value)
  if (!url) return null
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  if (!isLocal && !url.hostname.includes('.')) return null
  const path = url.pathname === '/' ? '' : url.pathname.replace(/\/+$/, '')
  return `${url.origin}${path}${url.search}`
}

function normalizeOrigin(raw: string): string | null {
  let value = raw.trim()
  if (!value || value.length > 300) return null
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`
  const url = parseHttpUrl(value)
  if (!url) return null
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
  if (!isLocal && !url.hostname.includes('.')) return null
  return url.origin
}

function normalizeColor(raw: string | null): string | null {
  if (raw === null) return null
  const value = raw.trim()
  if (!value) return null
  if (!COLOR_RE.test(value)) return null
  return value
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

type ProjectWithCountsRow = ProjectRow & {
  open_notes: number
  total_notes: number
  review_links_count: number
  verified_fixed: number
  still_broken: number
  pending_verification: number
}

const PROJECT_SUMMARY_SELECT = `SELECT p.*,
    (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.status = 'OPEN') AS open_notes,
    (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id) AS total_notes,
    (SELECT COUNT(*) FROM review_links rl WHERE rl.project_id = p.id) AS review_links_count,
    (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.client_verification = 'fixed') AS verified_fixed,
    (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.client_verification = 'still_broken') AS still_broken,
    (SELECT COUNT(*) FROM notes n WHERE n.project_id = p.id AND n.status = 'RESOLVED' AND (n.client_verification IS NULL OR n.client_verification = '')) AS pending_verification
  FROM projects p`

function toProjectSummary(row: ProjectWithCountsRow) {
  return {
    id: row.id,
    name: row.name,
    siteUrl: row.site_url,
    publicKey: row.public_key,
    badgeVisible: Boolean(row.badge_visible),
    brandColor: row.brand_color ?? null,
    isSample: Boolean(row.is_sample),
    createdAt: row.created_at,
    openNotes: Number(row.open_notes ?? 0),
    totalNotes: Number(row.total_notes ?? 0),
    reviewLinksCount: Number(row.review_links_count ?? 0),
    verifiedFixed: Number(row.verified_fixed ?? 0),
    stillBroken: Number(row.still_broken ?? 0),
    pendingVerification: Number(row.pending_verification ?? 0),
  }
}

async function loadProjectSummary(projectId: string, workspaceId: string): Promise<ProjectWithCountsRow | null> {
  return dbFirst<ProjectWithCountsRow>(
    `${PROJECT_SUMMARY_SELECT} WHERE p.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL`,
    projectId,
    workspaceId,
  )
}

const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required.').max(80, 'Project name must be 80 characters or fewer.'),
  siteUrl: z.string().trim().min(1, 'Site URL is required.').max(500, 'Site URL is too long.'),
})

/**
 * Creates a real project plus its initial "Round 1" review link atomically.
 * Shared by the app API and post-payment onboarding completion.
 */
export async function createProjectWithInitialLink(input: {
  workspaceId: string
  name: string
  siteUrl: string
  now: number
}): Promise<{ projectId: string; linkId: string; siteUrl: string }> {
  const siteUrl = normalizeSiteUrl(input.siteUrl)
  if (!siteUrl) throw new HttpError(400, 'invalid_request', 'siteUrl must be a valid http(s) URL.')
  const siteOrigin = new URL(siteUrl).origin
  const projectId = randomId('prj')
  const linkId = randomId('rl')
  const linkToken = randomToken(24)
  let publicKey = randomPublicKey()
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await env.DB.batch([
        env.DB.prepare(
          `INSERT INTO projects (id, workspace_id, name, site_url, allowed_origins, public_key, badge_visible, brand_color, created_at, archived_at)
           VALUES (?, ?, ?, ?, ?, ?, 1, NULL, ?, NULL)`,
        ).bind(
          projectId,
          input.workspaceId,
          input.name,
          siteUrl,
          JSON.stringify([siteOrigin]),
          publicKey,
          input.now,
        ),
        env.DB.prepare(
          `INSERT INTO review_links (id, project_id, token, label, client_name, target_url, expires_at, revoked_at, created_at)
           VALUES (?, ?, ?, 'Round 1', NULL, NULL, NULL, NULL, ?)`,
        ).bind(linkId, projectId, linkToken, input.now),
      ])
      break
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      if (/public_key/i.test(message) && attempt < 2) {
        publicKey = randomPublicKey()
        continue
      }
      throw error
    }
  }
  return { projectId, linkId, siteUrl }
}

export async function listProjects(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    const rows = await dbAll<ProjectWithCountsRow>(
      `${PROJECT_SUMMARY_SELECT} WHERE p.workspace_id = ? AND p.archived_at IS NULL ORDER BY p.created_at DESC`,
      workspace.id,
    )
    return jsonResponse({ projects: rows.map(toProjectSummary) })
  })
}

export async function createProject(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace, user, limits, now }) => {
    const body = parseWith(createProjectSchema, await readJson(request, 16 * 1024))
    const siteUrl = normalizeSiteUrl(body.siteUrl)
    if (!siteUrl) throw new HttpError(400, 'invalid_request', 'siteUrl must be a valid http(s) URL.')

    const usage = await getUsage(workspace.id, now)
    if (limits.projects !== null && usage.projects >= limits.projects) {
      throw planLimit(`Your plan includes ${limits.projects} active projects.`)
    }

    const { projectId, linkId } = await createProjectWithInitialLink({
      workspaceId: workspace.id,
      name: body.name,
      siteUrl,
      now,
    })

    const row = await loadProjectSummary(projectId, workspace.id)
    if (!row) throw new Error('Project was not created.')
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'project.created',
      targetType: 'project',
      targetId: projectId,
      summary: `Created project ${row.name}`,
      metadata: { siteUrl },
      createdAt: now,
    })
    const link = await loadReviewLink(linkId)
    void trackEvent(workspace.id, 'project.created', {})
    return jsonResponse(
      { project: toProjectSummary(row), reviewLink: link ? toReviewLink(link, requestOrigin(request)) : null },
      201,
    )
  })
}

async function sampleProjectPayload(projectId: string, workspaceId: string, origin: string, status = 200): Promise<Response> {
  const row = await dbFirst<ProjectWithCountsRow>(
    `${PROJECT_SUMMARY_SELECT} WHERE p.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL`,
    projectId,
    workspaceId,
  )
  if (!row) throw new Error('Sample project was not created.')
  const linkRows = await dbAll<ReviewLinkWithCountsRow>(
    `SELECT rl.*,
       (SELECT COUNT(*) FROM notes n WHERE n.review_link_id = rl.id AND n.status = 'OPEN') AS open_notes,
       (SELECT COUNT(*) FROM notes n WHERE n.review_link_id = rl.id) AS total_notes
     FROM review_links rl
     WHERE rl.project_id = ?
     ORDER BY rl.created_at DESC`,
    projectId,
  )
  return jsonResponse(
    { project: toProjectSummary(row), reviewLinks: linkRows.map((link) => toReviewLink(link, origin)) },
    status,
  )
}

/**
 * Idempotently creates the claimable sample project ("Marlow & Moss") with two
 * seeded client notes and a working review link in a single D1 batch.
 * Available on active paid/self-hosted workspaces only.
 */
export async function createSampleProject(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const origin = requestOrigin(request)
    const existing = await dbFirst<{ id: string }>(
      'SELECT id FROM projects WHERE workspace_id = ? AND archived_at IS NULL AND is_sample = 1 ORDER BY created_at ASC LIMIT 1',
      workspace.id,
    )
    if (existing) return sampleProjectPayload(existing.id, workspace.id, origin, 200)

    const projectId = randomId('prj')
    const linkId = randomId('rl')
    const roundId = randomId('rnd')
    const publicKey = randomPublicKey()
    const token = randomToken(24)
    const siteUrl = `${origin}/demo-site.html`
    const seededNotes = [
      {
        ordinal: 1,
        type: 'change',
        text: 'Could the headline lead with residential work? It is the clearest thing you do.',
        selector: 'h1',
        selectorQuality: 'semantic',
        targetText: 'Gardens that feel like somewhere.',
        targetHtml: '<h1>Gardens that feel like <em>somewhere.</em></h1>',
        createdAt: now - 2 * 3_600_000,
      },
      {
        ordinal: 2,
        type: 'copy',
        text: 'The intro line could name Alibaug and Bandra here - that is what clients always ask about.',
        selector: 'p.m-lede',
        selectorQuality: 'semantic',
        targetText:
          'Thoughtful landscapes for city homes and weekend places. We design, plant, and tend the whole thing, from the first sketch to the tenth monsoon.',
        targetHtml: '<p class="m-lede">Thoughtful landscapes for city homes and weekend places.</p>',
        createdAt: now - 90 * 60_000,
      },
    ] as const

    const statements = [
      env.DB.prepare(
        `INSERT INTO projects (id, workspace_id, name, site_url, allowed_origins, public_key, badge_visible, brand_color, is_sample, created_at, archived_at)
         VALUES (?, ?, 'Marlow & Moss (sample)', ?, ?, ?, 1, NULL, 1, ?, NULL)`,
      ).bind(projectId, workspace.id, siteUrl, JSON.stringify([new URL(siteUrl).origin]), publicKey, now),
      env.DB.prepare(
        `INSERT INTO review_links (id, project_id, token, label, client_name, target_url, expires_at, revoked_at, created_at)
         VALUES (?, ?, ?, 'Sample review', 'Maya Chen', NULL, NULL, NULL, ?)`,
      ).bind(linkId, projectId, token, now),
      env.DB.prepare(
        `INSERT INTO rounds (id, project_id, review_link_id, client_key, reviewer_name, reviewer_email, created_at)
         VALUES (?, ?, ?, ?, 'Maya Chen', NULL, ?)`,
      ).bind(roundId, projectId, linkId, `sample-${projectId}`, now - 2 * 3_600_000),
      ...seededNotes.map((note) =>
        env.DB.prepare(
          `INSERT INTO notes (id, project_id, round_id, review_link_id, ordinal, type, text, status, url, selector, selector_quality, target_text, target_html, target_rect, viewport, user_agent, context_json, screenshot_key, created_at, resolved_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?, NULL, ?, NULL, ?, NULL, ?, NULL)`,
        ).bind(
          randomId('note'),
          projectId,
          roundId,
          linkId,
          note.ordinal,
          note.type,
          note.text,
          siteUrl,
          note.selector,
          note.selectorQuality,
          note.targetText,
          note.targetHtml,
          JSON.stringify({ width: 1440, height: 900 }),
          JSON.stringify({ sample: true }),
          note.createdAt,
        ),
      ),
    ]

    try {
      await env.DB.batch(statements)
    } catch (error) {
      // A concurrent request may have created the workspace's sample first.
      const raced = await dbFirst<{ id: string }>(
        'SELECT id FROM projects WHERE workspace_id = ? AND archived_at IS NULL AND is_sample = 1 ORDER BY created_at ASC LIMIT 1',
        workspace.id,
      )
      if (raced) return sampleProjectPayload(raced.id, workspace.id, origin, 200)
      throw error
    }

    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'project.created',
      targetType: 'project',
      targetId: projectId,
      summary: 'Created sample project',
      metadata: { siteUrl, sample: true },
      createdAt: now,
    })
    return sampleProjectPayload(projectId, workspace.id, origin, 201)
  })
}

export async function getProject(request: Request, projectId: string): Promise<Response> {
  return withApp(request, async ({ workspace, now }) => {
    const row = await loadProjectSummary(projectId, workspace.id)
    if (!row) throw new HttpError(404, 'not_found', 'Project not found.')
    const origin = requestOrigin(request)
    const [linkRows, usage, latestSignoff, verification, roundHistory] = await Promise.all([
      dbAll<ReviewLinkWithCountsRow>(
        `SELECT rl.*,
           (SELECT COUNT(*) FROM notes n WHERE n.review_link_id = rl.id AND n.status = 'OPEN') AS open_notes,
           (SELECT COUNT(*) FROM notes n WHERE n.review_link_id = rl.id) AS total_notes
         FROM review_links rl
         WHERE rl.project_id = ?
         ORDER BY rl.created_at DESC`,
        projectId,
      ),
      getUsage(workspace.id, now),
      loadLatestSignoff(projectId),
      loadVerificationSummary(projectId),
      listRoundSnapshots(projectId, workspace.id, 20),
    ])
    return jsonResponse({
      project: toProjectSummary(row),
      reviewLinks: linkRows.map((link) => toReviewLink(link, origin)),
      usage: { notesThisMonth: usage.notesThisMonth },
      signoff: latestSignoff ? serializeSignoff(latestSignoff) : null,
      verification,
      roundHistory,
    })
  })
}

const patchProjectSchema = z.object({
  name: z.string().trim().min(1, 'Project name is required.').max(80, 'Project name must be 80 characters or fewer.').optional(),
  siteUrl: z.string().trim().min(1, 'Site URL is required.').max(500, 'Site URL is too long.').optional(),
  allowedOrigins: z.array(z.string().trim().min(1).max(300)).max(20, 'Add at most 20 allowed origins.').optional(),
  badgeVisible: z.boolean().optional(),
  brandColor: z.union([z.string().trim().max(20), z.null()]).optional(),
})

export async function updateProject(request: Request, projectId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, limits, now }) => {
    const existing = await dbFirst<ProjectRow>(
      'SELECT * FROM projects WHERE id = ? AND workspace_id = ? AND archived_at IS NULL',
      projectId,
      workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Project not found.')

    const body = parseWith(patchProjectSchema, await readJson(request, 16 * 1024))
    if (
      Boolean(existing.is_sample) &&
      (body.name !== undefined || body.siteUrl !== undefined || body.allowedOrigins !== undefined)
    ) {
      throw new HttpError(
        403,
        'sample_project_locked',
        'The sample project is read-only. Create a real project to change its name, URL, or allowed origins.',
      )
    }
    const updates: string[] = []
    const params: DbValue[] = []

    if (body.name !== undefined) {
      updates.push('name = ?')
      params.push(body.name)
    }

    let newSiteOrigin: string | null = null
    if (body.siteUrl !== undefined) {
      const siteUrl = normalizeSiteUrl(body.siteUrl)
      if (!siteUrl) throw new HttpError(400, 'invalid_request', 'siteUrl must be a valid http(s) URL.')
      newSiteOrigin = new URL(siteUrl).origin
      updates.push('site_url = ?')
      params.push(siteUrl)
    }

    if (body.allowedOrigins !== undefined) {
      const seen = new Set<string>()
      const normalized: string[] = []
      for (const raw of body.allowedOrigins) {
        const origin = normalizeOrigin(raw)
        if (!origin) throw new HttpError(400, 'invalid_request', 'allowedOrigins must contain valid http(s) origins.')
        if (!seen.has(origin)) {
          seen.add(origin)
          normalized.push(origin)
        }
      }
      updates.push('allowed_origins = ?')
      params.push(JSON.stringify(normalized))
    } else if (newSiteOrigin) {
      const current = parseJson<unknown>(existing.allowed_origins, [])
      const origins = Array.isArray(current) ? current.filter((value): value is string => typeof value === 'string') : []
      if (!origins.includes(newSiteOrigin)) origins.push(newSiteOrigin)
      updates.push('allowed_origins = ?')
      params.push(JSON.stringify(origins))
    }

    if (body.badgeVisible !== undefined) {
      if (!body.badgeVisible && limits.badge) {
        throw planLimit('Removing the Pinloom badge is available on the Pro plan.')
      }
      updates.push('badge_visible = ?')
      params.push(body.badgeVisible ? 1 : 0)
    }

    if (body.brandColor !== undefined) {
      const color = normalizeColor(body.brandColor)
      if (body.brandColor !== null && body.brandColor.trim() !== '' && color === null) {
        throw new HttpError(400, 'invalid_request', 'brandColor must be a hex color like #E54D2E.')
      }
      updates.push('brand_color = ?')
      params.push(color)
    }

    if (updates.length === 0) throw new HttpError(400, 'invalid_request', 'No changes provided.')

    params.push(projectId, workspace.id)
    await dbRun(
      `UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND workspace_id = ? AND archived_at IS NULL`,
      ...params,
    )
    await invalidateReviewCacheForProject(projectId)

    const row = await loadProjectSummary(projectId, workspace.id)
    if (!row) throw new HttpError(404, 'not_found', 'Project not found.')
    const changed = Object.keys(body).filter((key) => (body as Record<string, unknown>)[key] !== undefined)
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'project.updated',
      targetType: 'project',
      targetId: projectId,
      summary: `Updated project ${row.name}`,
      metadata: { changed },
      createdAt: now,
    })
    return jsonResponse({ project: toProjectSummary(row) })
  })
}

export async function deleteProject(request: Request, projectId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const existing = await dbFirst<{ id: string; name: string }>(
      'SELECT id, name FROM projects WHERE id = ? AND workspace_id = ? AND archived_at IS NULL',
      projectId,
      workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Project not found.')

    await invalidateReviewCacheForProject(projectId)
    await env.DB.batch([
      env.DB.prepare('DELETE FROM note_messages WHERE note_id IN (SELECT id FROM notes WHERE project_id = ?)').bind(projectId),
      env.DB.prepare('DELETE FROM notes WHERE project_id = ?').bind(projectId),
      env.DB.prepare('DELETE FROM round_receipts WHERE project_id = ?').bind(projectId),
      env.DB.prepare('DELETE FROM rounds WHERE project_id = ?').bind(projectId),
      env.DB.prepare('DELETE FROM review_links WHERE project_id = ?').bind(projectId),
      env.DB.prepare('DELETE FROM projects WHERE id = ? AND workspace_id = ?').bind(projectId, workspace.id),
    ])
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'project.deleted',
      targetType: 'project',
      targetId: projectId,
      summary: `Deleted project ${existing.name}`,
      createdAt: now,
    })
    return jsonResponse({ ok: true })
  })
}

// ---------------------------------------------------------------------------
// Review links
// ---------------------------------------------------------------------------

type ReviewLinkWithCountsRow = ReviewLinkRow & { open_notes: number; total_notes: number }

function toReviewLink(row: ReviewLinkWithCountsRow, origin: string) {
  return {
    id: row.id,
    label: row.label ?? null,
    clientName: row.client_name ?? null,
    url: `${origin}/r/${row.token}`,
    statusUrl: `${origin}/status/${row.token}`,
    expiresAt: row.expires_at ?? null,
    revokedAt: row.revoked_at ?? null,
    createdAt: row.created_at,
    passwordProtected: Boolean(row.password_hash),
    viewCount: Number(row.view_count ?? 0),
    firstViewedAt: row.first_viewed_at ?? null,
    lastViewedAt: row.last_viewed_at ?? null,
    openNotes: Number(row.open_notes ?? 0),
    totalNotes: Number(row.total_notes ?? 0),
  }
}

async function loadReviewLink(linkId: string): Promise<ReviewLinkWithCountsRow | null> {
  return dbFirst<ReviewLinkWithCountsRow>(
    `SELECT rl.*,
       (SELECT COUNT(*) FROM notes n WHERE n.review_link_id = rl.id AND n.status = 'OPEN') AS open_notes,
       (SELECT COUNT(*) FROM notes n WHERE n.review_link_id = rl.id) AS total_notes
     FROM review_links rl
     WHERE rl.id = ?`,
    linkId,
  )
}

const createReviewLinkSchema = z.object({
  label: z.string().trim().max(80, 'Label must be 80 characters or fewer.').nullish(),
  clientName: z.string().trim().max(80, 'Client name must be 80 characters or fewer.').nullish(),
  targetUrl: z.string().trim().max(2000, 'Target URL is too long.').nullish(),
  expiresInDays: z.number().int().min(1).max(3650).nullish(),
  expiresDays: z.number().int().min(1).max(3650).nullish(),
  expiresAt: z.union([z.number(), z.string().max(40)]).nullish(),
  expires: z.union([z.number(), z.string().max(40)]).nullish(),
  password: z.string().trim().min(4, 'Password must be at least 4 characters.').max(100, 'Password is too long.').nullish(),
})

export async function createReviewLink(request: Request, projectId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const project = await dbFirst<ProjectRow>(
      'SELECT * FROM projects WHERE id = ? AND workspace_id = ? AND archived_at IS NULL',
      projectId,
      workspace.id,
    )
    if (!project) throw new HttpError(404, 'not_found', 'Project not found.')
    if (Boolean(project.is_sample)) {
      throw new HttpError(
        403,
        'sample_project_locked',
        'Sample projects include one review link. Create a real project to add more client links.',
      )
    }

    const body = parseWith(createReviewLinkSchema, await readJson(request, 16 * 1024))

    const label = body.label ? body.label : null
    const clientName = body.clientName ? body.clientName : null
    const password = body.password ? body.password : null
    const passwordHash = password ? await hashPassword(password) : null

    let targetUrl: string
    if (body.targetUrl) {
      const parsed = parseHttpUrl(body.targetUrl)
      if (!parsed) throw new HttpError(400, 'invalid_request', 'targetUrl must be a valid http(s) URL.')
      targetUrl = parsed.toString()
    } else {
      targetUrl = project.site_url
    }

    let expiresAt: number | null = null
    const days = body.expiresInDays ?? body.expiresDays ?? null
    if (days !== null && days !== undefined) {
      expiresAt = now + days * DAY_MS
    } else {
      for (const raw of [body.expiresAt, body.expires]) {
        if (raw === null || raw === undefined || raw === '') continue
        if (typeof raw === 'number' && Number.isFinite(raw)) {
          expiresAt = raw >= 1e11 ? Math.round(raw) : now + raw * DAY_MS
        } else if (typeof raw === 'string') {
          const trimmed = raw.trim()
          if (!trimmed) continue
          if (/^\d+$/.test(trimmed)) {
            const numeric = Number(trimmed)
            expiresAt = numeric >= 1e11 ? numeric : now + numeric * DAY_MS
          } else {
            const parsed = Date.parse(trimmed)
            if (Number.isFinite(parsed)) expiresAt = parsed
          }
        }
        if (expiresAt !== null) break
      }
    }
    if (expiresAt !== null) {
      if (!Number.isFinite(expiresAt) || expiresAt <= now) {
        throw new HttpError(400, 'invalid_request', 'Expiry must be in the future.')
      }
      if (expiresAt > now + 3650 * DAY_MS) {
        throw new HttpError(400, 'invalid_request', 'Expiry is too far in the future.')
      }
    }

    const linkId = randomId('rl')
    const token = randomToken(24)
    await dbRun(
      `INSERT INTO review_links (id, project_id, token, label, client_name, target_url, expires_at, revoked_at, created_at, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
      linkId,
      projectId,
      token,
      label,
      clientName,
      targetUrl,
      expiresAt,
      now,
      passwordHash,
    )
    const row = await loadReviewLink(linkId)
    if (!row) throw new Error('Review link was not created.')
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'review_link.created',
      targetType: 'review_link',
      targetId: linkId,
      summary: `Created a review link for ${project.name}`,
      metadata: { projectId, clientName: clientName ?? null },
      createdAt: now,
    })
    void trackEvent(workspace.id, 'review_link.created', { projectId })
    return jsonResponse({ reviewLink: toReviewLink(row, requestOrigin(request)) }, 201)
  })
}

export async function revokeReviewLink(request: Request, linkId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const row = await dbFirst<ReviewLinkRow & { workspace_id: string }>(
      `SELECT rl.*, p.workspace_id AS workspace_id
       FROM review_links rl
       JOIN projects p ON p.id = rl.project_id
       WHERE rl.id = ? AND p.workspace_id = ?`,
      linkId,
      workspace.id,
    )
    if (!row) throw new HttpError(404, 'not_found', 'Review link not found.')
    if (row.revoked_at === null) {
      await dbRun('UPDATE review_links SET revoked_at = ? WHERE id = ?', now, linkId)
      await invalidateReviewCacheByToken(row.token)
    }
    const updated = await loadReviewLink(linkId)
    if (!updated) throw new HttpError(404, 'not_found', 'Review link not found.')
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'review_link.revoked',
      targetType: 'review_link',
      targetId: linkId,
      summary: 'Revoked a client review link',
      createdAt: now,
    })
    return jsonResponse({ ok: true, reviewLink: toReviewLink(updated, requestOrigin(request)) })
  })
}

// ---------------------------------------------------------------------------
// Install check
// ---------------------------------------------------------------------------

const MAX_INSTALL_CHECK_BYTES = 1_500_000
const INSTALL_CHECK_TIMEOUT_MS = 8_000
const allowInstallCheck = createRateLimiter(60_000, 10)
const allowWorkspaceExport = createRateLimiter(60_000, 10)
const allowImport = createRateLimiter(60_000, 20)

async function queryDoh(hostname: string, type: 'A' | 'AAAA'): Promise<string[]> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 3_500)
  try {
    const response = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=${type}`,
      {
        headers: { accept: 'application/dns-json' },
        signal: controller.signal,
      },
    )
    if (!response.ok) return []
    const data = (await response.json()) as { Answer?: Array<{ type?: number; data?: string }> }
    const wanted = type === 'A' ? 1 : 28
    return (data.Answer ?? [])
      .filter((entry) => entry.type === wanted && typeof entry.data === 'string')
      .map((entry) => entry.data as string)
  } catch {
    return []
  } finally {
    clearTimeout(timer)
  }
}

async function hostResolvesToPublicAddress(hostname: string): Promise<boolean> {
  if (isIpLiteralHost(hostname)) return true
  const [ipv4, ipv6] = await Promise.all([queryDoh(hostname, 'A'), queryDoh(hostname, 'AAAA')])
  const answers = [...ipv4, ...ipv6]
  if (answers.length === 0) return false
  return answers.every((address) => isPublicDnsAddress(address))
}

async function isSafeCheckTarget(url: URL): Promise<boolean> {
  if (!isPublicCheckUrl(url.toString())) return false
  if (isIpLiteralHost(url.hostname)) return true
  return hostResolvesToPublicAddress(url.hostname)
}

async function readLimitedResponseText(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) return ''
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let total = 0
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > maxBytes) {
      await reader.cancel().catch(() => {})
      break
    }
    text += decoder.decode(value, { stream: true })
  }
  text += decoder.decode()
  return text
}

async function fetchInstallCheck(url: URL): Promise<{
  httpStatus: number | null
  html: string
  headers: Headers | null
  error?: 'unreachable' | 'redirect_loop'
}> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), INSTALL_CHECK_TIMEOUT_MS)
  try {
    let current = url
    for (let hop = 0; hop <= 3; hop += 1) {
      if (!(await isSafeCheckTarget(current))) {
        return { httpStatus: null, html: '', headers: null, error: 'unreachable' }
      }
      const response = await fetch(current.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: { 'user-agent': 'PinloomInstallCheck/1.0', accept: 'text/html,application/xhtml+xml' },
      })
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location')
        if (!location || hop === 3) {
          return { httpStatus: response.status, html: '', headers: response.headers, error: 'redirect_loop' }
        }
        const next = new URL(location, current)
        if (!(await isSafeCheckTarget(next))) {
          return { httpStatus: response.status, html: '', headers: response.headers, error: 'redirect_loop' }
        }
        current = next
        continue
      }
      const html = await readLimitedResponseText(response, MAX_INSTALL_CHECK_BYTES)
      return { httpStatus: response.status, html, headers: response.headers }
    }
    return { httpStatus: null, html: '', headers: null, error: 'redirect_loop' }
  } catch {
    return { httpStatus: null, html: '', headers: null, error: 'unreachable' }
  } finally {
    clearTimeout(timer)
  }
}

export async function checkProjectInstall(request: Request, projectId: string): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    if (!allowInstallCheck(workspace.id)) {
      throw new HttpError(429, 'rate_limited', 'Too many install checks. Try again in a minute.')
    }
    const project = await dbFirst<ProjectRow>(
      'SELECT * FROM projects WHERE id = ? AND workspace_id = ? AND archived_at IS NULL',
      projectId,
      workspace.id,
    )
    if (!project) throw new HttpError(404, 'not_found', 'Project not found.')
    let target: URL | null = null
    try {
      const candidate = new URL(project.site_url)
      if (isPublicCheckUrl(candidate.toString())) target = candidate
    } catch {
      target = null
    }
    if (!target) {
      const failed: InstallCheckResult = buildInstallCheckResult({
        checkedUrl: project.site_url,
        publicKey: project.public_key,
        httpStatus: null,
        error: 'unreachable',
      })
      return jsonResponse({ check: failed })
    }
    const fetched = await fetchInstallCheck(target)
    const check = buildInstallCheckResult({
      checkedUrl: target.toString(),
      publicKey: project.public_key,
      httpStatus: fetched.httpStatus,
      html: fetched.html,
      headers: fetched.headers,
      error: fetched.error,
    })
    return jsonResponse({ check })
  })
}

const importNotesSchema = z.strictObject({
  format: z.enum(['csv', 'markdown']),
  content: z.string().min(1, 'Import content is required.').max(500_000, 'Import content is too large (500 KB max).'),
  reviewLinkId: z.string().trim().max(100).nullish(),
  reviewerName: z.string().trim().max(80).nullish(),
})

export async function importProjectNotes(request: Request, projectId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    if (!allowImport(workspace.id)) {
      throw new HttpError(429, 'rate_limited', 'Too many imports. Try again in a minute.')
    }
    const body = parseWith(importNotesSchema, await readJson(request, 512 * 1024))
    try {
      const result = await importNotesForProject({
        workspaceId: workspace.id,
        projectId,
        format: body.format,
        content: body.content,
        reviewLinkId: body.reviewLinkId ?? null,
        reviewerName: body.reviewerName ?? user.name,
        actor: { id: user.id, name: user.name, email: user.email },
        now,
      })
      const row = await loadProjectSummary(projectId, workspace.id)
      return jsonResponse({ ...result, project: row ? toProjectSummary(row) : null }, 201)
    } catch (error) {
      throw new HttpError(400, 'invalid_import', error instanceof Error ? error.message : 'Could not import notes.')
    }
  })
}

export async function exportWorkspace(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace, user }) => {
    if (!allowWorkspaceExport(workspace.id)) {
      throw new HttpError(429, 'rate_limited', 'Too many exports. Try again in a minute.')
    }
    const url = new URL(request.url)
    const projectId = url.searchParams.get('projectId')?.trim() || null
    try {
      const data = await exportWorkspaceData(workspace.id, projectId)
      await recordAuditEvent({
        workspaceId: workspace.id,
        actor: { id: user?.id, name: user?.name, email: user?.email },
        action: 'workspace.exported',
        targetType: projectId ? 'project' : 'workspace',
        targetId: projectId ?? workspace.id,
        summary: projectId ? 'Exported a project' : 'Exported the workspace',
      })
      return new Response(JSON.stringify(data, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Disposition': `attachment; filename="pinloom-export-${new Date().toISOString().slice(0, 10)}.json"`,
        },
      })
    } catch (error) {
      throw new HttpError(404, 'not_found', error instanceof Error ? error.message : 'Could not export workspace.')
    }
  })
}

export async function getProjectReceipt(request: Request, projectId: string, receiptId: string): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    try {
      const data = await getReceiptWithSnapshot({ workspaceId: workspace.id, projectId, receiptId })
      if (!data) throw new HttpError(404, 'not_found', 'Receipt not found.')
      const markdown = buildReceiptMarkdown({
        projectName: data.project.name,
        projectSiteUrl: data.project.site_url,
        workspaceName: workspace.name,
        receipt: {
          id: data.receipt.id,
          decision: data.receipt.decision,
          reviewerName: data.receipt.reviewer_name,
          reviewerEmail: data.receipt.reviewer_email,
          comment: data.receipt.comment,
          createdAt: data.receipt.created_at,
          openNoteCount: data.receipt.open_note_count,
          totalNoteCount: data.receipt.total_note_count,
          resolvedNoteCount: data.receipt.resolved_note_count,
          verifiedFixedCount: data.receipt.verified_fixed_count,
          device: data.receipt.device,
          targetUrl: data.receipt.target_url,
          roundVersion: data.receipt.round_version ?? null,
        },
        notes: data.notes,
      })
      const url = new URL(request.url)
      if ((url.searchParams.get('format') ?? '').toLowerCase() === 'md') {
        return new Response(markdown, {
          status: 200,
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Cache-Control': 'no-store',
            'Content-Disposition': `attachment; filename="pinloom-receipt-${data.receipt.round_version ?? 1}.md"`,
          },
        })
      }
      return jsonResponse({
        receipt: data.receipt,
        project: data.project,
        notes: data.notes,
        markdown,
      })
    } catch (error) {
      if (error instanceof HttpError) throw error
      throw new HttpError(404, 'not_found', error instanceof Error ? error.message : 'Receipt not found.')
    }
  })
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

type NoteListRow = NoteRow & {
  project_name: string
  link_label: string | null
  link_client_name: string | null
  reviewer_name: string | null
}

type MessageShape = {
  id: string
  authorKind: 'client' | 'studio' | 'system'
  authorName: string | null
  body: string
  visibility: 'client' | 'internal'
  createdAt: number
}

function authorKindOf(value: string): MessageShape['authorKind'] {
  return value === 'studio' || value === 'system' ? value : 'client'
}

function toMessage(row: NoteMessageRow): MessageShape {
  return {
    id: row.id,
    authorKind: authorKindOf(row.author_kind),
    authorName: row.author_name ?? null,
    body: row.body,
    visibility: row.visibility === 'internal' ? 'internal' : 'client',
    createdAt: row.created_at,
  }
}

async function loadMessagesByNoteIds(noteIds: string[]): Promise<Map<string, MessageShape[]>> {
  const grouped = new Map<string, MessageShape[]>()
  for (let offset = 0; offset < noteIds.length; offset += 50) {
    const chunk = noteIds.slice(offset, offset + 50)
    if (chunk.length === 0) continue
    const placeholders = chunk.map(() => '?').join(', ')
    const rows = await dbAll<NoteMessageRow>(
      `SELECT * FROM note_messages WHERE note_id IN (${placeholders}) ORDER BY created_at ASC, rowid ASC`,
      ...chunk,
    )
    for (const row of rows) {
      const list = grouped.get(row.note_id)
      const message = toMessage(row)
      if (list) list.push(message)
      else grouped.set(row.note_id, [message])
    }
  }
  return grouped
}

function toNote(row: NoteListRow, messages: MessageShape[]) {
  return {
    id: row.id,
    projectId: row.project_id,
    projectName: row.project_name,
    roundId: row.round_id,
    reviewLinkId: row.review_link_id ?? null,
    ordinal: row.ordinal,
    type: row.type,
    text: row.text,
    status: row.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN',
    url: row.url ?? null,
    selector: row.selector ?? null,
    selectorQuality: row.selector_quality ?? null,
    targetText: row.target_text ?? null,
    targetHtml: row.target_html ?? null,
    targetRect: parseJson<Record<string, unknown> | null>(row.target_rect, null),
    viewport: parseJson<Record<string, unknown> | null>(row.viewport, null),
    userAgent: row.user_agent ?? null,
    context: parseJson<Record<string, unknown> | null>(row.context_json, null),
    screenshotUrl: row.screenshot_key ? '/api/app/screenshots?key=' + encodeURIComponent(row.screenshot_key) : null,
    clientName: row.link_client_name ?? row.reviewer_name ?? null,
    reviewLinkLabel: row.link_label ?? null,
    createdAt: row.created_at,
    resolvedAt: row.resolved_at ?? null,
    dueAt: row.due_at ?? null,
    clientVerification:
      row.client_verification === 'fixed' || row.client_verification === 'still_broken'
        ? row.client_verification
        : null,
    clientVerifiedAt: row.client_verified_at ?? null,
    messages,
  }
}

const NOTE_SELECT = `SELECT n.*,
    p.name AS project_name,
    rl.label AS link_label,
    rl.client_name AS link_client_name,
    rd.reviewer_name AS reviewer_name
  FROM notes n
  JOIN projects p ON p.id = n.project_id
  LEFT JOIN review_links rl ON rl.id = n.review_link_id
  LEFT JOIN rounds rd ON rd.id = n.round_id`

async function loadNote(noteId: string, workspaceId: string) {
  const row = await dbFirst<NoteListRow>(
    `${NOTE_SELECT} WHERE n.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL LIMIT 1`,
    noteId,
    workspaceId,
  )
  if (!row) return null
  const messages = await loadMessagesByNoteIds([row.id])
  return toNote(row, messages.get(row.id) ?? [])
}

export async function getNoteById(request: Request, noteId: string): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    const note = await loadNote((noteId ?? '').trim(), workspace.id)
    if (!note) throw new HttpError(404, 'not_found', 'Note not found.')
    return jsonResponse({ note })
  })
}

export async function listNotes(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    const url = new URL(request.url)
    const projectId = url.searchParams.get('projectId')?.trim() || null
    const statusRaw = (url.searchParams.get('status') ?? 'all').trim().toLowerCase()
    const status = statusRaw === 'open' ? 'OPEN' : statusRaw === 'resolved' ? 'RESOLVED' : 'ALL'
    const limitRaw = Number(url.searchParams.get('limit') ?? '100')
    const limit = Number.isFinite(limitRaw) ? Math.min(200, Math.max(1, Math.trunc(limitRaw))) : 100

    const where: string[] = ['p.workspace_id = ?', 'p.archived_at IS NULL']
    const params: DbValue[] = [workspace.id]
    if (projectId) {
      where.push('n.project_id = ?')
      params.push(projectId)
    }
    if (status !== 'ALL') {
      where.push('n.status = ?')
      params.push(status)
    }
    params.push(limit)

    const rows = await dbAll<NoteListRow>(
      `${NOTE_SELECT} WHERE ${where.join(' AND ')} ORDER BY n.created_at DESC, n.ordinal ASC LIMIT ?`,
      ...params,
    )
    const messages = await loadMessagesByNoteIds(rows.map((row) => row.id))
    return jsonResponse({ notes: rows.map((row) => toNote(row, messages.get(row.id) ?? [])) })
  })
}

const patchNoteSchema = z
  .object({
    status: z
      .string()
      .trim()
      .transform((value) => value.toUpperCase())
      .pipe(z.enum(['OPEN', 'RESOLVED']))
      .optional(),
    dueAt: z.union([z.number().finite(), z.string().max(40), z.null()]).optional(),
  })
  .refine((value) => value.status !== undefined || value.dueAt !== undefined, {
    message: 'Provide status or dueAt.',
  })

function parseDueAt(raw: number | string | null): number | null {
  if (raw === null) return null
  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || raw <= 0) return null
    return raw >= 1e11 ? Math.round(raw) : Math.round(raw * 1000)
  }
  const value = raw.trim()
  if (!value) return null
  if (/^\d{10,13}$/.test(value)) {
    const n = Number(value)
    return Number.isFinite(n) ? (value.length === 10 ? n * 1000 : n) : null
  }
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}

export async function updateNote(request: Request, noteId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const existing = await dbFirst<{ id: string; status: string; due_at: number | null }>(
      `SELECT n.id, n.status, n.due_at FROM notes n JOIN projects p ON p.id = n.project_id
       WHERE n.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL`,
      noteId,
      workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Note not found.')

    const body = parseWith(patchNoteSchema, await readJson(request, 8 * 1024))
    const nextStatus = body.status ?? (existing.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN')
    const statusChanged = body.status !== undefined && (existing.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN') !== nextStatus
    const dueChanged = body.dueAt !== undefined
    const nextDueAt = dueChanged ? parseDueAt(body.dueAt ?? null) : (existing.due_at ?? null)
    const statements: D1PreparedStatement[] = []
    if (statusChanged) {
      const resolvedAt = nextStatus === 'RESOLVED' ? now : null
      statements.push(
        env.DB.prepare(
          'UPDATE notes SET status = ?, resolved_at = ?, client_verification = NULL, client_verified_at = NULL WHERE id = ?',
        ).bind(nextStatus, resolvedAt, noteId),
        env.DB.prepare(
          'INSERT INTO note_messages (id, note_id, author_kind, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        ).bind(randomId('msg'), noteId, 'system', null, nextStatus === 'RESOLVED' ? 'Marked resolved' : 'Reopened', now),
      )
    }
    if (dueChanged && nextDueAt !== (existing.due_at ?? null)) {
      statements.push(
        env.DB.prepare('UPDATE notes SET due_at = ?, due_reminded_at = NULL WHERE id = ?').bind(nextDueAt, noteId),
      )
    }
    if (statements.length > 0) await env.DB.batch(statements)

    const note = await loadNote(noteId, workspace.id)
    if (!note) throw new HttpError(404, 'not_found', 'Note not found.')
    if (statusChanged) {
      await invalidateReviewCacheForProject(note.projectId)
      await recordAuditEvent({
        workspaceId: workspace.id,
        actor: { id: user.id, name: user.name, email: user.email },
        action: nextStatus === 'RESOLVED' ? 'note.resolved' : 'note.reopened',
        targetType: 'note',
        targetId: noteId,
        summary: `${nextStatus === 'RESOLVED' ? 'Resolved' : 'Reopened'} a note in ${note.projectName ?? 'a project'}`,
        metadata: { projectId: note.projectId },
        createdAt: now,
      })
      void trackEvent(workspace.id, 'note.status_changed', {
        projectId: note.projectId,
        status: nextStatus,
      })
    }
    if (dueChanged && nextDueAt !== (existing.due_at ?? null)) {
      await recordAuditEvent({
        workspaceId: workspace.id,
        actor: { id: user.id, name: user.name, email: user.email },
        action: 'note.due_date_updated',
        targetType: 'note',
        targetId: noteId,
        summary: nextDueAt ? `Set a due date on a note in ${note.projectName ?? 'a project'}` : `Cleared the due date on a note`,
        metadata: { projectId: note.projectId, dueAt: nextDueAt },
        createdAt: now,
      })
    }
    return jsonResponse({ note })
  })
}

const createMessageSchema = z.object({
  body: z.string().trim().min(1, 'Write a message first.').max(4000, 'Messages must be 4000 characters or fewer.'),
  visibility: z.enum(['client', 'internal']).optional(),
})

export async function createNoteMessage(request: Request, noteId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const existing = await dbFirst<{ id: string; project_id: string; project_name: string; note_text: string }>(
      `SELECT n.id, n.project_id, p.name AS project_name, n.text AS note_text
       FROM notes n JOIN projects p ON p.id = n.project_id
       WHERE n.id = ? AND p.workspace_id = ? AND p.archived_at IS NULL`,
      noteId,
      workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Note not found.')

    const body = parseWith(createMessageSchema, await readJson(request, 16 * 1024))
    const visibility = body.visibility === 'internal' ? 'internal' : 'client'
    const message: MessageShape = {
      id: randomId('msg'),
      authorKind: 'studio',
      authorName: user.name,
      body: body.body,
      visibility,
      createdAt: now,
    }
    await dbRun(
      'INSERT INTO note_messages (id, note_id, author_kind, author_name, body, visibility, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      message.id,
      noteId,
      'studio',
      user.name,
      message.body,
      visibility,
      now,
    )
    await invalidateReviewCacheForProject(existing.project_id)
    let mentionedUserIds: string[] = []
    if (visibility === 'internal') {
      const mentions = notifyInternalMentions({
        workspaceId: workspace.id,
        noteId,
        messageId: message.id,
        body: message.body,
        actorUserId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        projectId: existing.project_id,
        projectName: existing.project_name,
        now,
      })
        .then((result) => result.mentionedUserIds)
        .catch(() => [])
      try {
        waitUntil(mentions)
      } catch {
        // Already running outside a Worker request context; promise is handled above.
      }
    }
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: visibility === 'internal' ? 'note.internal_note_added' : 'note.replied',
      targetType: 'note',
      targetId: noteId,
      summary: visibility === 'internal' ? 'Added an internal note' : 'Replied to a client note',
      metadata: { visibility, mentionedUserIds },
      createdAt: now,
    })
    return jsonResponse({ message }, 201)
  })
}

// ---------------------------------------------------------------------------
// Integrations
// ---------------------------------------------------------------------------

type IntegrationConfig = { to?: string; signingSecret?: string }

function integrationKindLabel(kind: string): string {
  if (kind === 'email') return 'Email'
  if (kind === 'slack') return 'Slack'
  if (kind === 'google_chat') return 'Google Chat'
  if (kind === 'webhook') return 'Webhook'
  return 'Integration'
}

function integrationDetail(row: IntegrationRow): string {
  if (row.kind === 'email') {
    const config = parseJson<IntegrationConfig>(row.config_json, {})
    return typeof config.to === 'string' && config.to ? config.to : 'Email'
  }
  if (row.kind === 'slack') return 'Slack webhook connected'
  if (row.kind === 'google_chat') return 'Google Chat webhook connected'
  if (row.kind === 'webhook') {
    try {
      return row.secret ? `Signed webhook to ${new URL(row.secret).hostname}` : 'Signed webhook connected'
    } catch {
      return 'Signed webhook connected'
    }
  }
  return 'Connected'
}

function toIntegration(row: IntegrationRow) {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name || integrationKindLabel(row.kind),
    enabled: Boolean(row.enabled),
    detail: integrationDetail(row),
    createdAt: row.created_at,
  }
}

const createIntegrationSchema = z.object({
  kind: z.enum(INTEGRATION_KINDS),
  webhookUrl: z.string().trim().max(2048, 'Webhook URL is too long.').nullish(),
  email: z.string().trim().max(254, 'Email must be 254 characters or fewer.').nullish(),
  signingSecret: z
    .string()
    .trim()
    .min(16, 'Signing secret must be at least 16 characters.')
    .max(200, 'Signing secret is too long.')
    .nullish(),
})

function validateSlackWebhook(raw: string): string {
  const value = raw.trim()
  if (!value || value.length > 500) throw new HttpError(400, 'invalid_request', 'Enter a valid Slack webhook URL.')
  if (!value.startsWith('https://hooks.slack.com/services/')) {
    throw new HttpError(400, 'invalid_request', 'Slack webhooks must start with https://hooks.slack.com/services/.')
  }
  const url = parseHttpUrl(value)
  if (!url || url.protocol !== 'https:' || url.hostname !== 'hooks.slack.com') {
    throw new HttpError(400, 'invalid_request', 'Enter a valid Slack webhook URL.')
  }
  return value
}

function validateGoogleChatWebhook(raw: string): string {
  const value = raw.trim()
  if (!value || value.length > 1000) throw new HttpError(400, 'invalid_request', 'Enter a valid Google Chat webhook URL.')
  if (!value.startsWith('https://chat.googleapis.com/v1/spaces/') || !value.includes('/messages')) {
    throw new HttpError(
      400,
      'invalid_request',
      'Google Chat webhooks must be a space webhook URL from chat.googleapis.com that includes /messages.',
    )
  }
  const url = parseHttpUrl(value)
  if (!url || url.protocol !== 'https:' || url.hostname !== 'chat.googleapis.com') {
    throw new HttpError(400, 'invalid_request', 'Enter a valid Google Chat webhook URL.')
  }
  return value
}

export async function listIntegrations(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    const rows = await dbAll<IntegrationRow>(
      'SELECT * FROM integrations WHERE workspace_id = ? ORDER BY created_at ASC',
      workspace.id,
    )
    return jsonResponse({ integrations: rows.map(toIntegration) })
  })
}

export async function createIntegration(request: Request): Promise<Response> {
  return withApp(request, async ({ workspace, user, limits, now }) => {
    const body = parseWith(createIntegrationSchema, await readJson(request, 16 * 1024))
    const kind: IntegrationKind = body.kind

    const usage = await getUsage(workspace.id, now)
    if (!limits.active) {
      throw planLimit(SUBSCRIPTION_REQUIRED_MESSAGE)
    }
    if (limits.integrations !== null && usage.integrations >= limits.integrations) {
      throw planLimit(`Your plan includes ${limits.integrations} integrations.`)
    }

    let secret: string | null = null
    let config: IntegrationConfig = {}

    let generatedSigningSecret: string | null = null
    if (kind === 'slack') {
      secret = validateSlackWebhook(body.webhookUrl ?? '')
    } else if (kind === 'google_chat') {
      secret = validateGoogleChatWebhook(body.webhookUrl ?? '')
    } else if (kind === 'webhook') {
      const url = validateWebhookTargetUrl(body.webhookUrl ?? '')
      if (!url) {
        throw new HttpError(400, 'invalid_request', 'Enter a valid public https:// webhook URL.')
      }
      secret = url
      const signingSecret = body.signingSecret?.trim() || randomToken(32)
      if (!body.signingSecret) generatedSigningSecret = signingSecret
      config = { signingSecret }
    } else {
      const email = (body.email?.trim().toLowerCase() || user.email.trim().toLowerCase()).slice(0, 254)
      if (!EMAIL_RE.test(email)) throw new HttpError(400, 'invalid_request', 'Enter a valid email address.')
      config = { to: email }
    }

    const configJson = JSON.stringify(config)
    const duplicate =
      kind === 'email'
        ? await dbFirst<{ id: string }>(
            'SELECT id FROM integrations WHERE workspace_id = ? AND kind = ? AND config_json = ? LIMIT 1',
            workspace.id,
            kind,
            configJson,
          )
        : await dbFirst<{ id: string }>(
            'SELECT id FROM integrations WHERE workspace_id = ? AND kind = ? AND secret = ? LIMIT 1',
            workspace.id,
            kind,
            secret,
          )
    if (duplicate) {
      throw new HttpError(409, 'duplicate_integration', 'That integration is already connected.')
    }

    const integrationId = randomId('int')
    await dbRun(
      `INSERT INTO integrations (id, workspace_id, kind, name, config_json, secret, enabled, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?, ?)`,
      integrationId,
      workspace.id,
      kind,
      integrationKindLabel(kind),
      configJson,
      secret,
      now,
      now,
    )
    const row = await dbFirst<IntegrationRow>('SELECT * FROM integrations WHERE id = ?', integrationId)
    if (!row) throw new Error('Integration was not created.')
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'integration.connected',
      targetType: 'integration',
      targetId: integrationId,
      summary: `Connected ${integrationKindLabel(kind)}`,
      createdAt: now,
    })
    return jsonResponse(
      { integration: toIntegration(row), ...(generatedSigningSecret ? { signingSecret: generatedSigningSecret } : {}) },
      201,
    )
  })
}

export async function deleteIntegration(request: Request, integrationId: string): Promise<Response> {
  return withApp(request, async ({ workspace, user, now }) => {
    const existing = await dbFirst<{ id: string; kind: string; name: string | null }>(
      'SELECT id, kind, name FROM integrations WHERE id = ? AND workspace_id = ?',
      integrationId,
      workspace.id,
    )
    if (!existing) throw new HttpError(404, 'not_found', 'Integration not found.')
    await dbRun('DELETE FROM integrations WHERE id = ? AND workspace_id = ?', integrationId, workspace.id)
    await recordAuditEvent({
      workspaceId: workspace.id,
      actor: { id: user.id, name: user.name, email: user.email },
      action: 'integration.removed',
      targetType: 'integration',
      targetId: integrationId,
      summary: `Removed ${existing.name || integrationKindLabel(existing.kind)}`,
      createdAt: now,
    })
    return jsonResponse({ ok: true })
  })
}

export async function testIntegration(request: Request, integrationId: string): Promise<Response> {
  return withApp(request, async ({ workspace }) => {
    const row = await dbFirst<IntegrationRow>(
      'SELECT * FROM integrations WHERE id = ? AND workspace_id = ?',
      integrationId,
      workspace.id,
    )
    if (!row) throw new HttpError(404, 'not_found', 'Integration not found.')
    const result = await sendTestIntegration(env, row)
    return jsonResponse(result)
  })
}
