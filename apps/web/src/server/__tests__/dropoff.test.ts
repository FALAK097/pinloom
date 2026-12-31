import { describe, expect, it } from 'vitest'

import { processDropoffEmails } from '../dropoff.server'

const MINUTE = 60_000
const HOUR = 60 * MINUTE

describe('Dropoff reminder emails', () => {
  it('sends onboarding and payment reminders once and skips active workspaces', async () => {
    const now = 1_700_000_000_000
    const sentLogs = new Map<string, string>()
    const sent: Array<{ to: string; subject: string }> = []

    const onboardingRows = [
      {
        workspace_id: 'ws_onboard',
        workspace_name: 'Onboard Studio',
        created_at: now - 2 * HOUR,
        user_id: 'u_onboard',
        email: 'onboard@example.com',
        name: 'Onboard User',
      },
    ]
    const paymentRows = [
      {
        workspace_id: 'ws_pay',
        workspace_name: 'Pay Studio',
        plan: 'NONE',
        subscription_status: null,
        current_period_end: null,
        cancel_at_period_end: 0,
        past_due_ends_at: null,
        onboarding_completed_at: now - 2 * HOUR,
        last_checkout_at: null,
        user_id: 'u_pay',
        email: 'pay@example.com',
        name: 'Pay User',
      },
      {
        workspace_id: 'ws_active',
        workspace_name: 'Active Studio',
        plan: 'PRO',
        subscription_status: 'ACTIVE',
        current_period_end: now + 10 * HOUR,
        cancel_at_period_end: 0,
        past_due_ends_at: null,
        onboarding_completed_at: now - 2 * HOUR,
        last_checkout_at: now - 2 * HOUR,
        user_id: 'u_active',
        email: 'active@example.com',
        name: 'Active User',
      },
    ]

    const mockApi = {
      APP_URL: 'https://pinloom.morrowoodstudio.dev',
      SELF_HOSTED: 'false',
      EMAIL_FROM: 'pinloom@morrowoodstudio.dev',
      EMAIL_FROM_NAME: 'Pinloom',
      UNSUBSCRIBE_SECRET: 'secret',
      EMAIL: {
        async send(msg: { to?: unknown; subject: string }) {
          sent.push({ to: String(msg.to ?? ''), subject: msg.subject })
          return { messageId: `cf_${sent.length}` }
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
              if (sql.includes('wo.completed_at IS NULL')) return { results: onboardingRows }
              if (sql.includes('last_checkout_at')) return { results: paymentRows }
              return { results: [] }
            },
            async run() {
              if (sql.includes('INSERT INTO email_logs')) {
                const key = params[5]
                if (typeof key === 'string') sentLogs.set(key, 'SENT')
                return { meta: { changes: 1 } }
              }
              if (sql.includes('INSERT INTO audit_events')) {
                return { meta: { changes: 1 } }
              }
              return { meta: { changes: 0 } }
            },
          })
          return make()
        },
      },
    }

    const first = await processDropoffEmails(mockApi as never, now)
    expect(first.onboardingSent).toBe(1)
    expect(first.paymentSent).toBe(1)
    expect(first.errors).toBe(0)
    expect(sent).toHaveLength(2)
    expect(sent.some((item) => item.to === 'onboard@example.com')).toBe(true)
    expect(sent.some((item) => item.to === 'pay@example.com')).toBe(true)
    expect(sent.some((item) => item.to === 'active@example.com')).toBe(false)

    const second = await processDropoffEmails(mockApi as never, now)
    expect(second.onboardingSent).toBe(0)
    expect(second.paymentSent).toBe(0)
    expect(sent).toHaveLength(2)
  })
})
