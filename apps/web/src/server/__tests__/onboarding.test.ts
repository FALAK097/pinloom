import { describe, expect, it } from 'vitest'

import { processOnboardingEmails } from '../onboarding.server'

const DAY_MS = 86_400_000

describe('Onboarding email sequence', () => {
  it('sends Day 1, Day 3, and Day 7 emails once per user and skips unsubscribed/unverified', async () => {
    const now = 1_700_000_000_000 + 20 * DAY_MS
    const sentLogs = new Map<string, string>()
    const sentMessages: Array<{ to: string; subject: string }> = []

    const users = [
      { id: 'u_day1', email: 'd1@example.com', name: 'Day One', email_verified_at: now - 2 * DAY_MS, marketing_unsubscribed_at: null },
      { id: 'u_day3', email: 'd3@example.com', name: 'Day Three', email_verified_at: now - 4 * DAY_MS, marketing_unsubscribed_at: null },
      { id: 'u_day7', email: 'd7@example.com', name: 'Day Seven', email_verified_at: now - 8 * DAY_MS, marketing_unsubscribed_at: null },
      { id: 'u_unsub', email: 'unsub@example.com', name: 'Unsub', email_verified_at: now - 8 * DAY_MS, marketing_unsubscribed_at: now - DAY_MS },
      { id: 'u_unver', email: 'unver@example.com', name: 'Unver', email_verified_at: null, marketing_unsubscribed_at: null },
    ]

    const mockApi = {
      APP_URL: 'https://pinloom.morrowoodstudio.dev',
      SELF_HOSTED: 'false',
      EMAIL_FROM: 'pinloom@morrowoodstudio.dev',
      EMAIL_FROM_NAME: 'Pinloom',
      UNSUBSCRIBE_SECRET: 'secret',
      EMAIL: {
        async send(msg: { to?: unknown; subject: string }) {
          sentMessages.push({ to: String(msg.to ?? ''), subject: msg.subject })
          return { messageId: `cf_${sentMessages.length}` }
        },
      },
      DB: {
        prepare: (sql: string) => {
          const make = (params: unknown[] = []) => ({
            bind: (...next: unknown[]) => make(next),
            async first() {
              if (sql.includes('SELECT id, status FROM email_logs')) {
                const key = String(params[0])
                return sentLogs.has(key) ? { id: key, status: 'SENT' } : null
              }
              return null
            },
            async all() {
              if (sql.includes('FROM users u')) {
                const [keyPrefix, dueBefore, earliestEligible] = params as [string, number, number]
                const results = users
                  .filter(
                    (u) =>
                      u.email_verified_at !== null &&
                      u.marketing_unsubscribed_at === null &&
                      u.email_verified_at <= dueBefore &&
                      u.email_verified_at >= earliestEligible &&
                      !sentLogs.has(`${keyPrefix}${u.id}`),
                  )
                  .map((u) => ({
                    ...u,
                    workspace_id: 'ws_1',
                    w_plan: 'NONE',
                    w_subscription_status: null,
                    w_current_period_end: null,
                    w_cancel_at_period_end: 0,
                    w_past_due_ends_at: null,
                    project_count: 0,
                  }))
                return { results }
              }
              return { results: [] }
            },
            async run() {
              if (sql.includes('INSERT INTO email_logs')) {
                const key = params[5]
                if (typeof key === 'string') sentLogs.set(key, 'SENT')
                return { meta: { changes: 1 } }
              }
              return { meta: { changes: 0 } }
            },
          })
          return make()
        },
      } as unknown as D1Database,
    }

    const first = await processOnboardingEmails(mockApi, now)
    // u_day1 gets step 1; u_day3 gets steps 1+2; u_day7 gets steps 1+2+3 => 6 total
    expect(first.sent).toBe(6)
    expect(first.errors).toBe(0)
    expect(sentMessages.some((m) => m.to === 'unsub@example.com')).toBe(false)
    expect(sentMessages.some((m) => m.to === 'unver@example.com')).toBe(false)

    // Re-running at the same timestamp must be completely idempotent (0 new sends).
    const second = await processOnboardingEmails(mockApi, now)
    expect(second.sent).toBe(0)
  })
})
