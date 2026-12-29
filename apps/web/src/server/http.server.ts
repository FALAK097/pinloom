import type { ZodType } from 'zod'

const encoder = new TextEncoder()

export class HttpError extends Error {
  readonly status: number
  readonly code: string
  readonly extra?: Record<string, unknown>

  constructor(status: number, code: string, message: string, extra?: Record<string, unknown>) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    this.code = code
    this.extra = extra
  }
}

export function jsonResponse(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders)
  headers.set('Content-Type', 'application/json; charset=utf-8')
  if (!headers.has('Cache-Control')) headers.set('Cache-Control', 'no-store')
  return new Response(JSON.stringify(data), { status, headers })
}

export function errorResponse(status: number, code: string, message: string, extra?: Record<string, unknown>): Response {
  return jsonResponse({ error: code, message, ...(extra ?? {}) }, status)
}

export function toErrorResponse(error: unknown, fallbackMessage = 'Something went wrong. Try again.'): Response {
  if (error instanceof HttpError) {
    return errorResponse(error.status, error.code, error.message, error.extra)
  }
  console.error('Unhandled API error', {
    name: error instanceof Error ? error.name : 'unknown',
    message: error instanceof Error ? error.message : String(error),
  })
  return errorResponse(500, 'internal_error', fallbackMessage)
}

export async function readRawBody(request: Request, maxBytes: number): Promise<string> {
  const declared = Number(request.headers.get('content-length') || '0')
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new HttpError(413, 'payload_too_large', 'Request body is too large.')
  }
  let raw: string
  try {
    raw = await request.text()
  } catch {
    throw new HttpError(400, 'invalid_body', 'Could not read the request body.')
  }
  if (raw.length > maxBytes || encoder.encode(raw).byteLength > maxBytes) {
    throw new HttpError(413, 'payload_too_large', 'Request body is too large.')
  }
  return raw
}

export async function readJson(request: Request, maxBytes = 64 * 1024): Promise<unknown> {
  const raw = await readRawBody(request, maxBytes)
  if (!raw.trim()) throw new HttpError(400, 'invalid_json', 'Request body is required.')
  try {
    return JSON.parse(raw) as unknown
  } catch {
    throw new HttpError(400, 'invalid_json', 'Invalid JSON body.')
  }
}

export function parseWith<T>(schema: ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data)
  if (!result.success) {
    const issue = result.error.issues[0]
    const path = issue && issue.path.length > 0 ? `${issue.path.join('.')}: ` : ''
    throw new HttpError(400, 'invalid_request', `${path}${issue?.message ?? 'Invalid request.'}`)
  }
  return result.data
}

export function parseCookies(header: string | null): Record<string, string> {
  const cookies: Record<string, string> = {}
  if (!header) return cookies
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    const name = part.slice(0, index).trim()
    if (!name) continue
    let value = part.slice(index + 1).trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1)
    }
    try {
      cookies[name] = decodeURIComponent(value)
    } catch {
      cookies[name] = value
    }
  }
  return cookies
}

export type CookieOptions = {
  maxAge?: number
  expires?: Date
  httpOnly?: boolean
  sameSite?: 'Lax' | 'Strict' | 'None'
  secure?: boolean
  path?: string
}

export function serializeCookie(name: string, value: string, options: CookieOptions = {}): string {
  const parts = [`${name}=${encodeURIComponent(value)}`]
  parts.push(`Path=${options.path ?? '/'}`)
  if (typeof options.maxAge === 'number') parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`)
  if (options.expires) parts.push(`Expires=${options.expires.toUTCString()}`)
  if (options.httpOnly) parts.push('HttpOnly')
  parts.push(`SameSite=${options.sameSite ?? 'Lax'}`)
  if (options.secure) parts.push('Secure')
  return parts.join('; ')
}

export function isRequestSecure(request: Request, appUrl: string): boolean {
  if (appUrl.startsWith('https://')) return true
  try {
    return new URL(request.url).protocol === 'https:'
  } catch {
    return false
  }
}

export function allowedOriginsFor(request: Request, appUrl: string): string[] {
  const origins = new Set<string>()
  try {
    origins.add(new URL(request.url).origin)
  } catch {
    // ignore malformed request URL
  }
  try {
    origins.add(new URL(appUrl).origin)
  } catch {
    // ignore malformed APP_URL
  }
  return [...origins]
}

export function isSameOrigin(request: Request, appUrl: string, options?: { requireOrigin?: boolean }): boolean {
  const origin = request.headers.get('origin')
  if (!origin) return !options?.requireOrigin
  try {
    const normalized = new URL(origin).origin
    return allowedOriginsFor(request, appUrl).includes(normalized)
  } catch {
    return false
  }
}

export function createRateLimiter(windowMs: number, maxAttempts: number) {
  const attempts = new Map<string, { count: number; resetAt: number }>()
  return function allowAttempt(key: string, now: number = Date.now()): boolean {
    if (attempts.size > 5_000) {
      for (const [entryKey, entry] of attempts) {
        if (entry.resetAt <= now) attempts.delete(entryKey)
      }
      if (attempts.size > 5_000) attempts.clear()
    }
    const entry = attempts.get(key)
    if (!entry || entry.resetAt <= now) {
      attempts.set(key, { count: 1, resetAt: now + windowMs })
      return true
    }
    if (entry.count >= maxAttempts) return false
    entry.count += 1
    return true
  }
}

export const REVIEW_CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
}

export function reviewJson(data: unknown, status = 200): Response {
  return jsonResponse(data, status, REVIEW_CORS_HEADERS)
}

export function reviewError(status: number, code: string, message: string, extra?: Record<string, unknown>): Response {
  return reviewJson({ error: code, message, ...(extra ?? {}) }, status)
}

export function reviewPreflight(): Response {
  return new Response(null, { status: 204, headers: REVIEW_CORS_HEADERS })
}
