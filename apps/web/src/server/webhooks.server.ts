const WEBHOOK_TIMEOUT_MS = 10_000
const MAX_URL_LENGTH = 2048

const encoder = new TextEncoder()

function bytesToHex(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

/**
 * Signs `<timestamp>.<body>` with HMAC-SHA256 and returns the lowercase hex digest.
 * Callers can verify by recomputing HMAC(secret, `${timestamp}.${rawBody}`) and checking
 * it against the value after the `sha256=` prefix in `X-Pinloom-Signature`.
 */
export async function signWebhookPayload(secret: string, timestamp: number, body: string): Promise<string> {
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(`${timestamp}.${body}`))
  return bytesToHex(new Uint8Array(signature))
}

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if (!host) return true
  if (host === 'localhost' || host.endsWith('.localhost')) return true
  if (host === '::1' || host === '::' || host === '0:0:0:0:0:0:0:1') return true
  // IPv6 unique-local / link-local literals.
  if (host.startsWith('fe80:') || host.startsWith('fc') || host.startsWith('fd')) {
    if (host.includes(':')) return true
  }
  if (host === '0.0.0.0' || host === '127.0.0.1' || host === '169.254.169.254') return true
  if (host.startsWith('127.') || host.startsWith('10.') || host.startsWith('192.168.') || host.startsWith('169.254.')) return true
  const private172 = /^172\.(\d{1,3})\./
  const match = private172.exec(host)
  if (match) {
    const second = Number(match[1])
    if (second >= 16 && second <= 31) return true
  }
  return false
}

/**
 * Validates an outbound webhook target. Only public https:// URLs are accepted.
 * Returns the normalized URL string, or null when the target is invalid or blocked.
 */
export function validateWebhookTargetUrl(raw: string): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > MAX_URL_LENGTH) return null
  let parsed: URL
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:') return null
  if (!parsed.hostname) return null
  if (parsed.username || parsed.password) return null
  if (isBlockedHost(parsed.hostname)) return null
  return parsed.toString()
}

export type WebhookSendResult = {
  ok: boolean
  status?: number
  errorCode?: string
}

/**
 * POSTs a JSON payload to a validated webhook target with Pinloom signature headers.
 * Never throws: network failures, timeouts, and non-2xx responses return structured results.
 */
export async function sendSignedWebhook(
  url: string,
  payload: unknown,
  secret: string,
  event: string,
): Promise<WebhookSendResult> {
  const target = validateWebhookTargetUrl(url)
  if (!target) return { ok: false, errorCode: 'invalid_integration' }
  if (!secret) return { ok: false, errorCode: 'invalid_integration' }

  const rawBody = JSON.stringify(payload)
  const timestamp = Math.floor(Date.now() / 1000)
  let signature: string
  try {
    signature = await signWebhookPayload(secret, timestamp, rawBody)
  } catch {
    return { ok: false, errorCode: 'sign_failed' }
  }

  try {
    const response = await fetch(target, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Pinloom-Webhooks/1.0',
        'X-Pinloom-Event': event,
        'X-Pinloom-Timestamp': String(timestamp),
        'X-Pinloom-Signature': `sha256=${signature}`,
      },
      body: rawBody,
      redirect: 'manual',
      signal: AbortSignal.timeout(WEBHOOK_TIMEOUT_MS),
    })
    // Drain the body so the connection can be reused; ignore read errors.
    await response.text().catch(() => '')
    if (!response.ok) {
      return { ok: false, status: response.status, errorCode: `http_${response.status}` }
    }
    return { ok: true, status: response.status }
  } catch (error) {
    const name = error instanceof Error ? error.name : ''
    if (name === 'TimeoutError' || name === 'AbortError') {
      return { ok: false, errorCode: 'timeout' }
    }
    return { ok: false, errorCode: 'network_error' }
  }
}
