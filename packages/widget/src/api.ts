import type { NoteMessage, NoteType, PublicNote, ReviewData, ReviewInfo, SendPayload, SendResult } from './types'
import { NOTE_TYPES } from './types'

export const DEFAULT_API = 'https://pinloom.morrowoodstudio.dev'

const SESSION_TOKEN = 'pinloom_review'
const SESSION_NAME = 'pinloom_reviewer_name'
const SESSION_PASSWORD = 'pinloom_review_password'
const PASSWORD_HEADER = 'X-Pinloom-Review-Password'
const TIMEOUT_MS = 15000

// In-memory fallback for browsers or hosts where sessionStorage is blocked.
let memoryPassword = ''

export function debug(...args: unknown[]): void {
  try {
    if (typeof console !== 'undefined' && typeof console.debug === 'function') console.debug('[pinloom]', ...args)
  } catch {
    /* console can be unavailable or frozen on some hosts */
  }
}

export function normalizeOrigin(raw: string | null | undefined): string {
  if (!raw) return ''
  try {
    const url = new URL(raw, location.href)
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.origin
  } catch {
    /* invalid URL */
  }
  return ''
}

function readSession(key: string): string {
  try {
    return window.sessionStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function writeSession(key: string, value: string): void {
  try {
    window.sessionStorage.setItem(key, value)
  } catch {
    /* storage blocked, keep going with in-memory token */
  }
}

function removeSession(key: string): void {
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

/** Token order: URL query, saved session, explicit init option, window global. URL tokens are persisted for the tab. */
export function resolveToken(optToken?: string): string {
  let fromUrl = ''
  try {
    fromUrl = (new URL(location.href).searchParams.get('pinloom_review') || '').trim()
  } catch {
    /* ignore */
  }
  if (fromUrl) {
    writeSession(SESSION_TOKEN, fromUrl)
    return fromUrl
  }
  const stored = readSession(SESSION_TOKEN).trim()
  if (stored) return stored
  const opt = (optToken || '').trim()
  if (opt) return opt
  const globalToken = (window as unknown as { PINLOOM_REVIEW_TOKEN?: unknown }).PINLOOM_REVIEW_TOKEN
  if (typeof globalToken === 'string' && globalToken.trim()) return globalToken.trim()
  return ''
}

export function readReviewerName(): string {
  return readSession(SESSION_NAME).slice(0, 80)
}

export function writeReviewerName(name: string): void {
  const clean = name.slice(0, 80)
  if (clean) writeSession(SESSION_NAME, clean)
  else removeSession(SESSION_NAME)
}

/** Password-protected review links. Stored per-tab in sessionStorage, never in the URL or logs. */
export function readReviewPassword(): string {
  try {
    return window.sessionStorage.getItem(SESSION_PASSWORD) || ''
  } catch {
    return memoryPassword
  }
}

export function writeReviewPassword(value: string): void {
  const clean = (value || '').slice(0, 200)
  memoryPassword = clean
  try {
    if (clean) window.sessionStorage.setItem(SESSION_PASSWORD, clean)
    else window.sessionStorage.removeItem(SESSION_PASSWORD)
  } catch {
    /* storage blocked, keep the in-memory fallback */
  }
}

function reviewHeaders(password?: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = { ...extra }
  if (password) headers[PASSWORD_HEADER] = password
  return headers
}

export function pageUrl(): string {
  try {
    const url = new URL(location.href)
    url.searchParams.delete('pinloom_review')
    return url.toString()
  } catch {
    return location.href.split(/[?#]/)[0] || location.href
  }
}

export function newRoundKey(): string {
  try {
    const c = window.crypto as (Crypto & { randomUUID?: () => string }) | undefined
    if (c && typeof c.randomUUID === 'function') return c.randomUUID()
    if (c && typeof c.getRandomValues === 'function') {
      const bytes = new Uint8Array(16)
      c.getRandomValues(bytes)
      let out = 'r-'
      for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, '0')
      return out
    }
  } catch {
    /* fall through to Math.random */
  }
  return 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12)
}

async function request(url: string, init: RequestInit): Promise<Response> {
  let ctrl: AbortController | null = null
  let timer = 0
  try {
    if (typeof AbortController !== 'undefined') {
      ctrl = new AbortController()
      timer = window.setTimeout(() => {
        try {
          ctrl?.abort()
        } catch {
          /* ignore */
        }
      }, TIMEOUT_MS)
    }
    return await fetch(url, {
      ...init,
      credentials: 'omit',
      mode: 'cors',
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined,
    })
  } finally {
    if (timer) window.clearTimeout(timer)
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {}
}

function asString(value: unknown, max: number): string {
  if (typeof value === 'string') return value.slice(0, max)
  if (typeof value === 'number' && isFinite(value)) return String(value).slice(0, max)
  return ''
}

function isNoteType(value: unknown): value is NoteType {
  return typeof value === 'string' && (NOTE_TYPES as readonly string[]).indexOf(value) !== -1
}

function timeValue(value: string): number {
  if (!value) return 0
  const numeric = Number(value)
  if (isFinite(numeric)) return numeric
  const parsed = Date.parse(value)
  return isFinite(parsed) ? parsed : 0
}

/** Backend timestamps may be epoch milliseconds or ISO strings. Newest first, then higher ordinal first. */
export function sortNotesNewestFirst(notes: PublicNote[]): PublicNote[] {
  return notes.slice().sort((a, b) => timeValue(b.createdAt) - timeValue(a.createdAt) || b.ordinal - a.ordinal)
}

function sanitizeReview(raw: unknown): ReviewData | null {
  const data = asRecord(raw)
  if (!data.review || typeof data.review !== 'object') return null
  const r = asRecord(data.review)
  const features = asRecord(r.features)
  const review: ReviewInfo = {
    projectName: asString(r.projectName, 120) || 'this project',
    clientName: asString(r.clientName, 120),
    brandColor: asString(r.brandColor, 32),
    badgeVisible: r.badgeVisible === true,
    features: { screenshots: features.screenshots === true },
  }
  const list = Array.isArray(data.notes) ? data.notes : []
  const notes: PublicNote[] = []
  for (const item of list.slice(0, 300)) {
    const n = asRecord(item)
    const messages: NoteMessage[] = []
    const rawMessages = Array.isArray(n.messages) ? n.messages : []
    for (const item2 of rawMessages.slice(0, 30)) {
      const m = asRecord(item2)
      const body = asString(m.body, 4000)
      if (!body) continue
      messages.push({
        authorKind: asString(m.authorKind, 20),
        authorName: asString(m.authorName, 80),
        body,
        createdAt: asString(m.createdAt, 40),
      })
    }
    const url = asString(n.url, 2000)
    const rawVp = asRecord(n.viewport)
    const vp = {
      ...(typeof rawVp.width === 'number' && isFinite(rawVp.width) && rawVp.width > 0 ? { width: Math.round(rawVp.width) } : {}),
      ...(typeof rawVp.height === 'number' && isFinite(rawVp.height) && rawVp.height > 0 ? { height: Math.round(rawVp.height) } : {}),
    }
    notes.push({
      id: asString(n.id, 80) || 'n-' + notes.length,
      ordinal: typeof n.ordinal === 'number' && isFinite(n.ordinal) ? n.ordinal : notes.length + 1,
      type: isNoteType(n.type) ? n.type : 'change',
      text: asString(n.text, 4000),
      status: n.status === 'RESOLVED' ? 'RESOLVED' : 'OPEN',
      selector: asString(n.selector, 400),
      ...(url ? { url } : {}),
      viewport: vp.width || vp.height ? vp : null,
      createdAt: asString(n.createdAt, 40),
      messages,
    })
  }
  return { review, notes: sortNotesNewestFirst(notes) }
}

export type ReviewFetchResult =
  | { status: 'ok'; data: ReviewData }
  | { status: 'password' }
  | { status: 'hidden' }
  | { status: 'error' }

/** Callers stay invisible for hidden/error, and show the password gate for password. */
export async function fetchReview(apiBase: string, token: string, password?: string): Promise<ReviewFetchResult> {
  try {
    const res = await request(apiBase + '/api/v1/review?token=' + encodeURIComponent(token), {
      method: 'GET',
      headers: reviewHeaders(password),
    })
    if (res.status === 401) {
      let code = ''
      try {
        code = asString(asRecord(await res.json()).error, 60)
      } catch {
        code = ''
      }
      if (code === 'password_required') return { status: 'password' }
      debug('review lookup unauthorized')
      return { status: 'hidden' }
    }
    if (!res.ok) {
      debug('review lookup failed', res.status)
      return res.status === 404 ? { status: 'hidden' } : { status: 'error' }
    }
    let body: unknown = null
    try {
      body = await res.json()
    } catch {
      body = null
    }
    const data = sanitizeReview(body)
    if (!data) {
      debug('review response was not in the expected shape')
      return { status: 'hidden' }
    }
    return { status: 'ok', data }
  } catch (err) {
    debug('review lookup error', err)
    return { status: 'error' }
  }
}

export async function sendNotes(apiBase: string, payload: SendPayload, password?: string): Promise<SendResult> {
  try {
    const res = await request(apiBase + '/api/v1/review/notes', {
      method: 'POST',
      headers: reviewHeaders(password, { 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    })
    if (res.ok) {
      let data: Record<string, unknown> = {}
      try {
        data = asRecord(await res.json())
      } catch {
        data = {}
      }
      const ids = Array.isArray(data.noteIds) ? data.noteIds.map((v) => asString(v, 80)).filter(Boolean) : []
      return { ok: true, status: res.status, noteIds: ids, roundId: asString(data.roundId, 80) }
    }
    if (res.status === 402) return { ok: false, status: 402, error: 'limit' }
    if (res.status === 401 || res.status === 403 || res.status === 404) return { ok: false, status: res.status, error: 'invalid' }
    debug('send failed', res.status)
    return { ok: false, status: res.status, error: 'server' }
  } catch (err) {
    debug('send error', err)
    return { ok: false, status: 0, error: 'network' }
  }
}




export async function requestScreenshot(apiBase: string, token: string, password?: string): Promise<string | null> {
  try {
    const w = window as unknown as { __pinloomScreenshot?: (base: string, token: string, password?: string) => Promise<string | null> }
    if (!w.__pinloomScreenshot) {
      await new Promise<void>((ok, fail) => {
        const s = document.createElement('script')
        s.src = apiBase + '/widget-capture.js'
        s.async = true
        s.onload = () => ok()
        s.onerror = () => fail(new Error('capture'))
        document.head.appendChild(s)
      })
    }
    return w.__pinloomScreenshot ? await w.__pinloomScreenshot(apiBase, token, password) : null
  } catch (err) {
    debug('capture error', err)
    return null
  }
}
