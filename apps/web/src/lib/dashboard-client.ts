// Typed client for the Pinloom studio dashboard API.
// Every helper talks to the contract paths with cookie credentials and
// throws an ApiError with a friendly message plus status and upgrade flags.

export type PlanId = 'none' | 'pro' | 'enterprise'
export type PaidPlanId = 'pro'
export type BillingInterval = 'lifetime' | 'monthly'
export type NoteStatus = 'OPEN' | 'RESOLVED'
export type NoteType = 'change' | 'copy' | 'bug' | 'question'
type MessageAuthorKind = 'client' | 'studio' | 'system'
export type IntegrationKind = 'email' | 'slack' | 'google_chat' | 'webhook'
export type Timestamp = string | number | null | undefined

type Subscription = {
  status?: string | null
  currentPeriodEnd?: Timestamp
  cancelAtPeriodEnd?: boolean | null
  firstPaidAt?: Timestamp
  lastPaymentAt?: Timestamp
  refundEligibleUntil?: Timestamp
}

type AuthMethods = { password: boolean; google: boolean }

export type Access = {
  active: boolean
  state: string
  reason: string | null
  wasPaid: boolean
}

export type Me = {
  isSelfHosted: boolean
  onboardingCompleted: boolean
  access: Access
  user: { id: string; name: string; email: string; emailVerified?: boolean; authMethods?: AuthMethods }
  workspace: { id: string; name: string; plan: PlanId; subscription: Subscription | null }
  workspaces?: WorkspaceSummary[]
  usage: { projects: number; notesThisMonth: number; integrations: number }
  limits: {
    active: boolean
    projects: number | null
    notesPerMonth: number | null
    integrations: number | null
    composio: boolean
    mcp: boolean
    badge: boolean
  }
}

export function isMeActive(me: Pick<Me, 'isSelfHosted' | 'access' | 'limits'>): boolean {
  return me.isSelfHosted || me.access.active || me.limits.active
}

export type ProjectSummary = {
  id: string
  name: string
  siteUrl: string
  publicKey: string
  badgeVisible: boolean
  brandColor: string | null
  isSample: boolean
  createdAt: Timestamp
  openNotes: number
  totalNotes: number
  reviewLinksCount: number
  verifiedFixed: number
  stillBroken: number
  pendingVerification: number
}

export type Signoff = {
  id: string
  decision: 'approved' | 'changes_requested'
  reviewerName: string | null
  comment: string | null
  targetUrl: string | null
  openNoteCount: number
  totalNoteCount: number
  resolvedNoteCount: number
  verifiedFixedCount: number
  device: string | null
  createdAt: Timestamp
}

export type VerificationSummary = {
  totalNotes: number
  openNotes: number
  resolvedNotes: number
  verifiedFixed: number
  stillBroken: number
  pendingVerification: number
}

export type InstallCheck = {
  ok: boolean
  code: string
  platform: string
  checkedUrl: string
  httpStatus: number | null
  hasScript: boolean
  hasKey: boolean
  keyMatches: boolean
  cspWarning: boolean
  message: string
  nextSteps: string[]
}

export type ReviewLink = {
  id: string
  label: string | null
  clientName: string | null
  url: string | null
  statusUrl: string | null
  token?: string | null
  expiresAt: Timestamp
  revokedAt: Timestamp
  createdAt: Timestamp
  passwordProtected: boolean
  viewCount: number
  firstViewedAt: Timestamp
  lastViewedAt: Timestamp
  openNotes: number
  totalNotes: number
}

export type RoundSnapshotDiff = {
  added: number
  removed: number
  resolved: number
  reopened: number
  verifiedFixed: number
  stillBroken: number
  addedNotes: Array<{ id: string; ordinal: number; text: string }>
  resolvedNotes: Array<{ id: string; ordinal: number; text: string }>
  reopenedNotes: Array<{ id: string; ordinal: number; text: string }>
}

export type RoundSnapshotSummary = {
  id: string
  version: number
  decision: string
  reviewerName: string | null
  createdAt: Timestamp
  noteCount: number
  diff: RoundSnapshotDiff
}

export type ProjectDetail = {
  project: ProjectSummary
  reviewLinks: ReviewLink[]
  usage: { notesThisMonth: number }
  signoff: Signoff | null
  verification: VerificationSummary
  roundHistory: RoundSnapshotSummary[]
}

export type Message = {
  id: string
  authorKind: MessageAuthorKind
  authorName: string | null
  body: string
  visibility: 'client' | 'internal'
  createdAt: Timestamp
}

export type Note = {
  id: string
  projectId: string
  projectName: string | null
  roundId: string | null
  reviewLinkId: string | null
  ordinal: number | null
  type: string
  text: string
  status: string
  url: string | null
  selector: string | null
  selectorQuality: string | null
  targetText: string | null
  targetHtml: string | null
  targetRect: unknown
  viewport: unknown
  userAgent: string | null
  context: unknown
  screenshotUrl: string | null
  clientName: string | null
  reviewLinkLabel: string | null
  createdAt: Timestamp
  resolvedAt: Timestamp
  dueAt: Timestamp
  clientVerification: 'fixed' | 'still_broken' | null
  clientVerifiedAt: Timestamp
  messages: Message[]
}

export type Integration = {
  id: string
  kind: string
  name: string | null
  enabled: boolean
  detail: string | null
  createdAt: Timestamp
}

export type IntegrationsResult = {
  integrations: Integration[]
  composio: unknown
}

export class ApiError extends Error {
  status: number
  code?: string
  upgrade: boolean

  constructor(message: string, status: number, code?: string, upgrade = false) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.upgrade = upgrade
  }
}

type ErrorPayload = {
  error?: unknown
  message?: unknown
  upgrade?: unknown
  code?: unknown
}

const STATUS_FALLBACKS: Record<number, string> = {
  0: 'We could not reach Pinloom. Check your connection and try again.',
  400: 'Please check the details and try again.',
  401: 'Please sign in again to continue.',
  402: 'You have reached your plan limit.',
  403: 'You do not have access to that.',
  404: 'We could not find that.',
  409: 'That already exists.',
  413: 'That input is too large.',
  429: 'Too many attempts. Try again in a minute.',
  500: 'Something went wrong on our side. Try again in a moment.',
  502: 'The service is having a moment. Try again shortly.',
  503: 'That service is not available right now.',
}

function fallbackMessage(status: number): string {
  return STATUS_FALLBACKS[status] ?? (status >= 500 ? STATUS_FALLBACKS[500] : 'Something went wrong. Try again.')
}

function redirectToLogin() {
  if (typeof window === 'undefined') return
  const path = window.location.pathname
  if (path === '/login' || path === '/signup') return
  window.location.assign('/login')
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
  skipAuthRedirect?: boolean
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, signal, skipAuthRedirect = false } = options

  let response: Response
  try {
    response = await fetch(path, {
      method,
      credentials: 'include',
      signal,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(fallbackMessage(0), 0, 'network_error')
  }

  const text = await response.text().catch(() => '')
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const data = (payload && typeof payload === 'object' ? payload : {}) as ErrorPayload
    const code = typeof data.error === 'string' ? data.error : typeof data.code === 'string' ? data.code : undefined
    const message =
      typeof data.message === 'string' && data.message.trim() ? data.message.trim() : fallbackMessage(response.status)
    const upgrade = data.upgrade === true || response.status === 402 || code === 'plan_limit'
    if (response.status === 401 && !skipAuthRedirect) redirectToLogin()
    throw new ApiError(message, response.status, code, upgrade)
  }

  return payload as T
}

// ---------------------------------------------------------------------------
// Normalizers. The API is the source of truth, but defaults keep the UI calm
// if a field is missing while the backend and frontend ship side by side.
// ---------------------------------------------------------------------------

export function normalizePlan(value: unknown): PlanId {
  const plan = typeof value === 'string' ? value.toLowerCase() : ''
  if (plan === 'enterprise') return 'enterprise'
  if (plan === 'pro' || plan === 'studio' || plan === 'agency') return 'pro'
  return 'none'
}

function asNumber(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : fallback
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) ? n : null
}

function normalizeMessage(raw: Partial<Message> | null | undefined, index: number): Message {
  const kind = raw?.authorKind === 'client' || raw?.authorKind === 'studio' || raw?.authorKind === 'system' ? raw.authorKind : 'system'
  return {
    id: asString(raw?.id, `message-${index}`),
    authorKind: kind,
    authorName: typeof raw?.authorName === 'string' && raw.authorName ? raw.authorName : null,
    body: asString(raw?.body),
    visibility: raw?.visibility === 'internal' ? 'internal' : 'client',
    createdAt: raw?.createdAt ?? null,
  }
}

function normalizeNote(raw: Partial<Note> | null | undefined): Note {
  const messages = Array.isArray(raw?.messages) ? raw!.messages.map((m, i) => normalizeMessage(m, i)) : []
  return {
    id: asString(raw?.id),
    projectId: asString(raw?.projectId),
    projectName: typeof raw?.projectName === 'string' && raw.projectName ? raw.projectName : null,
    roundId: raw?.roundId ?? null,
    reviewLinkId: raw?.reviewLinkId ?? null,
    ordinal: asNullableNumber(raw?.ordinal),
    type: asString(raw?.type, 'change').toLowerCase(),
    text: asString(raw?.text),
    status: asString(raw?.status, 'OPEN').toUpperCase() === 'RESOLVED' ? 'RESOLVED' : 'OPEN',
    url: typeof raw?.url === 'string' && raw.url ? raw.url : null,
    selector: typeof raw?.selector === 'string' && raw.selector ? raw.selector : null,
    selectorQuality: typeof raw?.selectorQuality === 'string' ? raw.selectorQuality : null,
    targetText: typeof raw?.targetText === 'string' && raw.targetText ? raw.targetText : null,
    targetHtml: typeof raw?.targetHtml === 'string' && raw.targetHtml ? raw.targetHtml : null,
    targetRect: raw?.targetRect ?? null,
    viewport: raw?.viewport ?? null,
    userAgent: typeof raw?.userAgent === 'string' && raw.userAgent ? raw.userAgent : null,
    context: raw?.context ?? null,
    screenshotUrl: typeof raw?.screenshotUrl === 'string' && raw.screenshotUrl ? raw.screenshotUrl : null,
    clientName: typeof raw?.clientName === 'string' && raw.clientName ? raw.clientName : null,
    reviewLinkLabel: typeof raw?.reviewLinkLabel === 'string' && raw.reviewLinkLabel ? raw.reviewLinkLabel : null,
    createdAt: raw?.createdAt ?? null,
    resolvedAt: raw?.resolvedAt ?? null,
    dueAt: raw?.dueAt ?? null,
    clientVerification:
      raw?.clientVerification === 'fixed' || raw?.clientVerification === 'still_broken'
        ? raw.clientVerification
        : null,
    clientVerifiedAt: raw?.clientVerifiedAt ?? null,
    messages,
  }
}

function normalizeProject(raw: Partial<ProjectSummary> | null | undefined): ProjectSummary {
  return {
    id: asString(raw?.id),
    name: asString(raw?.name, 'Untitled project'),
    siteUrl: asString(raw?.siteUrl),
    publicKey: asString(raw?.publicKey),
    badgeVisible: raw?.badgeVisible !== false,
    brandColor: typeof raw?.brandColor === 'string' && raw.brandColor ? raw.brandColor : null,
    isSample: raw?.isSample === true,
    createdAt: raw?.createdAt ?? null,
    openNotes: asNumber(raw?.openNotes),
    totalNotes: asNumber(raw?.totalNotes),
    reviewLinksCount: asNumber(raw?.reviewLinksCount),
    verifiedFixed: asNumber(raw?.verifiedFixed),
    stillBroken: asNumber(raw?.stillBroken),
    pendingVerification: asNumber(raw?.pendingVerification),
  }
}

function normalizeSignoff(raw: Partial<Signoff> | null | undefined): Signoff | null {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: asString(raw.id),
    decision: raw.decision === 'changes_requested' ? 'changes_requested' : 'approved',
    reviewerName: typeof raw.reviewerName === 'string' && raw.reviewerName ? raw.reviewerName : null,
    comment: typeof raw.comment === 'string' && raw.comment ? raw.comment : null,
    targetUrl: typeof raw.targetUrl === 'string' && raw.targetUrl ? raw.targetUrl : null,
    openNoteCount: asNumber(raw.openNoteCount),
    totalNoteCount: asNumber(raw.totalNoteCount),
    resolvedNoteCount: asNumber(raw.resolvedNoteCount),
    verifiedFixedCount: asNumber(raw.verifiedFixedCount),
    device: typeof raw.device === 'string' && raw.device ? raw.device : null,
    createdAt: raw.createdAt ?? null,
  }
}

function normalizeVerificationSummary(raw: Partial<VerificationSummary> | null | undefined): VerificationSummary {
  return {
    totalNotes: asNumber(raw?.totalNotes),
    openNotes: asNumber(raw?.openNotes),
    resolvedNotes: asNumber(raw?.resolvedNotes),
    verifiedFixed: asNumber(raw?.verifiedFixed),
    stillBroken: asNumber(raw?.stillBroken),
    pendingVerification: asNumber(raw?.pendingVerification),
  }
}

function normalizeSnapshotNoteList(raw: unknown): Array<{ id: string; ordinal: number; text: string }> {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: asString(item.id),
      ordinal: asNumber(item.ordinal),
      text: asString(item.text),
    }))
}

function normalizeRoundHistory(raw: unknown): RoundSnapshotSummary[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((item): item is Partial<RoundSnapshotSummary> => Boolean(item && typeof item === 'object'))
    .map((item) => {
      const diff = (item.diff ?? {}) as Partial<RoundSnapshotDiff>
      return {
        id: asString(item.id),
        version: asNumber(item.version, 1),
        decision: asString(item.decision, 'approved'),
        reviewerName: typeof item.reviewerName === 'string' && item.reviewerName ? item.reviewerName : null,
        createdAt: item.createdAt ?? null,
        noteCount: asNumber(item.noteCount),
        diff: {
          added: asNumber(diff.added),
          removed: asNumber(diff.removed),
          resolved: asNumber(diff.resolved),
          reopened: asNumber(diff.reopened),
          verifiedFixed: asNumber(diff.verifiedFixed),
          stillBroken: asNumber(diff.stillBroken),
          addedNotes: normalizeSnapshotNoteList(diff.addedNotes),
          resolvedNotes: normalizeSnapshotNoteList(diff.resolvedNotes),
          reopenedNotes: normalizeSnapshotNoteList(diff.reopenedNotes),
        },
      }
    })
}

function normalizeReviewLink(raw: Partial<ReviewLink> | null | undefined): ReviewLink {
  return {
    id: asString(raw?.id),
    label: typeof raw?.label === 'string' && raw.label ? raw.label : null,
    clientName: typeof raw?.clientName === 'string' && raw.clientName ? raw.clientName : null,
    url: typeof raw?.url === 'string' && raw.url ? raw.url : null,
    statusUrl: typeof raw?.statusUrl === 'string' && raw.statusUrl ? raw.statusUrl : null,
    token: typeof raw?.token === 'string' && raw.token ? raw.token : null,
    expiresAt: raw?.expiresAt ?? null,
    revokedAt: raw?.revokedAt ?? null,
    createdAt: raw?.createdAt ?? null,
    passwordProtected: raw?.passwordProtected === true,
    viewCount: asNumber(raw?.viewCount),
    firstViewedAt: raw?.firstViewedAt ?? null,
    lastViewedAt: raw?.lastViewedAt ?? null,
    openNotes: asNumber(raw?.openNotes),
    totalNotes: asNumber(raw?.totalNotes),
  }
}

function normalizeIntegration(raw: Partial<Integration> | null | undefined): Integration {
  return {
    id: asString(raw?.id),
    kind: asString(raw?.kind, 'email').toLowerCase(),
    name: typeof raw?.name === 'string' && raw.name ? raw.name : null,
    enabled: raw?.enabled !== false,
    detail: typeof raw?.detail === 'string' && raw.detail ? raw.detail : null,
    createdAt: raw?.createdAt ?? null,
  }
}

function unwrap<T extends { id?: unknown }>(raw: unknown, key: string): T {
  if (raw && typeof raw === 'object' && key in raw) {
    const inner = (raw as Record<string, unknown>)[key]
    if (inner && typeof inner === 'object') return inner as T
  }
  return raw as T
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

function normalizeAccess(
  raw: unknown,
  fallback: { active: boolean; plan: PlanId; subscription: Subscription | null },
): Access {
  const value = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null
  const status = (fallback.subscription?.status ?? '').toLowerCase()
  const hasPaid = Boolean(fallback.subscription?.firstPaidAt || fallback.subscription?.lastPaymentAt)
  const inferredState = fallback.active
    ? 'active'
    : status === 'past_due' || status === 'on_hold' || status === 'paused'
      ? 'past_due'
      : status === 'cancelled' ||
          status === 'canceled' ||
          status === 'expired' ||
          status === 'refunded' ||
          hasPaid
        ? 'churned'
        : 'never_paid'
  const state =
    typeof value?.state === 'string' && value.state.trim() ? value.state.trim() : inferredState
  const active = value?.active === true || fallback.active
  return {
    active,
    state,
    reason: typeof value?.reason === 'string' && value.reason.trim() ? value.reason.trim() : null,
    wasPaid:
      value?.wasPaid === true || hasPaid || state === 'churned' || state === 'past_due',
  }
}

export async function getMe(): Promise<Me | null> {
  try {
    const raw = await apiRequest<Record<string, unknown> | null>('/api/auth/me', { skipAuthRedirect: true })
    if (!raw || typeof raw !== 'object' || !raw.user || !raw.workspace) return null
    const user = raw.user as Record<string, unknown>
    const workspace = raw.workspace as Record<string, unknown>
    const usage = (raw.usage && typeof raw.usage === 'object' ? raw.usage : {}) as Record<string, unknown>
    const limits = (raw.limits && typeof raw.limits === 'object' ? raw.limits : {}) as Record<string, unknown>
    const subscription =
      workspace.subscription && typeof workspace.subscription === 'object'
        ? (workspace.subscription as Subscription)
        : null

    const rawAuthMethods =
      user.authMethods && typeof user.authMethods === 'object'
        ? (user.authMethods as Record<string, unknown>)
        : null
    const authMethods: AuthMethods | undefined = rawAuthMethods
      ? {
          password: rawAuthMethods.password !== false,
          google: rawAuthMethods.google === true,
        }
      : undefined

    const selfHosted = raw.isSelfHosted === true
    const plan = normalizePlan(workspace.plan)
    const fallbackActive =
      selfHosted || limits.active === true || plan === 'pro' || plan === 'enterprise'
    const access = normalizeAccess(raw.access, { active: fallbackActive, plan, subscription })

    return {
      isSelfHosted: selfHosted,
      onboardingCompleted: raw.onboardingCompleted === true,
      access,
      user: {
        id: asString(user.id),
        name: asString(user.name, 'Studio owner'),
        email: asString(user.email),
        emailVerified: user.emailVerified === true,
        ...(authMethods ? { authMethods } : {}),
      },
      workspace: {
        id: asString(workspace.id),
        name: asString(workspace.name, 'My studio'),
        plan,
        subscription,
      },
      usage: {
        projects: asNumber(usage.projects),
        notesThisMonth: asNumber(usage.notesThisMonth),
        integrations: asNumber(usage.integrations),
      },
      limits: {
        active: fallbackActive || access.active,
        projects: asNullableNumber(limits.projects),
        notesPerMonth: asNullableNumber(limits.notesPerMonth),
        integrations: asNullableNumber(limits.integrations),
        composio: limits.composio === true,
        mcp: limits.mcp === true,
        badge: limits.badge !== false,
      },
      workspaces: Array.isArray(raw.workspaces)
        ? raw.workspaces.map((item, index) => normalizeWorkspaceSummary(item, index))
        : [],
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export async function login(input: { email: string; password: string }): Promise<void> {
  await apiRequest('/api/auth/login', { method: 'POST', body: input, skipAuthRedirect: true })
}

export async function signup(input: {
  name: string
  email: string
  password: string
  inviteToken?: string
}): Promise<{ status: string; email: string; expiresInSeconds: number }> {
  return apiRequest('/api/auth/signup', { method: 'POST', body: input, skipAuthRedirect: true })
}

export async function verifyOtp(input: {
  email: string
  code: string
  purpose: 'signup_verify' | 'login_otp'
  inviteToken?: string
}): Promise<{ verified: boolean; inviteApplied?: boolean; isSelfHosted?: boolean; workspace?: { plan?: string } }> {
  return apiRequest('/api/auth/verify-otp', { method: 'POST', body: input, skipAuthRedirect: true })
}

export async function resendOtp(input: {
  email: string
  purpose?: 'signup_verify' | 'login_otp'
}): Promise<{ ok: boolean; cooldownSeconds?: number }> {
  return apiRequest('/api/auth/resend-otp', { method: 'POST', body: input, skipAuthRedirect: true })
}

export async function requestLoginOtp(email: string): Promise<{ ok: boolean; message?: string }> {
  return apiRequest('/api/auth/otp/request', { method: 'POST', body: { email }, skipAuthRedirect: true })
}

export async function forgotPassword(email: string): Promise<{ ok: boolean; message?: string }> {
  return apiRequest('/api/auth/forgot-password', { method: 'POST', body: { email }, skipAuthRedirect: true })
}

export async function resetPassword(input: {
  email: string
  code: string
  password: string
}): Promise<{ ok: boolean }> {
  return apiRequest('/api/auth/reset-password', { method: 'POST', body: input, skipAuthRedirect: true })
}

export async function syncBilling(): Promise<{ synced: boolean }> {
  return apiRequest('/api/billing/sync', { method: 'POST' })
}

export async function submitEnterpriseContact(input: {
  name: string
  email: string
  company: string
  teamSize: '1-5' | '6-20' | '21-50' | '50+'
  message: string
}): Promise<{ ok: boolean }> {
  return apiRequest('/api/contact/enterprise', { method: 'POST', body: input, skipAuthRedirect: true })
}

export async function logout(): Promise<void> {
  await apiRequest('/api/auth/logout', { method: 'POST', skipAuthRedirect: true })
}

// ---------------------------------------------------------------------------
// Account settings + audit
// ---------------------------------------------------------------------------

export type AuditEvent = {
  id: string
  action: string
  summary: string
  actorName: string | null
  actorEmail: string | null
  targetType: string | null
  targetId: string | null
  createdAt: Timestamp
}

export async function updateProfile(input: { name: string }): Promise<{ id: string; name: string; email: string }> {
  const data = await apiRequest<{ user?: { id?: unknown; name?: unknown; email?: unknown } }>('/api/app/profile', {
    method: 'PATCH',
    body: input,
  })
  const user = data?.user
  return {
    id: asString(user?.id),
    name: asString(user?.name, input.name),
    email: asString(user?.email),
  }
}

export async function updateWorkspace(input: { name: string }): Promise<{ id: string; name: string }> {
  const data = await apiRequest<{ workspace?: { id?: unknown; name?: unknown } }>('/api/app/workspace', {
    method: 'PATCH',
    body: input,
  })
  const workspace = data?.workspace
  return {
    id: asString(workspace?.id),
    name: asString(workspace?.name, input.name),
  }
}

export async function listAuditEvents(
  options: { category?: string; before?: number; limit?: number } = {},
): Promise<{ events: AuditEvent[]; hasMore: boolean }> {
  const qs = new URLSearchParams()
  if (options.category) qs.set('category', options.category)
  if (options.before) qs.set('before', String(options.before))
  qs.set('limit', String(options.limit ?? 50))
  const data = await apiRequest<{ events?: Array<Partial<AuditEvent>>; hasMore?: boolean }>(`/api/app/audit?${qs}`)
  if (!Array.isArray(data?.events)) return { events: [], hasMore: false }
  const events = data.events.map((raw, index) => ({
    id: asString(raw?.id, `event-${index}`),
    action: asString(raw?.action, 'event'),
    summary: asString(raw?.summary, 'Workspace activity'),
    actorName: typeof raw?.actorName === 'string' && raw.actorName ? raw.actorName : null,
    actorEmail: typeof raw?.actorEmail === 'string' && raw.actorEmail ? raw.actorEmail : null,
    targetType: typeof raw?.targetType === 'string' && raw.targetType ? raw.targetType : null,
    targetId: typeof raw?.targetId === 'string' && raw.targetId ? raw.targetId : null,
    createdAt: raw?.createdAt ?? null,
  }))
  return { events, hasMore: Boolean(data.hasMore) }
}

// ---------------------------------------------------------------------------
// Onboarding (post-signup, before paywall)
// ---------------------------------------------------------------------------

export type OnboardingStep = 'questions' | 'workspace' | 'agent' | 'plan' | 'done'
export type OnboardingRole = 'studio' | 'freelancer' | 'agency' | 'developer' | 'other'
export type OnboardingFocus = 'client_reviews' | 'staging_qa' | 'design_handoff' | 'site_maintenance'
export type OnboardingReferralSource =
  | 'google'
  | 'ai_assistant'
  | 'friend_colleague'
  | 'x_twitter'
  | 'linkedin'
  | 'newsletter_blog'
  | 'product_hunt'
  | 'other'
export type OnboardingPlanInterval = 'lifetime' | 'monthly'

export type OnboardingData = {
  step: OnboardingStep
  role: OnboardingRole | null
  focus: OnboardingFocus | null
  referralSource: OnboardingReferralSource | null
  referralDetail: string | null
  firstSiteUrl: string | null
  planInterval: OnboardingPlanInterval | null
  completedAt: Timestamp
}

export type OnboardingResponse = {
  onboarding: OnboardingData
  workspaceName: string
  access: Access | null
  hasAgentKey: boolean
}

export type SaveOnboardingInput = {
  step?: OnboardingStep
  role?: OnboardingRole | null
  focus?: OnboardingFocus | null
  referralSource?: OnboardingReferralSource | null
  referralDetail?: string | null
  workspaceName?: string
  firstSiteUrl?: string | null
  planInterval?: OnboardingPlanInterval | null
}

export type CompleteOnboardingResult = {
  ok: boolean
  projectId?: string
  onboarding: OnboardingData
  workspaceName: string
}

const ONBOARDING_STEPS: OnboardingStep[] = ['questions', 'workspace', 'agent', 'plan', 'done']

function isOnboardingStep(value: unknown): value is OnboardingStep {
  return typeof value === 'string' && ONBOARDING_STEPS.includes(value as OnboardingStep)
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function normalizeOnboarding(raw: Partial<OnboardingData> | null | undefined): OnboardingData {
  const completedAt = raw?.completedAt ?? null
  const step = isOnboardingStep(raw?.step) ? raw.step : completedAt ? 'done' : 'questions'
  return {
    step,
    role: nullableString(raw?.role) as OnboardingRole | null,
    focus: nullableString(raw?.focus) as OnboardingFocus | null,
    referralSource: nullableString(raw?.referralSource) as OnboardingReferralSource | null,
    referralDetail: nullableString(raw?.referralDetail),
    firstSiteUrl: nullableString(raw?.firstSiteUrl),
    planInterval:
      raw?.planInterval === 'lifetime' || raw?.planInterval === 'monthly' ? raw.planInterval : null,
    completedAt,
  }
}

function normalizeOnboardingResponse(data: {
  onboarding?: Partial<OnboardingData>
  workspaceName?: unknown
  access?: unknown
  hasAgentKey?: unknown
}): OnboardingResponse {
  return {
    onboarding: normalizeOnboarding(data?.onboarding),
    workspaceName: asString(data?.workspaceName),
    access:
      data?.access && typeof data.access === 'object'
        ? normalizeAccess(data.access, { active: false, plan: 'none', subscription: null })
        : null,
    hasAgentKey: data?.hasAgentKey === true,
  }
}

export async function getOnboarding(): Promise<OnboardingResponse> {
  const data = await apiRequest<{
    onboarding?: Partial<OnboardingData>
    workspaceName?: unknown
    access?: unknown
    hasAgentKey?: unknown
  }>('/api/onboarding')
  return normalizeOnboardingResponse(data ?? {})
}

export async function saveOnboarding(input: SaveOnboardingInput): Promise<OnboardingResponse> {
  const data = await apiRequest<{
    onboarding?: Partial<OnboardingData>
    workspaceName?: unknown
    access?: unknown
    hasAgentKey?: unknown
  }>('/api/onboarding', {
    method: 'PATCH',
    body: input,
  })
  return normalizeOnboardingResponse(data ?? {})
}

export async function completeOnboarding(): Promise<CompleteOnboardingResult> {
  const data = await apiRequest<{
    ok?: unknown
    projectId?: unknown
    onboarding?: Partial<OnboardingData>
    workspaceName?: unknown
  }>('/api/onboarding/complete', { method: 'POST' })
  const projectId = typeof data?.projectId === 'string' && data.projectId ? data.projectId : undefined
  return {
    ok: data?.ok !== false,
    ...(projectId ? { projectId } : {}),
    onboarding: normalizeOnboarding(data?.onboarding),
    workspaceName: asString(data?.workspaceName),
  }
}

// ---------------------------------------------------------------------------
// Projects
// ---------------------------------------------------------------------------

export async function listProjects(): Promise<ProjectSummary[]> {
  const data = await apiRequest<{ projects?: Partial<ProjectSummary>[] }>('/api/app/projects')
  return Array.isArray(data?.projects) ? data.projects.map(normalizeProject) : []
}

export async function createProject(input: { name: string; siteUrl: string }): Promise<ProjectSummary> {
  const data = await apiRequest<unknown>('/api/app/projects', { method: 'POST', body: input })
  return normalizeProject(unwrap<Partial<ProjectSummary>>(data, 'project'))
}

export async function claimSampleProject(): Promise<{ project: ProjectSummary; reviewLinks: ReviewLink[] }> {
  const data = await apiRequest<{ project?: Partial<ProjectSummary>; reviewLinks?: Partial<ReviewLink>[] }>(
    '/api/app/sample',
    { method: 'POST' },
  )
  return {
    project: normalizeProject(data?.project),
    reviewLinks: Array.isArray(data?.reviewLinks) ? data.reviewLinks.map(normalizeReviewLink) : [],
  }
}

export async function checkProjectInstall(id: string): Promise<InstallCheck> {
  const data = await apiRequest<{ check?: Partial<InstallCheck> }>(
    `/api/app/projects/${encodeURIComponent(id)}/check-install`,
    { method: 'POST' },
  )
  const raw = data?.check ?? {}
  return {
    ok: raw.ok === true,
    code: asString(raw.code, 'script_missing'),
    platform: asString(raw.platform, 'custom'),
    checkedUrl: asString(raw.checkedUrl),
    httpStatus: asNullableNumber(raw.httpStatus),
    hasScript: raw.hasScript === true,
    hasKey: raw.hasKey === true,
    keyMatches: raw.keyMatches === true,
    cspWarning: raw.cspWarning === true,
    message: asString(raw.message, 'Could not check installation.'),
    nextSteps: Array.isArray(raw.nextSteps) ? raw.nextSteps.filter((step): step is string => typeof step === 'string') : [],
  }
}

export async function getProject(id: string): Promise<ProjectDetail> {
  const data = await apiRequest<{
    project?: Partial<ProjectSummary>
    reviewLinks?: Partial<ReviewLink>[]
    usage?: { notesThisMonth?: number }
    signoff?: Partial<Signoff> | null
    verification?: Partial<VerificationSummary> | null
    roundHistory?: unknown
  }>(`/api/app/projects/${encodeURIComponent(id)}`)
  return {
    project: normalizeProject(data?.project),
    reviewLinks: Array.isArray(data?.reviewLinks) ? data.reviewLinks.map(normalizeReviewLink) : [],
    usage: { notesThisMonth: asNumber(data?.usage?.notesThisMonth) },
    signoff: normalizeSignoff(data?.signoff),
    verification: normalizeVerificationSummary(data?.verification),
    roundHistory: normalizeRoundHistory(data?.roundHistory),
  }
}

export async function importProjectNotes(
  projectId: string,
  input: { format: 'csv' | 'markdown'; content: string; reviewLinkId?: string; reviewerName?: string },
): Promise<{ imported: number; roundId: string; noteIds: string[] }> {
  const data = await apiRequest<{ imported?: number; roundId?: string; noteIds?: string[] }>(
    `/api/app/projects/${encodeURIComponent(projectId)}/import`,
    { method: 'POST', body: input },
  )
  return {
    imported: asNumber(data?.imported),
    roundId: asString(data?.roundId),
    noteIds: Array.isArray(data?.noteIds) ? data.noteIds.filter((id): id is string => typeof id === 'string') : [],
  }
}

export async function updateProject(
  id: string,
  patch: { name?: string; siteUrl?: string; allowedOrigins?: string[]; badgeVisible?: boolean; brandColor?: string },
): Promise<ProjectSummary> {
  const data = await apiRequest<unknown>(`/api/app/projects/${encodeURIComponent(id)}`, { method: 'PATCH', body: patch })
  return normalizeProject(unwrap<Partial<ProjectSummary>>(data, 'project'))
}

export async function deleteProject(id: string): Promise<void> {
  await apiRequest(`/api/app/projects/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------------------
// Review links
// ---------------------------------------------------------------------------

export async function createReviewLink(
  projectId: string,
  input: { label?: string; clientName?: string; targetUrl?: string; expiresInDays?: number; password?: string },
): Promise<ReviewLink> {
  const data = await apiRequest<unknown>(`/api/app/projects/${encodeURIComponent(projectId)}/review-links`, {
    method: 'POST',
    body: input,
  })
  return normalizeReviewLink(unwrap<Partial<ReviewLink>>(data, 'reviewLink'))
}

export async function revokeReviewLink(id: string): Promise<void> {
  await apiRequest(`/api/app/review-links/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export async function listNotes(params: {
  status?: 'open' | 'resolved' | 'all'
  projectId?: string
  limit?: number
  signal?: AbortSignal
}): Promise<Note[]> {
  const query = new URLSearchParams()
  if (params.status) query.set('status', params.status)
  if (params.projectId) query.set('projectId', params.projectId)
  if (params.limit) query.set('limit', String(params.limit))
  const suffix = query.toString() ? `?${query.toString()}` : ''
  const data = await apiRequest<{ notes?: Partial<Note>[] }>(`/api/app/notes${suffix}`, { signal: params.signal })
  return Array.isArray(data?.notes) ? data.notes.map(normalizeNote) : []
}

export async function updateNote(id: string, status: NoteStatus): Promise<Note> {
  const data = await apiRequest<unknown>(`/api/app/notes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status },
  })
  return normalizeNote(unwrap<Partial<Note>>(data, 'note'))
}

export async function updateNoteDueDate(id: string, dueAt: number | null): Promise<Note> {
  const data = await apiRequest<unknown>(`/api/app/notes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { dueAt },
  })
  return normalizeNote(unwrap<Partial<Note>>(data, 'note'))
}

export async function addNoteMessage(
  id: string,
  body: string,
  visibility: 'client' | 'internal' = 'client',
): Promise<Message> {
  const data = await apiRequest<unknown>(`/api/app/notes/${encodeURIComponent(id)}/messages`, {
    method: 'POST',
    body: { body, visibility },
  })
  const raw = unwrap<Partial<Message>>(data, 'message')
  return normalizeMessage(raw, 0)
}

// ---------------------------------------------------------------------------
// Integrations
// ---------------------------------------------------------------------------

export async function listIntegrations(): Promise<IntegrationsResult> {
  const data = await apiRequest<{ integrations?: Partial<Integration>[]; composio?: unknown }>('/api/app/integrations')
  return {
    integrations: Array.isArray(data?.integrations) ? data.integrations.map(normalizeIntegration) : [],
    composio: data?.composio ?? null,
  }
}

export async function createIntegration(input: {
  kind: IntegrationKind
  webhookUrl?: string
  email?: string
  signingSecret?: string
}): Promise<Integration> {
  const data = await apiRequest<unknown>('/api/app/integrations', { method: 'POST', body: input })
  return normalizeIntegration(unwrap<Partial<Integration>>(data, 'integration'))
}

export async function deleteIntegration(id: string): Promise<void> {
  await apiRequest(`/api/app/integrations/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function testIntegration(id: string): Promise<{ ok: boolean; error?: string }> {
  const data = await apiRequest<{ ok?: boolean; error?: string }>(`/api/app/integrations/${encodeURIComponent(id)}/test`, {
    method: 'POST',
  })
  return { ok: data?.ok === true, error: typeof data?.error === 'string' ? data.error : undefined }
}

// ---------------------------------------------------------------------------
// Billing
// ---------------------------------------------------------------------------

export async function createCheckout(
  plan: PaidPlanId = 'pro',
  interval: BillingInterval = 'lifetime',
  returnTo?: 'onboarding',
): Promise<{ checkoutUrl: string }> {
  const data = await apiRequest<{ checkoutUrl?: string; url?: string }>('/api/checkout', {
    method: 'POST',
    body: { plan, interval, ...(returnTo ? { returnTo } : {}) },
  })
  const checkoutUrl = data?.checkoutUrl || data?.url
  if (!checkoutUrl) throw new ApiError('Checkout did not return a link. Try again in a moment.', 502)
  return { checkoutUrl }
}

export async function createPortal(): Promise<{ portalUrl: string }> {
  const data = await apiRequest<{ portalUrl?: string; url?: string }>('/api/billing/portal', { method: 'POST' })
  const portalUrl = data?.portalUrl || data?.url
  if (!portalUrl) throw new ApiError('The billing portal did not return a link. Try again in a moment.', 502)
  return { portalUrl }
}

export async function notifyCheckoutAbandoned(): Promise<void> {
  await apiRequest('/api/billing/abandon', { method: 'POST', skipAuthRedirect: true })
}

// ---------------------------------------------------------------------------
// Small shared helpers
// ---------------------------------------------------------------------------

export function oauthErrorMessage(code?: string): string | null {
  switch (code) {
    case 'not_configured':
      return 'Google sign-in is not configured on this server yet. Use your email and password below.'
    case 'cancelled':
      return 'Google sign-in was cancelled or access was denied. Try again or continue with email.'
    case 'expired':
      return 'That Google sign-in attempt expired. Please try again.'
    case 'unverified_email':
      return 'Your Google account email must be verified before signing in.'
    case 'failed':
      return 'We could not complete Google sign-in. Please try again.'
    default:
      return null
  }
}

export function errorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}

// ---------------------------------------------------------------------------
// Agent access (API tokens + remote MCP). Added for the agent-access workstream.
// ---------------------------------------------------------------------------

export type ApiToken = {
  id: string
  name: string
  prefix: string
  lastUsedAt: Timestamp
  createdAt: Timestamp
}

export type CreatedApiToken = {
  id: string
  name: string
  prefix: string
  createdAt: Timestamp
  rawToken: string
}

function normalizeApiToken(raw: Partial<ApiToken> | null | undefined): ApiToken {
  return {
    id: asString(raw?.id),
    name: asString(raw?.name, 'API token'),
    prefix: asString(raw?.prefix, 'plm_'),
    lastUsedAt: raw?.lastUsedAt ?? null,
    createdAt: raw?.createdAt ?? null,
  }
}

export async function listTokens(): Promise<ApiToken[]> {
  const data = await apiRequest<{ tokens?: Partial<ApiToken>[] }>('/api/app/tokens')
  return Array.isArray(data?.tokens) ? data.tokens.map(normalizeApiToken) : []
}

export async function createToken(name: string): Promise<CreatedApiToken> {
  const data = await apiRequest<{
    token?: { id?: unknown; name?: unknown; prefix?: unknown; createdAt?: unknown; rawToken?: unknown }
  }>('/api/app/tokens', { method: 'POST', body: { name } })
  const token = data?.token
  if (!token || typeof token.rawToken !== 'string' || !token.rawToken) {
    throw new ApiError('The token was created but its secret was not returned. Revoke it and try again.', 502)
  }
  return {
    id: asString(token.id),
    name: asString(token.name, name),
    prefix: asString(token.prefix, token.rawToken.slice(0, 8)),
    createdAt: (token.createdAt as Timestamp) ?? null,
    rawToken: token.rawToken,
  }
}

export async function deleteToken(id: string): Promise<void> {
  await apiRequest(`/api/app/tokens/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

// ---------------------------------------------------------------------------
// Team + workspace invites (team workstream)
// ---------------------------------------------------------------------------

type TeamRole = 'OWNER' | 'ADMIN' | 'MEMBER'
export type InviteRole = 'ADMIN' | 'MEMBER'
type InviteStatus = 'pending' | 'expired' | 'accepted' | 'revoked'

type WorkspaceSummary = {
  id: string
  name: string
  plan: PlanId
  role: string
}

export type TeamMember = {
  id: string
  userId: string
  name: string
  email: string
  role: TeamRole
  joinedAt: Timestamp
  isYou: boolean
}

export type TeamInvite = {
  id: string
  email: string
  role: InviteRole
  status: InviteStatus
  createdAt: Timestamp
  expiresAt: Timestamp
  inviteUrl: string | null
  emailSent?: boolean
}

export type TeamData = {
  members: TeamMember[]
  invites: TeamInvite[]
  canManage: boolean
  role: TeamRole
  plan: PlanId
  limits: { team?: boolean }
}

type PublicInvite = {
  workspaceName: string
  email: string
  role: InviteRole
  inviterName: string | null
  expired: boolean
  accepted: boolean
  revoked: boolean
  expiresAt: Timestamp
}

export type InviteInfo = {
  invite: PublicInvite
  requiresAuth: boolean
  signedInEmail: string | null
}

function normalizeTeamRole(value: unknown): TeamRole {
  const role = asString(value).toUpperCase()
  if (role === 'OWNER' || role === 'ADMIN') return role
  return 'MEMBER'
}

function normalizeInviteRole(value: unknown): InviteRole {
  return asString(value).toUpperCase() === 'ADMIN' ? 'ADMIN' : 'MEMBER'
}

function normalizeWorkspaceSummary(raw: unknown, index = 0): WorkspaceSummary {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    id: asString(value.id, `workspace-${index}`),
    name: asString(value.name, 'Workspace'),
    plan: normalizePlan(value.plan),
    role: normalizeTeamRole(value.role),
  }
}

function normalizeTeamMember(raw: Partial<TeamMember> | null | undefined, index: number): TeamMember {
  const id = asString(raw?.id) || asString(raw?.userId) || `member-${index}`
  const userId = asString(raw?.userId) || id
  return {
    id,
    userId,
    name: asString(raw?.name, 'Teammate'),
    email: asString(raw?.email),
    role: normalizeTeamRole(raw?.role),
    joinedAt: raw?.joinedAt ?? null,
    isYou: raw?.isYou === true,
  }
}

function normalizeInviteStatus(value: unknown): InviteStatus {
  return value === 'expired' || value === 'accepted' || value === 'revoked' ? value : 'pending'
}

function normalizeTeamInvite(raw: Partial<TeamInvite> | null | undefined, index: number): TeamInvite {
  return {
    id: asString(raw?.id, `invite-${index}`),
    email: asString(raw?.email),
    role: normalizeInviteRole(raw?.role),
    status: normalizeInviteStatus(raw?.status),
    createdAt: raw?.createdAt ?? null,
    expiresAt: raw?.expiresAt ?? null,
    inviteUrl: typeof raw?.inviteUrl === 'string' && raw.inviteUrl ? raw.inviteUrl : null,
    emailSent: typeof raw?.emailSent === 'boolean' ? raw.emailSent : undefined,
  }
}

export async function listTeam(): Promise<TeamData> {
  const data = await apiRequest<{
    members?: Partial<TeamMember>[]
    invites?: Partial<TeamInvite>[]
    canManage?: boolean
    role?: string
    plan?: string
    limits?: Record<string, unknown>
  }>('/api/app/team')
  return {
    members: Array.isArray(data?.members) ? data.members.map((item, index) => normalizeTeamMember(item, index)) : [],
    invites: Array.isArray(data?.invites) ? data.invites.map((item, index) => normalizeTeamInvite(item, index)) : [],
    canManage: data?.canManage === true,
    role: normalizeTeamRole(data?.role),
    plan: normalizePlan(data?.plan),
    limits: { team: data?.limits?.team === true },
  }
}

export async function inviteTeamMember(input: { email: string; role: InviteRole }): Promise<TeamInvite> {
  const data = await apiRequest<unknown>('/api/app/team/invite', { method: 'POST', body: input })
  return normalizeTeamInvite(unwrap<Partial<TeamInvite>>(data, 'invite'), 0)
}

export async function revokeTeamInvite(id: string): Promise<void> {
  await apiRequest(`/api/app/team/invites/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function updateTeamMemberRole(id: string, role: InviteRole): Promise<TeamMember> {
  const data = await apiRequest<unknown>(`/api/app/team/members/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { role },
  })
  return normalizeTeamMember(unwrap<Partial<TeamMember>>(data, 'member'), 0)
}

export async function removeTeamMember(id: string): Promise<void> {
  await apiRequest(`/api/app/team/members/${encodeURIComponent(id)}`, { method: 'DELETE' })
}

export async function getInvite(token: string): Promise<InviteInfo | null> {
  try {
    const data = await apiRequest<{
      invite?: Partial<PublicInvite> & { expiresAt?: Timestamp }
      requiresAuth?: boolean
      signedInEmail?: string | null
    }>(`/api/invites/${encodeURIComponent(token)}`, { skipAuthRedirect: true })
    const raw = data?.invite
    if (!raw || typeof raw !== 'object') return null
    return {
      invite: {
        workspaceName: asString(raw.workspaceName, 'a team'),
        email: asString(raw.email),
        role: normalizeInviteRole(raw.role),
        inviterName: typeof raw.inviterName === 'string' && raw.inviterName ? raw.inviterName : null,
        expired: raw.expired === true,
        accepted: raw.accepted === true,
        revoked: raw.revoked === true,
        expiresAt: raw.expiresAt ?? null,
      },
      requiresAuth: data?.requiresAuth !== false,
      signedInEmail: typeof data?.signedInEmail === 'string' && data.signedInEmail ? data.signedInEmail : null,
    }
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null
    throw error
  }
}

export async function acceptInvite(token: string): Promise<{ workspaceId: string; workspaceName?: string; role?: InviteRole }> {
  const data = await apiRequest<{ workspaceId?: string; workspaceName?: string; role?: string }>(
    `/api/invites/${encodeURIComponent(token)}/accept`,
    { method: 'POST', skipAuthRedirect: true },
  )
  const workspaceId = asString(data?.workspaceId)
  if (!workspaceId) throw new ApiError('The invite was accepted but no workspace came back. Open your dashboard.', 502)
  return {
    workspaceId,
    workspaceName: typeof data?.workspaceName === 'string' ? data.workspaceName : undefined,
    role: typeof data?.role === 'string' ? normalizeInviteRole(data.role) : undefined,
  }
}

export async function switchWorkspace(workspaceId: string): Promise<Me> {
  await apiRequest('/api/auth/workspace', { method: 'POST', body: { workspaceId } })
  const me = await getMe()
  if (!me) throw new ApiError('We could not switch workspaces. Sign in again and retry.', 401)
  return me
}
