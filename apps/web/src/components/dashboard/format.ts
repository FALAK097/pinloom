import type { IntegrationKind, NoteType, ReviewLink, Timestamp } from '../../lib/dashboard-client'

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

function toDate(value: Timestamp): Date | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') {
    const ms = value < 1e12 ? value * 1000 : value
    const date = new Date(ms)
    return Number.isNaN(date.getTime()) ? null : date
  }
  const trimmed = value.trim()
  if (/^\d+$/.test(trimmed)) {
    const n = Number(trimmed)
    const date = new Date(n < 1e12 ? n * 1000 : n)
    return Number.isNaN(date.getTime()) ? null : date
  }
  const date = new Date(trimmed)
  return Number.isNaN(date.getTime()) ? null : date
}

const DATE_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const SHORT_DATE_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
const DATE_TIME_FMT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export function formatDate(value: Timestamp, fallback = 'Not set'): string {
  const date = toDate(value)
  return date ? DATE_FMT.format(date) : fallback
}

export function formatShortDate(value: Timestamp, fallback = ''): string {
  const date = toDate(value)
  if (!date) return fallback
  const now = new Date()
  if (date.getFullYear() === now.getFullYear()) return SHORT_DATE_FMT.format(date)
  return DATE_FMT.format(date)
}

export function formatDateTime(value: Timestamp, fallback = 'Unknown'): string {
  const date = toDate(value)
  return date ? DATE_TIME_FMT.format(date) : fallback
}

export function initials(name: string | null | undefined): string {
  const clean = (name ?? '').trim()
  if (!clean) return 'P'
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

export function normalizeNoteType(type: string | null | undefined): NoteType {
  const t = (type ?? '').toLowerCase()
  if (t === 'copy' || t === 'bug' || t === 'question' || t === 'change') return t
  return 'change'
}

export function notePin(note: { ordinal?: number | null; id: string }): string {
  if (typeof note.ordinal === 'number' && Number.isFinite(note.ordinal)) return `#${note.ordinal}`
  return `#${note.id.slice(0, 4)}`
}

export function prettyUrl(value: string | null | undefined): string {
  if (!value) return ''
  const trimmed = value.trim()
  try {
    const url = new URL(trimmed)
    const path = `${url.pathname}${url.search}`
    return `${url.host}${path === '/' ? '' : path}`
  } catch {
    return trimmed.replace(/^https?:\/\//, '').replace(/\/$/, '')
  }
}

export function isHttpUrl(value: string | null | undefined): value is string {
  return typeof value === 'string' && /^https?:\/\//i.test(value.trim())
}

export function viewportLabel(viewport: unknown): string {
  if (!viewport) return 'Unknown'
  if (typeof viewport === 'string') {
    const trimmed = viewport.trim()
    if (!trimmed) return 'Unknown'
    try {
      return viewportLabel(JSON.parse(trimmed))
    } catch {
      return trimmed
    }
  }
  if (typeof viewport === 'object' && viewport !== null) {
    const v = viewport as Record<string, unknown>
    const width = Number(v.width ?? v.w)
    const height = Number(v.height ?? v.h)
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return `${Math.round(width)} x ${Math.round(height)}`
    }
  }
  return 'Unknown'
}

export type ReviewLinkState = 'active' | 'expired' | 'revoked'

export function reviewLinkState(link: Pick<ReviewLink, 'revokedAt' | 'expiresAt'>): ReviewLinkState {
  if (link.revokedAt) return 'revoked'
  const expires = toDate(link.expiresAt)
  if (expires && expires.getTime() <= Date.now()) return 'expired'
  return 'active'
}

export function normalizeSiteUrl(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

export function validateSiteUrl(value: string): string | null {
  const normalized = normalizeSiteUrl(value)
  if (!normalized) return 'Enter your site URL.'
  try {
    const url = new URL(normalized)
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return 'Use a URL that starts with https://'
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return 'Use a full domain, like https://acme.com'
    return null
  } catch {
    return 'Use a full URL, like https://acme.com'
  }
}

export function validateEmail(value: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return 'Enter an email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) return 'Enter a valid email address.'
  return null
}

const PROJECT_TILE_COLORS = ['#ECFDF3', '#EFF8FF', '#F4F3FF', '#FFFAEB', '#FEF3F2', '#EAF8F2']

export function projectTileColor(project: { id: string; brandColor?: string | null }): string {
  if (project.brandColor && /^#[0-9a-f]{6}$/i.test(project.brandColor)) return project.brandColor
  if (project.brandColor && /^#[0-9a-f]{3}$/i.test(project.brandColor)) return project.brandColor
  let hash = 0
  for (let i = 0; i < project.id.length; i += 1) hash = (hash * 31 + project.id.charCodeAt(i)) % 997
  return PROJECT_TILE_COLORS[hash % PROJECT_TILE_COLORS.length]!
}

const INTEGRATION_LABELS: Record<IntegrationKind, string> = {
  email: 'Email',
  slack: 'Slack',
  google_chat: 'Google Chat',
  webhook: 'Webhook',
}

export function integrationLabel(kind: string): string {
  if (kind === 'email' || kind === 'slack' || kind === 'google_chat' || kind === 'webhook') {
    return INTEGRATION_LABELS[kind]
  }
  return kind
    .split(/[_\s-]+/)
    .map((part) => (part ? part[0]!.toUpperCase() + part.slice(1) : part))
    .join(' ')
}

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through to the legacy path
    }
  }
  if (typeof document === 'undefined') return false
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

export function subscriptionStatusLabel(status: string | null | undefined): string {
  const s = (status ?? '').toLowerCase()
  if (!s) return 'No active plan'
  if (s === 'lifetime') return 'Lifetime'
  if (s === 'refunded') return 'Refunded'
  if (s === 'active') return 'Active'
  if (s === 'trialing' || s === 'on_trial') return 'Trial'
  if (s === 'on_hold' || s === 'past_due' || s === 'paused') return 'Payment issue'
  if (s === 'cancelled' || s === 'canceled') return 'Cancelled'
  if (s === 'expired' || s === 'failed') return 'Expired'
  return s.replace(/[_-]+/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}
