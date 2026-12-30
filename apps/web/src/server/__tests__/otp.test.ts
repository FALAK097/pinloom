import { describe, expect, it } from 'vitest'

import {
  generateNumericOtp,
  hashOtp,
  issueOtp,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_MS,
  verifyOtp,
} from '../otp.server'

type Row = {
  id: string
  email: string
  user_id: string | null
  purpose: string
  code_hash: string
  attempts: number
  expires_at: number
  consumed_at: number | null
  created_at: number
}

function createFakeD1() {
  const rows: Row[] = []

  const makeStmt = (sql: string, params: unknown[] = []) => ({
    bind: (...next: unknown[]) => makeStmt(sql, next),
    async first<T>() {
      const normalized = sql.replace(/\s+/g, ' ').trim()
      if (normalized.includes('SELECT created_at FROM email_otps')) {
        const [email, purpose] = params as [string, string]
        const found = rows
          .filter((r) => r.email === email && r.purpose === purpose)
          .sort((a, b) => b.created_at - a.created_at)[0]
        return (found ? { created_at: found.created_at } : null) as T | null
      }
      if (normalized.includes('SELECT id, user_id, code_hash, attempts, expires_at, consumed_at FROM email_otps')) {
        const [email, purpose] = params as [string, string]
        const found = rows
          .filter((r) => r.email === email && r.purpose === purpose && r.consumed_at === null)
          .sort((a, b) => b.created_at - a.created_at)[0]
        return (found ?? null) as T | null
      }
      return null
    },
    async run() {
      const normalized = sql.replace(/\s+/g, ' ').trim()
      if (normalized.startsWith('UPDATE email_otps SET consumed_at = ? WHERE email = ?')) {
        const [consumedAt, email, purpose] = params as [number, string, string]
        let changes = 0
        for (const r of rows) {
          if (r.email === email && r.purpose === purpose && r.consumed_at === null) {
            r.consumed_at = consumedAt
            changes += 1
          }
        }
        return { meta: { changes } }
      }
      if (normalized.startsWith('INSERT INTO email_otps')) {
        const [id, email, user_id, purpose, code_hash, expires_at, created_at] = params as [
          string,
          string,
          string | null,
          string,
          string,
          number,
          number,
        ]
        rows.push({ id, email, user_id, purpose, code_hash, attempts: 0, expires_at, consumed_at: null, created_at })
        return { meta: { changes: 1 } }
      }
      if (normalized.startsWith('UPDATE email_otps SET attempts = ? WHERE id = ?')) {
        const [attempts, id] = params as [number, string]
        const row = rows.find((r) => r.id === id)
        if (!row) return { meta: { changes: 0 } }
        row.attempts = attempts
        return { meta: { changes: 1 } }
      }
      if (normalized.startsWith('UPDATE email_otps SET consumed_at = ?, attempts = ? WHERE id = ? AND consumed_at IS NULL')) {
        const [consumedAt, attempts, id] = params as [number, number, string]
        const row = rows.find((r) => r.id === id && r.consumed_at === null)
        if (!row) return { meta: { changes: 0 } }
        row.consumed_at = consumedAt
        row.attempts = attempts
        return { meta: { changes: 1 } }
      }
      return { meta: { changes: 0 } }
    },
  })

  return {
    rows,
    db: {
      prepare: (sql: string) => makeStmt(sql),
      batch: async (stmts: Array<{ run: () => Promise<unknown> }>) => {
        const out = []
        for (const stmt of stmts) out.push(await stmt.run())
        return out
      },
    } as unknown as D1Database,
  }
}

describe('OTP generation & lifecycle', () => {
  it('generates uniform 6-digit numeric codes', () => {
    for (let i = 0; i < 50; i += 1) {
      const code = generateNumericOtp()
      expect(code).toMatch(/^\d{6}$/)
    }
  })

  it('hashes codes scoped to purpose and email', async () => {
    const h1 = await hashOtp('123456', 'a@example.com', 'signup_verify')
    const h2 = await hashOtp('123456', 'a@example.com', 'login_otp')
    const h3 = await hashOtp('123456', 'b@example.com', 'signup_verify')
    expect(h1).not.toBe(h2)
    expect(h1).not.toBe(h3)
  })

  it('issues, enforces cooldown, verifies once, and blocks replay', async () => {
    const { db } = createFakeD1()
    const now = 1_700_000_000_000

    const issued = await issueOtp({ DB: db }, { email: 'user@studio.dev', userId: 'u1', purpose: 'signup_verify', now })
    expect(issued.ok).toBe(true)
    if (!issued.ok) return

    const cooldown = await issueOtp(
      { DB: db },
      { email: 'user@studio.dev', userId: 'u1', purpose: 'signup_verify', now: now + 5_000 },
    )
    expect(cooldown.ok).toBe(false)
    if (!cooldown.ok) expect(cooldown.reason).toBe('cooldown')

    const verified = await verifyOtp(
      { DB: db },
      { email: 'user@studio.dev', code: issued.code, purpose: 'signup_verify', now: now + 10_000 },
    )
    expect(verified).toEqual({ ok: true, userId: 'u1' })

    const replay = await verifyOtp(
      { DB: db },
      { email: 'user@studio.dev', code: issued.code, purpose: 'signup_verify', now: now + 11_000 },
    )
    expect(replay.ok).toBe(false)
  })

  it('rejects expired codes and locks after max attempts', async () => {
    const { db } = createFakeD1()
    const now = 1_700_000_000_000

    const issued = await issueOtp({ DB: db }, { email: 'lock@studio.dev', purpose: 'login_otp', now })
    expect(issued.ok).toBe(true)
    if (!issued.ok) return

    const expired = await verifyOtp(
      { DB: db },
      { email: 'lock@studio.dev', code: issued.code, purpose: 'login_otp', now: now + OTP_TTL_MS + 1 },
    )
    expect(expired).toEqual({ ok: false, reason: 'expired' })

    for (let i = 1; i < OTP_MAX_ATTEMPTS; i += 1) {
      const wrong = await verifyOtp(
        { DB: db },
        { email: 'lock@studio.dev', code: '999999' === issued.code ? '000000' : '999999', purpose: 'login_otp', now: now + i },
      )
      expect(wrong.ok).toBe(false)
      if (!wrong.ok) expect(wrong.reason).toBe('invalid')
    }
    const locked = await verifyOtp(
      { DB: db },
      { email: 'lock@studio.dev', code: '888888' === issued.code ? '111111' : '888888', purpose: 'login_otp', now: now + 10 },
    )
    expect(locked).toEqual({ ok: false, reason: 'locked', attemptsRemaining: 0 })

    // Re-issue after cooldown works cleanly
    const reissued = await issueOtp(
      { DB: db },
      { email: 'lock@studio.dev', purpose: 'login_otp', now: now + OTP_RESEND_COOLDOWN_MS + 1 },
    )
    expect(reissued.ok).toBe(true)
  })
})
