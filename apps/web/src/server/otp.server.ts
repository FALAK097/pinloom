import {
  randomId,
  sha256Hex,
  timingSafeEqualStrings,
} from './crypto.server'
import { dbRun } from './db.server'
import { env, type AppEnv } from './env.server'

export type OtpPurpose = 'signup_verify' | 'login_otp' | 'password_reset'

export const OTP_LENGTH = 6
export const OTP_TTL_MS = 10 * 60_000
export const OTP_TTL_MINUTES = 10
export const OTP_MAX_ATTEMPTS = 5
export const OTP_RESEND_COOLDOWN_MS = 45_000

const REJECTION_LIMIT = Math.floor(0xffffffff / 1_000_000) * 1_000_000

/**
 * Generates a cryptographically uniform 6-digit numeric OTP without modulo bias.
 */
export function generateNumericOtp(): string {
  const buf = new Uint32Array(1)
  while (true) {
    globalThis.crypto.getRandomValues(buf)
    const value = buf[0]!
    if (value < REJECTION_LIMIT) {
      return String(value % 1_000_000).padStart(OTP_LENGTH, '0')
    }
  }
}

export async function hashOtp(code: string, email: string, purpose: OtpPurpose): Promise<string> {
  return sha256Hex(`${purpose}:${email.trim().toLowerCase()}:${code.trim()}`)
}

export type IssueOtpResult =
  | { ok: true; id: string; code: string; expiresAt: number }
  | { ok: false; reason: 'cooldown'; retryAfterSeconds: number }

export async function issueOtp(
  api: Pick<AppEnv, 'DB'> = env,
  input: {
    email: string
    userId?: string | null
    purpose: OtpPurpose
    now?: number
    bypassCooldown?: boolean
  },
): Promise<IssueOtpResult> {
  const email = input.email.trim().toLowerCase()
  const now = input.now ?? Date.now()

  if (!input.bypassCooldown) {
    const recent = await api.DB.prepare(
      `SELECT created_at FROM email_otps
       WHERE email = ? AND purpose = ?
       ORDER BY created_at DESC LIMIT 1`,
    )
      .bind(email, input.purpose)
      .first<{ created_at: number }>()
    if (recent && now - recent.created_at < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.max(1, Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - recent.created_at)) / 1000))
      return { ok: false, reason: 'cooldown', retryAfterSeconds }
    }
  }

  const code = generateNumericOtp()
  const codeHash = await hashOtp(code, email, input.purpose)
  const id = randomId('otp')
  const expiresAt = now + OTP_TTL_MS

  await api.DB.batch([
    api.DB.prepare(
      'UPDATE email_otps SET consumed_at = ? WHERE email = ? AND purpose = ? AND consumed_at IS NULL',
    ).bind(now, email, input.purpose),
    api.DB.prepare(
      `INSERT INTO email_otps (id, email, user_id, purpose, code_hash, attempts, expires_at, consumed_at, created_at)
       VALUES (?, ?, ?, ?, ?, 0, ?, NULL, ?)`,
    ).bind(id, email, input.userId ?? null, input.purpose, codeHash, expiresAt, now),
  ])

  return { ok: true, id, code, expiresAt }
}

type OtpRow = {
  id: string
  user_id: string | null
  code_hash: string
  attempts: number
  expires_at: number
  consumed_at: number | null
}

export type VerifyOtpResult =
  | { ok: true; userId: string | null }
  | { ok: false; reason: 'invalid' | 'expired' | 'locked'; attemptsRemaining?: number }

export async function verifyOtp(
  api: Pick<AppEnv, 'DB'> = env,
  input: {
    email: string
    code: string
    purpose: OtpPurpose
    now?: number
  },
): Promise<VerifyOtpResult> {
  const email = input.email.trim().toLowerCase()
  const normalizedCode = input.code.replace(/\s+/g, '')
  const now = input.now ?? Date.now()

  if (!/^\d{6}$/.test(normalizedCode)) {
    return { ok: false, reason: 'invalid' }
  }

  const otpRow = await api.DB.prepare(
    `SELECT id, user_id, code_hash, attempts, expires_at, consumed_at
     FROM email_otps
     WHERE email = ? AND purpose = ? AND consumed_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(email, input.purpose)
    .first<OtpRow>()

  if (!otpRow) return { ok: false, reason: 'invalid' }
  if (otpRow.expires_at <= now) return { ok: false, reason: 'expired' }
  if (otpRow.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, reason: 'locked' }

  const expectedHash = await hashOtp(normalizedCode, email, input.purpose)
  const matches = timingSafeEqualStrings(otpRow.code_hash, expectedHash)

  if (!matches) {
    const nextAttempts = otpRow.attempts + 1
    await api.DB.prepare('UPDATE email_otps SET attempts = ? WHERE id = ?')
      .bind(nextAttempts, otpRow.id)
      .run()
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      return { ok: false, reason: 'locked', attemptsRemaining: 0 }
    }
    return { ok: false, reason: 'invalid', attemptsRemaining: OTP_MAX_ATTEMPTS - nextAttempts }
  }

  // Atomic consume prevents concurrent replay attacks.
  const consumed = await api.DB.prepare(
    'UPDATE email_otps SET consumed_at = ?, attempts = ? WHERE id = ? AND consumed_at IS NULL',
  )
    .bind(now, otpRow.attempts + 1, otpRow.id)
    .run()

  if (Number(consumed.meta?.changes ?? 0) !== 1) {
    return { ok: false, reason: 'invalid' }
  }

  return { ok: true, userId: otpRow.user_id }
}

// Re-export helper so callers in tests don't depend on db.server directly if unneeded.
export { dbRun }
