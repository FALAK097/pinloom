import { sendComposioGmail } from './composio.server'
import {
  base64ToBytes,
  bytesToBase64Url,
  hmacSha256Base64Url,
  randomId,
  timingSafeEqualStrings,
} from './crypto.server'
import {
  DEFAULT_EMAIL_FROM,
  DEFAULT_EMAIL_FROM_NAME,
  env,
  getAppUrl,
  isSelfHosted,
  type AppEnv,
} from './env.server'

const utf8Encoder = new TextEncoder()
const utf8Decoder = new TextDecoder()

type EmailProvider = 'cloudflare' | 'resend' | 'composio' | 'console'

export type EmailTransportMode = 'cloudflare' | 'resend' | 'dev'

export type PlatformEmailInput = {
  to: string
  subject: string
  html: string
  text: string
  template: string
  userId?: string | null
  workspaceId?: string | null
  idempotencyKey?: string | null
  replyTo?: string
  headers?: Record<string, string>
  allowComposioFallback?: boolean
}

export type PlatformEmailResult = {
  ok: boolean
  skipped?: boolean
  provider?: EmailProvider
  providerRef?: string | null
  error?: string
}

function cleanSubject(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim().slice(0, 200)
}

function isLocalAppUrl(api: Pick<AppEnv, 'APP_URL'>): boolean {
  const url = getAppUrl(api)
  return url.startsWith('http://localhost') || url.startsWith('http://127.0.0.1')
}

function getSenderConfig(api: Pick<AppEnv, 'EMAIL_FROM' | 'EMAIL_FROM_NAME'>) {
  const email = api.EMAIL_FROM?.trim() || DEFAULT_EMAIL_FROM
  const name = api.EMAIL_FROM_NAME?.trim() || DEFAULT_EMAIL_FROM_NAME
  return { email, name }
}

export function emailTransportStatus(api: Pick<AppEnv, 'EMAIL' | 'RESEND_API_KEY' | 'EMAIL_FROM' | 'APP_URL'> = env): EmailTransportMode {
  if (api.EMAIL && typeof api.EMAIL.send === 'function' && !isLocalAppUrl(api)) {
    return 'cloudflare'
  }
  if (api.RESEND_API_KEY?.trim() && api.EMAIL_FROM?.trim()) {
    return 'resend'
  }
  if (api.EMAIL && typeof api.EMAIL.send === 'function') {
    return 'cloudflare'
  }
  return 'dev'
}

async function logEmailRow(
  api: Pick<AppEnv, 'DB'>,
  entry: {
    userId?: string | null
    workspaceId?: string | null
    email: string
    template: string
    idempotencyKey?: string | null
    status: 'SENT' | 'FAILED' | 'SKIPPED'
    provider?: EmailProvider | null
    providerRef?: string | null
    errorMessage?: string | null
  },
): Promise<void> {
  try {
    await api.DB.prepare(
      `INSERT INTO email_logs (id, user_id, workspace_id, email, template, idempotency_key, status, provider, provider_ref, error_message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(idempotency_key) DO NOTHING`,
    )
      .bind(
        randomId('eml'),
        entry.userId ?? null,
        entry.workspaceId ?? null,
        entry.email.toLowerCase().slice(0, 254),
        entry.template.slice(0, 80),
        entry.idempotencyKey ?? null,
        entry.status,
        entry.provider ?? null,
        entry.providerRef ? entry.providerRef.slice(0, 200) : null,
        entry.errorMessage ? entry.errorMessage.slice(0, 300) : null,
        Date.now(),
      )
      .run()
  } catch (error) {
    console.warn('email_log_write_failed', {
      template: entry.template,
      name: error instanceof Error ? error.name : 'unknown',
    })
  }
}

export async function sendPlatformEmail(
  api: AppEnv,
  input: PlatformEmailInput,
): Promise<PlatformEmailResult> {
  const to = input.to.trim().toLowerCase()
  const subject = cleanSubject(input.subject)
  if (!to || !subject) return { ok: false, error: 'invalid_email_input' }

  if (input.idempotencyKey) {
    try {
      const existing = await api.DB.prepare(
        "SELECT id, status FROM email_logs WHERE idempotency_key = ? LIMIT 1",
      )
        .bind(input.idempotencyKey)
        .first<{ id: string; status: string }>()
      if (existing && existing.status === 'SENT') {
        return { ok: true, skipped: true }
      }
    } catch {
      // Proceed if idempotency read fails transiently.
    }
  }

  const sender = getSenderConfig(api)
  const replyTo = input.replyTo?.trim() || 'hello@morrowoodstudio.dev'
  const localDev = isLocalAppUrl(api)

  let lastError: string | null = null

  // 1. Primary transport: Cloudflare Email Service Workers binding
  if (api.EMAIL && typeof api.EMAIL.send === 'function' && !localDev) {
    try {
      const result = await api.EMAIL.send({
        from: { email: sender.email, name: sender.name },
        to,
        replyTo: { email: replyTo, name: 'Pinloom Support' },
        subject,
        html: input.html,
        text: input.text,
        ...(input.headers ? { headers: input.headers } : {}),
      })
      const providerRef =
        result && typeof result === 'object' && typeof result.messageId === 'string'
          ? result.messageId
          : null
      await logEmailRow(api, {
        userId: input.userId,
        workspaceId: input.workspaceId,
        email: to,
        template: input.template,
        idempotencyKey: input.idempotencyKey,
        status: 'SENT',
        provider: 'cloudflare',
        providerRef,
      })
      return { ok: true, provider: 'cloudflare', providerRef }
    } catch (error) {
      lastError = error instanceof Error ? `${error.name}: ${error.message}` : 'cloudflare_send_failed'
      console.warn('cf_email_send_failed', { template: input.template, error: lastError.slice(0, 200) })
    }
  }

  // 2. Secondary transport: Resend REST API (ideal for self-hosters without CF Email Service)
  const resendKey = api.RESEND_API_KEY?.trim()
  if (resendKey && api.EMAIL_FROM?.trim()) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${resendKey}`,
        },
        body: JSON.stringify({
          from: `${sender.name} <${sender.email}>`,
          to: [to],
          reply_to: replyTo,
          subject,
          html: input.html,
          text: input.text,
          ...(input.headers ? { headers: input.headers } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      })
      const payload = (await response.json().catch(() => null)) as { id?: unknown } | null
      if (response.ok) {
        const providerRef = typeof payload?.id === 'string' ? payload.id : null
        await logEmailRow(api, {
          userId: input.userId,
          workspaceId: input.workspaceId,
          email: to,
          template: input.template,
          idempotencyKey: input.idempotencyKey,
          status: 'SENT',
          provider: 'resend',
          providerRef,
        })
        return { ok: true, provider: 'resend', providerRef }
      }
      lastError = `resend_http_${response.status}`
    } catch (error) {
      lastError = error instanceof Error ? error.message : 'resend_network_error'
    }
  }

  // 3. Optional workspace fallback: Composio Gmail (for workspace feedback digests & invites only)
  if (input.allowComposioFallback && input.workspaceId) {
    try {
      const composio = await sendComposioGmail(api, input.workspaceId, {
        to,
        subject,
        text: input.text,
      })
      if (composio.ok) {
        await logEmailRow(api, {
          userId: input.userId,
          workspaceId: input.workspaceId,
          email: to,
          template: input.template,
          idempotencyKey: input.idempotencyKey,
          status: 'SENT',
          provider: 'composio',
          providerRef: composio.ref ?? 'composio_gmail',
        })
        return { ok: true, provider: 'composio', providerRef: composio.ref ?? 'composio_gmail' }
      }
      if (composio.error && composio.error !== 'gmail_not_connected') {
        lastError = composio.error
      }
    } catch {
      // Fall through to dev console or failure log.
    }
  }

  // 4. Console fallback for local dev and self-hosted instances with no email
  // provider configured (for example the native install with no RESEND_API_KEY).
  // OTP codes are included in the subject line so `pinloom logs` shows them.
  if (localDev || (isSelfHosted(api) && emailTransportStatus(api) === 'dev')) {
    console.info('[pinloom-dev-email]', JSON.stringify({ to, template: input.template, subject }))
    await logEmailRow(api, {
      userId: input.userId,
      workspaceId: input.workspaceId,
      email: to,
      template: input.template,
      idempotencyKey: input.idempotencyKey,
      status: 'SENT',
      provider: 'console',
      providerRef: `dev_${randomId('msg')}`,
    })
    return { ok: true, provider: 'console', providerRef: null }
  }

  await logEmailRow(api, {
    userId: input.userId,
    workspaceId: input.workspaceId,
    email: to,
    template: input.template,
    idempotencyKey: input.idempotencyKey,
    status: 'FAILED',
    provider: null,
    errorMessage: lastError ?? 'email_not_configured',
  })
  return { ok: false, error: lastError ?? 'email_not_configured' }
}

// ---------------------------------------------------------------------------
// Signed one-click unsubscribe tokens (HMAC-SHA256)
// ---------------------------------------------------------------------------

function unsubscribeSecret(api: AppEnv = env): string {
  return (
    api.UNSUBSCRIBE_SECRET?.trim() ||
    api.GOOGLE_CLIENT_SECRET?.trim() ||
    api.DODO_PAYMENTS_WEBHOOK_KEY?.trim() ||
    'pinloom-unsubscribe-fallback-key'
  )
}

function fromBase64Url(value: string): Uint8Array<ArrayBuffer> {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (value.length % 4)) % 4)
  return base64ToBytes(padded)
}

async function createUnsubscribeToken(
  userId: string,
  email: string,
  api: AppEnv = env,
): Promise<string> {
  const payload = JSON.stringify({ uid: userId, email: email.toLowerCase().trim() })
  const encoded = bytesToBase64Url(utf8Encoder.encode(payload))
  const sig = await hmacSha256Base64Url(unsubscribeSecret(api), encoded)
  return `${encoded}.${sig}`
}

export async function verifyUnsubscribeToken(
  token: string,
  api: AppEnv = env,
): Promise<{ userId: string; email: string } | null> {
  const dot = token.indexOf('.')
  if (dot <= 0) return null
  const encoded = token.slice(0, dot)
  const providedSig = token.slice(dot + 1)
  const expectedSig = await hmacSha256Base64Url(unsubscribeSecret(api), encoded)
  if (!timingSafeEqualStrings(providedSig, expectedSig)) return null
  try {
    const parsed = JSON.parse(utf8Decoder.decode(fromBase64Url(encoded))) as {
      uid?: unknown
      email?: unknown
    }
    if (typeof parsed.uid !== 'string' || !parsed.uid || typeof parsed.email !== 'string' || !parsed.email) {
      return null
    }
    return { userId: parsed.uid, email: parsed.email.toLowerCase().trim() }
  } catch {
    return null
  }
}

export async function unsubscribeUrlFor(
  userId: string,
  email: string,
  api: AppEnv = env,
): Promise<string> {
  const token = await createUnsubscribeToken(userId, email, api)
  return `${getAppUrl(api)}/api/emails/unsubscribe?token=${encodeURIComponent(token)}`
}
