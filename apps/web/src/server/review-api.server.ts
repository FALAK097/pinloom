import { waitUntil } from 'cloudflare:workers'
import { z } from 'zod'

import { trackEvent } from './analytics.server'
import { EMAIL_RE } from './auth.server'
import {
  ClientLoopError,
  deliverSignoffNotification,
  deliverVerificationNotification,
  loadLatestSignoff,
  recordNoteVerification,
  recordRoundSignoff,
  serializeSignoff,
} from './client-loop.server'
import { randomId, verifyPassword } from './crypto.server'
import { dbAll, dbFirst, dbRun, isUniqueConstraintError, parseJson, type NoteMessageRow, type WorkspaceRow } from './db.server'
import { deliverRound } from './deliveries.server'
import { effectivePlan, getUsage, limitsForPlan } from './entitlements.server'
import { env } from './env.server'
import {
  HttpError,
  REVIEW_CORS_HEADERS,
  createRateLimiter,
  parseWith,
  readJson,
  reviewError,
  reviewJson,
  reviewPreflight,
} from './http.server'
import {
  invalidateReviewCacheByToken,
  readCachedReviewPayload,
  writeCachedReviewPayload,
} from './review-cache.server'

const MAX_INGEST_BYTES = 1024 * 1024
const MAX_SCREENSHOT_BYTES = Math.floor(2.5 * 1024 * 1024)
const SCREENSHOT_KEY_RE = /^screenshots\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+$/
const SCREENSHOT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
type ScreenshotType = (typeof SCREENSHOT_TYPES)[number]
const SCREENSHOT_EXT: Record<ScreenshotType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}
const DAY_MS = 86_400_000
const MAX_SCREENSHOTS_PER_PROJECT_DAY = 200
const ROUND_KEY_RE = /^[A-Za-z0-9._:-]+$/
const FALLBACK_BRAND_COLOR = '#E54D2E'
const REVIEW_PASSWORD_HEADER = 'x-pinloom-review-password'

const allowScreenshotUpload = createRateLimiter(60_000, 60)
// Best-effort per-isolate guards for the public review endpoints (fail-open on
// reads is fine, these just stop trivial loops from hammering D1).
const allowReviewRead = createRateLimiter(60_000, 300)
const allowReviewIngest = createRateLimiter(60_000, 60)
const allowReviewDecision = createRateLimiter(60_000, 30)
const allowScreenshotRead = createRateLimiter(60_000, 240)

function screenshotPrefix(workspaceId: string, projectId: string): string {
  return `screenshots/${workspaceId}/${projectId}/`
}

function validScreenshotKey(value: string | null | undefined, workspaceId: string, projectId: string): string | null {
  if (!value) return null
  const key = value.trim()
  if (!key || key.length > 320) return null
  if (!SCREENSHOT_KEY_RE.test(key)) return null
  if (!key.startsWith(screenshotPrefix(workspaceId, projectId))) return null
  return key
}

function detectScreenshotType(bytes: Uint8Array): ScreenshotType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg'
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png'
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp'
  }
  return null
}

function declaredScreenshotType(request: Request): ScreenshotType | null {
  const raw = (request.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase()
  return (SCREENSHOT_TYPES as readonly string[]).includes(raw) ? (raw as ScreenshotType) : null
}

type PublicMessage = {
  id: string
  authorKind: 'client' | 'studio' | 'system'
  authorName: string | null
  body: string
  createdAt: number
}

type PublicNote = {
  id: string
  ordinal: number
  type: string
  text: string
  status: string
  selector: string | null
  url: string | null
  viewport: { width?: number; height?: number } | null
  screenshotUrl: string | null
  createdAt: number
  verification: { state: 'fixed' | 'still_broken' | null; verifiedAt: number | null }
  messages: PublicMessage[]
}

type ReviewLookupRow = {
  link_id: string
  link_client_name: string | null
  link_target_url: string | null
  link_expires_at: number | null
  link_revoked_at: number | null
  link_password_hash: string | null
  project_id: string
  project_name: string
  project_site_url: string
  project_brand_color: string | null
  project_badge_visible: number
  project_archived_at: number | null
  project_is_sample: number
  w_id: string
  w_name: string
  w_slug: string | null
  w_plan: string
  w_brand_color: string | null
  w_logo_url: string | null
  w_dodo_customer_id: string | null
  w_dodo_subscription_id: string | null
  w_dodo_product_id: string | null
  w_subscription_status: string | null
  w_current_period_end: number | null
  w_cancel_at_period_end: number
  w_past_due_ends_at: number | null
  w_last_event_at: number | null
  w_created_at: number
}

type ReviewContext = {
  linkId: string
  projectId: string
  passwordHash: string | null
  workspace: WorkspaceRow
  projectName: string
  clientName: string
  brandColor: string
  badgeVisible: boolean
  screenshots: boolean
  isSample: boolean
  siteUrl: string
  targetUrl: string | null
}

function authorKind(value: string): PublicMessage['authorKind'] {
  return value === 'studio' || value === 'system' ? value : 'client'
}

function serializePublicMessage(row: NoteMessageRow): PublicMessage {
  return {
    id: row.id,
    authorKind: authorKind(row.author_kind),
    authorName: row.author_name ?? null,
    body: row.body,
    createdAt: row.created_at,
  }
}

async function loadMessagesByNoteIds(noteIds: string[]): Promise<Map<string, PublicMessage[]>> {
  const grouped = new Map<string, PublicMessage[]>()
  for (let offset = 0; offset < noteIds.length; offset += 50) {
    const chunk = noteIds.slice(offset, offset + 50)
    if (chunk.length === 0) continue
    const placeholders = chunk.map(() => '?').join(', ')
    const rows = await dbAll<NoteMessageRow>(
      `SELECT id, note_id, author_kind, author_name, body, created_at FROM note_messages
       WHERE note_id IN (${placeholders}) AND COALESCE(visibility, 'client') != 'internal'
       ORDER BY created_at ASC, rowid ASC`,
      ...chunk,
    )
    for (const row of rows) {
      const list = grouped.get(row.note_id)
      const message = serializePublicMessage(row)
      if (list) list.push(message)
      else grouped.set(row.note_id, [message])
    }
  }
  return grouped
}

function validColor(value: string | null | undefined): string | null {
  if (!value) return null
  const trimmed = value.trim()
  return /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(trimmed) ? trimmed : null
}

async function findReviewByToken(token: string): Promise<ReviewContext | null> {
  if (!token || token.length < 16 || token.length > 200) return null
  const row = await dbFirst<ReviewLookupRow>(
    `SELECT
       rl.id AS link_id,
       rl.client_name AS link_client_name,
       rl.target_url AS link_target_url,
       rl.expires_at AS link_expires_at,
       rl.revoked_at AS link_revoked_at,
       rl.password_hash AS link_password_hash,
       p.id AS project_id,
       p.name AS project_name,
       p.site_url AS project_site_url,
       p.brand_color AS project_brand_color,
       p.badge_visible AS project_badge_visible,
       p.archived_at AS project_archived_at,
       p.is_sample AS project_is_sample,
       w.id AS w_id,
       w.name AS w_name,
       w.slug AS w_slug,
       w.plan AS w_plan,
       w.brand_color AS w_brand_color,
       w.logo_url AS w_logo_url,
       w.dodo_customer_id AS w_dodo_customer_id,
       w.dodo_subscription_id AS w_dodo_subscription_id,
       w.dodo_product_id AS w_dodo_product_id,
       w.subscription_status AS w_subscription_status,
       w.current_period_end AS w_current_period_end,
       w.cancel_at_period_end AS w_cancel_at_period_end,
       w.past_due_ends_at AS w_past_due_ends_at,
       w.last_event_at AS w_last_event_at,
       w.created_at AS w_created_at
     FROM review_links rl
     JOIN projects p ON p.id = rl.project_id
     JOIN workspaces w ON w.id = p.workspace_id
     WHERE rl.token = ?
     LIMIT 1`,
    token,
  )
  if (!row) return null
  const now = Date.now()
  if (row.link_revoked_at !== null) return null
  if (row.link_expires_at !== null && row.link_expires_at <= now) return null
  if (row.project_archived_at !== null) return null

  const workspace: WorkspaceRow = {
    id: row.w_id,
    name: row.w_name,
    slug: row.w_slug,
    plan: row.w_plan,
    brand_color: row.w_brand_color,
    logo_url: row.w_logo_url,
    dodo_customer_id: row.w_dodo_customer_id,
    dodo_subscription_id: row.w_dodo_subscription_id,
    dodo_product_id: row.w_dodo_product_id,
    subscription_status: row.w_subscription_status,
    current_period_end: row.w_current_period_end,
    cancel_at_period_end: row.w_cancel_at_period_end,
    past_due_ends_at: row.w_past_due_ends_at,
    last_event_at: row.w_last_event_at,
    created_at: row.w_created_at,
  }
  const plan = effectivePlan(workspace, now)
  const limits = limitsForPlan(plan)
  // Strict paywall: every public review link (including sample links) requires
  // an active paid or self-hosted workspace.
  if (!limits.active) return null
  const brandColor = validColor(row.project_brand_color) ?? validColor(row.w_brand_color) ?? FALLBACK_BRAND_COLOR
  // The Free plan always keeps the badge. Paid plans follow the project setting.
  const badgeVisible = Boolean(row.project_badge_visible) || limits.badge

  return {
    linkId: row.link_id,
    projectId: row.project_id,
    passwordHash: row.link_password_hash ?? null,
    workspace,
    projectName: row.project_name,
    clientName: row.link_client_name?.trim() || 'there',
    brandColor,
    badgeVisible,
    screenshots: limits.screenshots,
    isSample: Boolean(row.project_is_sample),
    siteUrl: row.project_site_url,
    targetUrl: row.link_target_url,
  }
}

async function reviewPasswordGate(review: ReviewContext, request: Request): Promise<Response | null> {
  if (!review.passwordHash) return null
  const supplied = (request.headers.get(REVIEW_PASSWORD_HEADER) ?? '').slice(0, 200)
  if (!supplied) {
    return reviewError(401, 'password_required', 'This review link is password protected. Enter the password to continue.')
  }
  const matches = await verifyPassword(supplied, review.passwordHash).catch(() => false)
  if (!matches) {
    return reviewError(401, 'password_required', 'That password did not match. Try again.')
  }
  return null
}

function publicScreenshotUrl(token: string, key: string | null): string | null {
  if (!key) return null
  return '/api/v1/review/screenshot?token=' + encodeURIComponent(token) + '&key=' + encodeURIComponent(key)
}

type PublicNoteRow = {
  id: string
  ordinal: number
  type: string
  text: string
  status: string
  selector: string | null
  url: string | null
  viewport: string | null
  screenshot_key: string | null
  client_verification: string | null
  client_verified_at: number | null
  created_at: number
}

async function loadPublicNotes(projectId: string, token: string): Promise<PublicNote[]> {
  const rows = await dbAll<PublicNoteRow>(
    `SELECT id, ordinal, type, text, status, selector, url, viewport, screenshot_key, client_verification, client_verified_at, created_at
     FROM notes WHERE project_id = ? ORDER BY created_at ASC, ordinal ASC`,
    projectId,
  )
  const messages = await loadMessagesByNoteIds(rows.map((row) => row.id))
  return rows.map((row) => {
    const viewport = parseJson<{ width?: number; height?: number } | null>(row.viewport, null)
    return {
      id: row.id,
      ordinal: row.ordinal,
      type: row.type,
      text: row.text,
      status: row.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN',
      selector: row.selector ?? null,
      url: row.url ?? null,
      viewport:
        viewport && (typeof viewport.width === 'number' || typeof viewport.height === 'number')
          ? {
              ...(typeof viewport.width === 'number' ? { width: viewport.width } : {}),
              ...(typeof viewport.height === 'number' ? { height: viewport.height } : {}),
            }
          : null,
      screenshotUrl: publicScreenshotUrl(token, row.screenshot_key ?? null),
      createdAt: row.created_at,
      verification: {
        state:
          row.client_verification === 'fixed' || row.client_verification === 'still_broken'
            ? row.client_verification
            : null,
        verifiedAt: row.client_verified_at ?? null,
      },
      messages: messages.get(row.id) ?? [],
    }
  })
}

// The cached body is already serialized JSON; keep the same CORS/no-store
// headers the widget expects from reviewJson().
function reviewRawJson(raw: string, status = 200): Response {
  const headers = new Headers(REVIEW_CORS_HEADERS)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  headers.set('Cache-Control', 'no-store')
  return new Response(raw, { status, headers })
}

export async function handleGetReview(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowReviewRead(ip)) return reviewError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
    const token = (url.searchParams.get('token') ?? '').trim()
    // Entitlement/link validation must happen before any cached payload read so
    // refunded or churned workspaces cannot be served stale cached content.
    const review = await findReviewByToken(token)
    if (!review) return reviewError(404, 'invalid_review', 'This review link is no longer available.')
    const passwordGate = await reviewPasswordGate(review, request)
    if (passwordGate) return passwordGate
    const cached = await readCachedReviewPayload(token)
    if (cached !== null) return reviewRawJson(cached)
    const [notes, latestSignoff] = await Promise.all([
      loadPublicNotes(review.projectId, token),
      loadLatestSignoff(review.projectId, review.linkId),
    ])
    const body = JSON.stringify({
      review: {
        projectName: review.projectName,
        clientName: review.clientName,
        brandColor: review.brandColor,
        badgeVisible: review.badgeVisible,
        features: { screenshots: review.screenshots },
        signoff: latestSignoff ? serializeSignoff(latestSignoff) : null,
      },
      notes,
    })
    await writeCachedReviewPayload(token, body)
    return reviewRawJson(body)
  } catch (error) {
    if (error instanceof HttpError) return reviewError(error.status, error.code, error.message, error.extra)
    console.error('review_get_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return reviewError(500, 'internal_error', 'Could not load this review. Try again.')
  }
}

export function handleReviewOptions(): Response {
  return reviewPreflight()
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && Boolean(url.hostname)
  } catch {
    return false
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}

function jsonSize(value: unknown): number {
  try {
    return JSON.stringify(value)?.length ?? 0
  } catch {
    return Number.POSITIVE_INFINITY
  }
}

function optionalTrimmed(max: number) {
  return z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => (value ? value : null))
}

const plainObjectField = (maxChars: number, label: string) =>
  z
    .unknown()
    .refine((value) => isPlainObject(value), { message: `${label} must be a plain object.` })
    .refine((value) => jsonSize(value) <= maxChars, { message: `${label} is too large.` })
    .transform((value) => value as Record<string, unknown>)
    .nullish()
    .transform((value) => value ?? null)

const viewportSchema = z.object({
  width: z.number().finite().min(1, 'viewport.width is too small.').max(10000, 'viewport.width is too large.'),
  height: z.number().finite().min(1, 'viewport.height is too small.').max(10000, 'viewport.height is too large.'),
})

const reviewerSchema = z
  .object({
    name: optionalTrimmed(80),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(254)
      .nullish()
      .transform((value) => (value ? value : null))
      .refine((value) => value === null || EMAIL_RE.test(value), { message: 'reviewer.email is not a valid email.' }),
  })
  .nullish()
  .transform((value) => ({ name: value?.name ?? null, email: value?.email ?? null }))

const ingestNoteSchema = z.object({
  type: z.enum(['change', 'copy', 'bug', 'question']),
  text: z.string().trim().min(1, 'note.text is required.').max(2000, 'note.text is too long.'),
  selector: z.string().trim().min(1, 'note.selector is required.').max(240, 'note.selector is too long.'),
  selectorQuality: z.enum(['stable', 'semantic', 'path', 'fragile']),
  targetText: optionalTrimmed(300),
  targetHtml: optionalTrimmed(1600),
  targetRect: plainObjectField(2000, 'note.targetRect'),
  context: plainObjectField(8000, 'note.context'),
  screenshotKey: z.string().trim().max(320).nullish(),
})

const ingestSchema = z.object({
  token: z.string().trim().min(1).max(200),
  roundKey: z
    .string()
    .trim()
    .min(8, 'roundKey is too short.')
    .max(100, 'roundKey is too long.')
    .regex(ROUND_KEY_RE, 'roundKey has unsupported characters.'),
  reviewer: reviewerSchema,
  url: z
    .string()
    .trim()
    .min(1, 'url is required.')
    .max(2000, 'url is too long.')
    .refine((value) => isHttpUrl(value), { message: 'url must be a valid http(s) URL.' }),
  viewport: viewportSchema,
  userAgent: z
    .string()
    .trim()
    .max(400, 'userAgent is too long.')
    .nullish()
    .transform((value) => (value ? value : '')),
  notes: z.array(ingestNoteSchema).min(1, 'Add at least one note.').max(50, 'Send at most 50 notes per round.'),
})

const decisionSchema = z.object({
  token: z.string().trim().min(1).max(200),
  decision: z.enum(['approved', 'changes_requested']),
  reviewerName: optionalTrimmed(80),
  reviewerEmail: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .nullish()
    .transform((value) => (value ? value : null))
    .refine((value) => value === null || EMAIL_RE.test(value), { message: 'reviewerEmail is not a valid email.' }),
  comment: optionalTrimmed(2000),
})

const verificationSchema = z.object({
  token: z.string().trim().min(1).max(200),
  noteId: z.string().trim().min(1).max(100),
  state: z.enum(['fixed', 'still_broken']),
  reviewerName: optionalTrimmed(80),
  comment: optionalTrimmed(1000),
})

function scheduleClientLoopNotification(promise: Promise<void>, label: string): void {
  const guarded = promise.catch((error) => {
    console.error(label, { name: error instanceof Error ? error.name : 'unknown' })
  })
  try {
    waitUntil(guarded)
  } catch {
    // Outside a Worker request context; the promise is already running.
  }
}

export async function handleReviewDecision(request: Request): Promise<Response> {
  try {
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowReviewDecision(ip)) return reviewError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
    const raw = await readJson(request, 16 * 1024)
    const rawRecord = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
    const tokenValue = typeof rawRecord?.token === 'string' ? rawRecord.token.trim() : ''
    const review = await findReviewByToken(tokenValue)
    if (!review) return reviewError(404, 'invalid_review', 'This review link is no longer available.')
    const passwordGate = await reviewPasswordGate(review, request)
    if (passwordGate) return passwordGate
    const body = parseWith(decisionSchema, raw)
    const fallbackName = review.clientName && review.clientName !== 'there' ? review.clientName : null
    const result = await recordRoundSignoff({
      workspaceId: review.workspace.id,
      projectId: review.projectId,
      projectName: review.projectName,
      reviewLinkId: review.linkId,
      token: tokenValue,
      decision: body.decision,
      reviewerName: body.reviewerName ?? fallbackName,
      reviewerEmail: body.reviewerEmail,
      comment: body.comment,
      targetUrl: review.targetUrl || review.siteUrl,
      userAgent: request.headers.get('user-agent'),
    })
    scheduleClientLoopNotification(deliverSignoffNotification(result.receipt.id), 'client_signoff_notify_failed')
    void trackEvent(review.workspace.id, 'review.signoff', {
      projectId: review.projectId,
      decision: body.decision,
    })
    return reviewJson({ signoff: result.signoff }, 201)
  } catch (error) {
    if (error instanceof ClientLoopError) return reviewError(error.status, error.code, error.message)
    if (error instanceof HttpError) return reviewError(error.status, error.code, error.message, error.extra)
    console.error('review_decision_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return reviewError(500, 'internal_error', 'Could not save sign-off. Try again.')
  }
}

export async function handleReviewVerification(request: Request): Promise<Response> {
  try {
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowReviewDecision(ip)) return reviewError(429, 'rate_limited', 'Too many requests. Try again in a minute.')
    const raw = await readJson(request, 16 * 1024)
    const rawRecord = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
    const tokenValue = typeof rawRecord?.token === 'string' ? rawRecord.token.trim() : ''
    const review = await findReviewByToken(tokenValue)
    if (!review) return reviewError(404, 'invalid_review', 'This review link is no longer available.')
    const passwordGate = await reviewPasswordGate(review, request)
    if (passwordGate) return passwordGate
    const body = parseWith(verificationSchema, raw)
    const result = await recordNoteVerification({
      workspaceId: review.workspace.id,
      projectId: review.projectId,
      projectName: review.projectName,
      noteId: body.noteId,
      token: tokenValue,
      state: body.state,
      reviewerName: body.reviewerName,
      comment: body.comment,
    })
    scheduleClientLoopNotification(
      deliverVerificationNotification({
        workspaceId: review.workspace.id,
        projectId: review.projectId,
        noteId: result.noteId,
        ordinal: result.ordinal,
        noteText: result.noteText,
        state: result.state,
        reviewerName: body.reviewerName ?? null,
        comment: body.comment ?? null,
        verifiedAt: result.verifiedAt,
      }),
      'client_verification_notify_failed',
    )
    void trackEvent(review.workspace.id, 'note.verified', {
      projectId: review.projectId,
      state: body.state,
    })
    return reviewJson(
      {
        noteId: result.noteId,
        state: result.state,
        verifiedAt: result.verifiedAt,
        status: result.status,
      },
      201,
    )
  } catch (error) {
    if (error instanceof ClientLoopError) return reviewError(error.status, error.code, error.message)
    if (error instanceof HttpError) return reviewError(error.status, error.code, error.message, error.extra)
    console.error('review_verification_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return reviewError(500, 'internal_error', 'Could not save verification. Try again.')
  }
}

export async function handleReviewIngest(request: Request): Promise<Response> {
  try {
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowReviewIngest(ip)) return reviewError(429, 'rate_limited', 'Too many notes. Try again in a minute.')
    const raw = await readJson(request, MAX_INGEST_BYTES)
    const rawRecord = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
    const tokenValue = typeof rawRecord?.token === 'string' ? rawRecord.token.trim() : ''

    const review = await findReviewByToken(tokenValue)
    if (!review) return reviewError(404, 'invalid_review', 'This review link is no longer available.')
    const passwordGate = await reviewPasswordGate(review, request)
    if (passwordGate) return passwordGate

    const body = parseWith(ingestSchema, raw)

    // Idempotency: a retried round returns the existing round and notes.
    const existingRound = await dbFirst<{ id: string }>(
      'SELECT id FROM rounds WHERE project_id = ? AND client_key = ?',
      review.projectId,
      body.roundKey,
    )
    if (existingRound) {
      const existingNotes = await dbAll<{ id: string }>('SELECT id FROM notes WHERE round_id = ? ORDER BY ordinal ASC', existingRound.id)
      return reviewJson({ roundId: existingRound.id, noteIds: existingNotes.map((note) => note.id) }, 200)
    }

    const now = Date.now()
    const plan = effectivePlan(review.workspace, now)
    const limits = limitsForPlan(plan)
    if (!limits.active) {
      return reviewError(404, 'invalid_review', 'This review link is not available.')
    }
    if (limits.notesPerMonth !== null) {
      const usage = await getUsage(review.workspace.id, now)
      if (usage.notesThisMonth + body.notes.length > limits.notesPerMonth) {
        return reviewError(
          402,
          'plan_limit',
          `This workspace has reached its monthly note limit of ${limits.notesPerMonth}.`,
        )
      }
    }

    const roundId = randomId('rnd')
    const noteIds: string[] = []
    const statements: D1PreparedStatement[] = [
      env.DB.prepare(
        'INSERT INTO rounds (id, project_id, review_link_id, client_key, reviewer_name, reviewer_email, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      ).bind(roundId, review.projectId, review.linkId, body.roundKey, body.reviewer.name, body.reviewer.email, now),
    ]

    const viewportJson = JSON.stringify(body.viewport)
    const userAgent = body.userAgent || null
    body.notes.forEach((note, index) => {
      const noteId = randomId('note')
      noteIds.push(noteId)
      const screenshotKey = limits.screenshots
        ? validScreenshotKey(note.screenshotKey, review.workspace.id, review.projectId)
        : null
      statements.push(
        env.DB.prepare(
          `INSERT INTO notes (id, project_id, round_id, review_link_id, ordinal, type, text, status, url, selector, selector_quality, target_text, target_html, target_rect, viewport, user_agent, context_json, screenshot_key, created_at, resolved_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        ).bind(
          noteId,
          review.projectId,
          roundId,
          review.linkId,
          index + 1,
          note.type,
          note.text,
          body.url,
          note.selector,
          note.selectorQuality,
          note.targetText,
          note.targetHtml,
          note.targetRect ? JSON.stringify(note.targetRect) : null,
          viewportJson,
          userAgent,
          note.context ? JSON.stringify(note.context) : null,
          screenshotKey,
          now,
        ),
      )
    })

    try {
      await env.DB.batch(statements)
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        const raced = await dbFirst<{ id: string }>(
          'SELECT id FROM rounds WHERE project_id = ? AND client_key = ?',
          review.projectId,
          body.roundKey,
        )
        if (raced) {
          const ids = await dbAll<{ id: string }>('SELECT id FROM notes WHERE round_id = ? ORDER BY ordinal ASC', raced.id)
          return reviewJson({ roundId: raced.id, noteIds: ids.map((note) => note.id) }, 200)
        }
      }
      throw error
    }

    // Drop the cached review payload so the sender's immediate refresh (and
    // the studio inbox) sees the new notes instead of waiting out the TTL.
    await invalidateReviewCacheByToken(tokenValue)
    void trackEvent(review.workspace.id, 'note.created', {
      projectId: review.projectId,
      noteCount: body.notes.length,
    })

    // Delivery (Slack / Google Chat / email / Composio) is fanned out after the
    // response: a slow third-party webhook must not hold the widget request.
    // Per-integration failures are recorded on delivery rows; this catch only
    // guards unexpected failures outside that handling.
    const delivery = deliverRound(env, review.projectId, review.workspace.id, roundId).catch((error) => {
      console.error('review_delivery_failed', {
        roundId,
        name: error instanceof Error ? error.name : 'unknown',
      })
    })
    try {
      waitUntil(delivery)
    } catch (error) {
      // Should only happen outside a Worker request context; the promise is
      // already running and its rejection is handled above.
      console.error('review_delivery_schedule_failed', {
        roundId,
        name: error instanceof Error ? error.name : 'unknown',
      })
    }

    return reviewJson({ roundId, noteIds }, 201)
  } catch (error) {
    if (error instanceof HttpError) return reviewError(error.status, error.code, error.message, error.extra)
    console.error('review_ingest_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return reviewError(500, 'internal_error', 'Could not save feedback. Try again.')
  }
}

function redirectTo(location: string): Response {
  return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store' } })
}

export async function handleReviewRedirect(request: Request, token: string): Promise<Response> {
  const unavailableUrl = new URL('/review-unavailable', request.url).toString()
  try {
    if (!token || token.length > 200) return redirectTo(unavailableUrl)
    const row = await dbFirst<{
      link_id: string
      project_id: string
      workspace_id: string
      target_url: string | null
      site_url: string
      revoked_at: number | null
      expires_at: number | null
      is_sample: number
      w_plan: string
      w_subscription_status: string | null
      w_current_period_end: number | null
      w_cancel_at_period_end: number
      w_past_due_ends_at: number | null
    }>(
      `SELECT rl.id AS link_id, rl.project_id AS project_id, p.workspace_id AS workspace_id, rl.target_url, rl.revoked_at, rl.expires_at, p.site_url, p.is_sample,
              w.plan AS w_plan, w.subscription_status AS w_subscription_status,
              w.current_period_end AS w_current_period_end,
              w.cancel_at_period_end AS w_cancel_at_period_end,
              w.past_due_ends_at AS w_past_due_ends_at
       FROM review_links rl
       JOIN projects p ON p.id = rl.project_id
       JOIN workspaces w ON w.id = p.workspace_id
       WHERE rl.token = ? AND p.archived_at IS NULL
       LIMIT 1`,
      token,
    )
    if (!row || row.revoked_at !== null) return redirectTo(unavailableUrl)
    const now = Date.now()
    if (row.expires_at !== null && row.expires_at <= now) return redirectTo(unavailableUrl)
    const plan = effectivePlan(
      {
        plan: row.w_plan,
        subscription_status: row.w_subscription_status,
        current_period_end: row.w_current_period_end,
        cancel_at_period_end: row.w_cancel_at_period_end,
        past_due_ends_at: row.w_past_due_ends_at,
      },
      now,
    )
    if (!limitsForPlan(plan).active) return redirectTo(unavailableUrl)

    const target = row.target_url || row.site_url
    let targetUrl: URL
    try {
      targetUrl = new URL(target)
    } catch {
      return redirectTo(unavailableUrl)
    }
    if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') return redirectTo(unavailableUrl)
    targetUrl.searchParams.set('pinloom_review', token)
    try {
      await dbRun(
        'UPDATE review_links SET view_count = view_count + 1, first_viewed_at = COALESCE(first_viewed_at, ?), last_viewed_at = ? WHERE id = ?',
        now,
        now,
        row.link_id,
      )
    } catch (error) {
      console.warn('review_link_view_tracking_failed', {
        name: error instanceof Error ? error.name : 'unknown',
      })
    }
    void trackEvent(row.workspace_id, 'review_link.opened', {
      projectId: row.project_id,
    })
    return redirectTo(targetUrl.toString())
  } catch (error) {
    console.error('review_redirect_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return redirectTo(unavailableUrl)
  }
}

export async function handleReviewScreenshotUpload(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const token = (url.searchParams.get('token') ?? '').trim()
    const review = await findReviewByToken(token)
    if (!review) return reviewError(404, 'invalid_review', 'This review link is no longer available.')
    const passwordGate = await reviewPasswordGate(review, request)
    if (passwordGate) return passwordGate
    if (!review.screenshots) {
      return reviewError(402, 'plan_limit', 'Screenshots are available on the Pro plan. Your note can still be sent without one.')
    }
    if (!env.FILES) return reviewError(503, 'not_configured', 'Screenshot storage is not configured.')
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowScreenshotUpload(ip)) return reviewError(429, 'rate_limited', 'Too many screenshots. Try again in a minute.')
    const declared = declaredScreenshotType(request)
    if (!declared) return reviewError(415, 'unsupported_media_type', 'Upload a JPEG, PNG or WebP screenshot.')
    const contentLength = Number(request.headers.get('content-length') || 0)
    if (contentLength > MAX_SCREENSHOT_BYTES) return reviewError(413, 'too_large', 'Screenshot must be 2.5 MB or smaller.')
    const buffer = await request.arrayBuffer()
    if (buffer.byteLength === 0) return reviewError(400, 'empty_upload', 'Screenshot was empty.')
    if (buffer.byteLength > MAX_SCREENSHOT_BYTES) return reviewError(413, 'too_large', 'Screenshot must be 2.5 MB or smaller.')
    const bytes = new Uint8Array(buffer)
    const detected = detectScreenshotType(bytes)
    if (!detected || detected !== declared) return reviewError(415, 'invalid_image', 'Screenshot file type did not match.')

    const now = Date.now()
    const countRow = await dbFirst<{ count: number }>(
      'SELECT COUNT(*) AS count FROM notes WHERE project_id = ? AND screenshot_key IS NOT NULL AND created_at >= ?',
      review.projectId,
      now - DAY_MS,
    )
    if (Number(countRow?.count ?? 0) >= MAX_SCREENSHOTS_PER_PROJECT_DAY) {
      return reviewError(429, 'screenshot_limit', 'This project reached its daily screenshot limit.')
    }

    const key = `${screenshotPrefix(review.workspace.id, review.projectId)}${randomId('shot')}.${SCREENSHOT_EXT[detected]}`
    if (!SCREENSHOT_KEY_RE.test(key)) return reviewError(500, 'internal_error', 'Could not create a screenshot key.')
    await env.FILES.put(key, bytes, {
      httpMetadata: { contentType: detected, cacheControl: 'private, max-age=3600' },
      customMetadata: { projectId: review.projectId, workspaceId: review.workspace.id },
    })
    return reviewJson({ screenshotKey: key }, 201)
  } catch (error) {
    console.error('review_screenshot_upload_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return reviewError(500, 'internal_error', 'Could not save the screenshot. Your note can still be sent.')
  }
}

export async function handlePublicScreenshot(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url)
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowScreenshotRead(ip)) return reviewError(429, 'rate_limited', 'Too many screenshot requests. Try again in a minute.')
    const token = (url.searchParams.get('token') ?? '').trim()
    const key = (url.searchParams.get('key') ?? '').trim()
    const review = await findReviewByToken(token)
    if (!review || !env.FILES) return reviewError(404, 'not_found', 'Screenshot not found.')
    const passwordGate = await reviewPasswordGate(review, request)
    if (passwordGate) return passwordGate
    // validScreenshotKey already enforces the token-derived workspace/project
    // prefix, so no extra notes ownership lookup is needed here.
    const ownedKey = validScreenshotKey(key, review.workspace.id, review.projectId)
    if (!ownedKey) return reviewError(404, 'not_found', 'Screenshot not found.')
    const object = await env.FILES.get(ownedKey)
    if (!object) return reviewError(404, 'not_found', 'Screenshot not found.')
    const headers = new Headers(REVIEW_CORS_HEADERS)
    headers.set('Content-Type', object.httpMetadata?.contentType || 'image/jpeg')
    headers.set('Cache-Control', 'private, max-age=3600')
    return new Response(object.body, { status: 200, headers })
  } catch (error) {
    console.error('public_screenshot_failed', { name: error instanceof Error ? error.name : 'unknown' })
    return reviewError(500, 'internal_error', 'Could not load the screenshot.')
  }
}
