import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'

import { effectivePlan, isPlanActive, limitsForPlan, normalizePlanTier } from '../entitlements.server'
import { env } from './mock-cf-workers'
import { handleDodoWebhook } from '../billing.server'

const DAY_MS = 86_400_000

describe('Entitlements without Free plan + self-hosted override', () => {
  it('normalizes legacy FREE to NONE and STUDIO/AGENCY to PRO', () => {
    expect(normalizePlanTier('FREE')).toBe('NONE')
    expect(normalizePlanTier('')).toBe('NONE')
    expect(normalizePlanTier('STUDIO')).toBe('PRO')
    expect(normalizePlanTier('AGENCY')).toBe('PRO')
    expect(normalizePlanTier('PRO')).toBe('PRO')
    expect(normalizePlanTier('ENTERPRISE')).toBe('ENTERPRISE')
  })

  it('blocks projects, notes, integrations, team, and MCP on NONE workspaces', () => {
    const now = Date.now()
    const plan = effectivePlan(
      { plan: 'FREE', subscription_status: null, current_period_end: null, cancel_at_period_end: 0, past_due_ends_at: null },
      now,
      { SELF_HOSTED: 'false' },
    )
    expect(plan).toBe('NONE')
    expect(isPlanActive(plan)).toBe(false)
    const limits = limitsForPlan(plan)
    expect(limits.active).toBe(false)
    expect(limits.projects).toBe(0)
    expect(limits.notesPerMonth).toBe(0)
    expect(limits.integrations).toBe(0)
    expect(limits.mcp).toBe(false)
    expect(limits.team).toBe(false)
  })

  it('unlocks all Pro features when SELF_HOSTED=true', () => {
    const plan = effectivePlan(
      { plan: 'NONE', subscription_status: null, current_period_end: null, cancel_at_period_end: 0, past_due_ends_at: null },
      Date.now(),
      { SELF_HOSTED: 'true' },
    )
    expect(plan).toBe('PRO')
    const limits = limitsForPlan(plan)
    expect(limits.active).toBe(true)
    expect(limits.projects).toBeNull()
    expect(limits.notesPerMonth).toBeNull()
    expect(limits.mcp).toBe(true)
    expect(limits.screenshots).toBe(true)
    expect(limits.team).toBe(true)
    expect(limits.badge).toBe(false)
  })

  it('honors active, past_due grace, cancelled-at-period-end, and expired Pro states', () => {
    const now = 1_700_000_000_000
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'ACTIVE', current_period_end: now + DAY_MS, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('PRO')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'PAST_DUE', current_period_end: now - DAY_MS, cancel_at_period_end: 0, past_due_ends_at: now + DAY_MS },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('PRO')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'CANCELLED', current_period_end: now + DAY_MS, cancel_at_period_end: 1, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('PRO')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'EXPIRED', current_period_end: now - DAY_MS, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
  })

  it('rejects Dodo webhook with invalid signature', async () => {
    const secretBytes = Buffer.from('test-webhook-secret-key-bytes-32')
    env.DODO_PAYMENTS_WEBHOOK_KEY = `whsec_${secretBytes.toString('base64')}`

    const payload = JSON.stringify({ type: 'subscription.active', data: { subscription_id: 'sub_1' } })
    const res = await handleDodoWebhook(
      new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'webhook-id': 'msg_bad',
          'webhook-timestamp': String(Math.floor(Date.now() / 1000)),
          'webhook-signature': 'v1,invalid_signature',
        },
        body: payload,
      }),
    )
    expect(res.status).toBe(400)
  })

  it('accepts valid Standard Webhooks signature and deduplicates receipts', async () => {
    const secretBytes = Buffer.from('test-webhook-secret-key-bytes-32')
    env.DODO_PAYMENTS_WEBHOOK_KEY = `whsec_${secretBytes.toString('base64')}`
    const seen = new Set<string>()
    env.DB = {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            return null
          },
          async run() {
            if (sql.includes('INSERT INTO dodo_webhook_receipts')) {
              const id = String(params[0])
              if (seen.has(id)) return { meta: { changes: 0 } }
              seen.add(id)
              return { meta: { changes: 1 } }
            }
            return { meta: { changes: 1 } }
          },
        })
        return make()
      },
    }

    const webhookId = 'msg_valid_1'
    const timestamp = String(Math.floor(Date.now() / 1000))
    const raw = JSON.stringify({ type: 'unknown.event', data: {} })
    const sig = createHmac('sha256', secretBytes).update(`${webhookId}.${timestamp}.${raw}`).digest('base64')
    const makeReq = () =>
      new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'webhook-id': webhookId,
          'webhook-timestamp': timestamp,
          'webhook-signature': `v1,${sig}`,
        },
        body: raw,
      })

    const first = await handleDodoWebhook(makeReq())
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({ ignored: true })

    const dup = await handleDodoWebhook(makeReq())
    expect(dup.status).toBe(200)
    expect(await dup.json()).toEqual({ duplicate: true })
  })
})
