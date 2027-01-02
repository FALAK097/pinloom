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

  it('strictly locks past_due/on_hold and honors active, cancelled-at-period-end, expired, lifetime states', () => {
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
        { plan: 'PRO', subscription_status: 'PAST_DUE', current_period_end: now + DAY_MS, cancel_at_period_end: 0, past_due_ends_at: now + DAY_MS },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'ON_HOLD', current_period_end: now + DAY_MS, cancel_at_period_end: 0, past_due_ends_at: now + DAY_MS },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'ACTIVE', current_period_end: now - DAY_MS, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'CANCELLED', current_period_end: now + DAY_MS, cancel_at_period_end: 1, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('PRO')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'CANCELLED', current_period_end: now + DAY_MS, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'EXPIRED', current_period_end: now - DAY_MS, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
    expect(
      effectivePlan(
        { plan: 'PRO', subscription_status: 'LIFETIME', current_period_end: null, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('PRO')
    expect(
      effectivePlan(
        { plan: 'NONE', subscription_status: 'REFUNDED', current_period_end: null, cancel_at_period_end: 0, past_due_ends_at: null },
        now,
        { SELF_HOSTED: 'false' },
      ),
    ).toBe('NONE')
  })

  it('activates PRO LIFETIME on signed payment.succeeded and revokes on full refund.succeeded', async () => {
    const secretBytes = Buffer.from('test-webhook-secret-key-bytes-32')
    env.DODO_PAYMENTS_WEBHOOK_KEY = `whsec_${secretBytes.toString('base64')}`
    const seen = new Set<string>()
    let ws = {
      id: 'ws_life_1',
      name: 'Kova Studio',
      plan: 'NONE',
      subscription_status: null as string | null,
      dodo_customer_id: null as string | null,
      dodo_product_id: null as string | null,
      current_period_end: 12345 as number | null,
    }
    env.DB = {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            if (sql.includes('FROM workspaces WHERE id = ?') && params[0] === ws.id) return ws
            if (sql.includes('FROM workspaces WHERE dodo_customer_id = ?') && params[0] === ws.dodo_customer_id) return ws
            return null
          },
          async run() {
            if (sql.includes('INSERT INTO dodo_webhook_receipts')) {
              const id = String(params[0])
              if (seen.has(id)) return { meta: { changes: 0 } }
              seen.add(id)
              return { meta: { changes: 1 } }
            }
            if (sql.includes("subscription_status = 'LIFETIME'")) {
              ws = {
                ...ws,
                plan: 'PRO',
                dodo_customer_id: (params[0] as string | null) ?? ws.dodo_customer_id,
                dodo_product_id: (params[1] as string | null) ?? ws.dodo_product_id,
                subscription_status: 'LIFETIME',
                current_period_end: null,
              }
            }
            if (sql.includes("subscription_status = 'REFUNDED'")) {
              ws = {
                ...ws,
                plan: 'NONE',
                subscription_status: 'REFUNDED',
              }
            }
            return { meta: { changes: 1 } }
          },
        })
        return make()
      },
    }

    const sendSigned = async (webhookId: string, bodyObj: unknown) => {
      const raw = JSON.stringify(bodyObj)
      const timestamp = String(Math.floor(Date.now() / 1000))
      const sig = createHmac('sha256', secretBytes).update(`${webhookId}.${timestamp}.${raw}`).digest('base64')
      return handleDodoWebhook(
        new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'webhook-id': webhookId,
            'webhook-timestamp': timestamp,
            'webhook-signature': `v1,${sig}`,
          },
          body: raw,
        }),
      )
    }

    const payRes = await sendSigned('msg_life_pay_1', {
      type: 'payment.succeeded',
      data: {
        payment_id: 'pay_123',
        customer_id: 'cus_123',
        product_cart: [{ product_id: 'pdt_pro_lifetime', quantity: 1 }],
        metadata: { workspaceId: 'ws_life_1', plan: 'pro', interval: 'lifetime' },
      },
    })
    expect(payRes.status).toBe(200)
    expect(await payRes.json()).toEqual({ received: true })
    expect(ws.plan).toBe('PRO')
    expect(ws.subscription_status).toBe('LIFETIME')
    expect(ws.current_period_end).toBeNull()
    expect(ws.dodo_customer_id).toBe('cus_123')

    const refundRes = await sendSigned('msg_life_refund_1', {
      type: 'refund.succeeded',
      data: {
        customer_id: 'cus_123',
        is_partial: false,
        amount: 1900,
        currency: 'USD',
      },
    })
    expect(refundRes.status).toBe(200)
    expect(ws.plan).toBe('NONE')
    expect(ws.subscription_status).toBe('REFUNDED')
  })

  it('activates PRO MONTHLY on signed subscription.active and sets the billing period', async () => {
    const secretBytes = Buffer.from('test-webhook-secret-key-bytes-32')
    env.DODO_PAYMENTS_WEBHOOK_KEY = `whsec_${secretBytes.toString('base64')}`
    env.DODO_PRO_MONTHLY_PRODUCT_ID = 'pdt_pro_monthly'
    const seen = new Set<string>()
    const periodEnd = Date.now() + 30 * DAY_MS
    let ws = {
      id: 'ws_monthly_1',
      name: 'Kova Studio',
      plan: 'NONE',
      subscription_status: null as string | null,
      dodo_customer_id: null as string | null,
      dodo_subscription_id: null as string | null,
      dodo_product_id: null as string | null,
      current_period_end: null as number | null,
      cancel_at_period_end: 0,
      past_due_ends_at: null as number | null,
    }
    env.DB = {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            if (sql.includes('FROM workspaces WHERE id = ?') && params[0] === ws.id) return ws
            if (sql.includes('FROM workspaces WHERE dodo_subscription_id = ?')) return null
            return null
          },
          async run() {
            if (sql.includes('INSERT INTO dodo_webhook_receipts')) {
              const id = String(params[0])
              if (seen.has(id)) return { meta: { changes: 0 } }
              seen.add(id)
              return { meta: { changes: 1 } }
            }
            if (sql.includes('UPDATE workspaces SET') && sql.includes('subscription_status = ?')) {
              ws = {
                ...ws,
                plan: String(params[0]) as string,
                dodo_customer_id: (params[1] as string | null) ?? ws.dodo_customer_id,
                dodo_subscription_id: (params[2] as string | null) ?? ws.dodo_subscription_id,
                dodo_product_id: (params[3] as string | null) ?? ws.dodo_product_id,
                subscription_status: String(params[4]) as string,
                current_period_end: params[5] as number | null,
                cancel_at_period_end: Number(params[6]) as number,
                past_due_ends_at: params[7] as number | null,
              }
            }
            if (sql.includes("subscription_status = 'REFUNDED'")) {
              ws = { ...ws, plan: 'NONE', subscription_status: 'REFUNDED', cancel_at_period_end: 0 }
            }
            return { meta: { changes: 1 } }
          },
        })
        return make()
      },
    }

    const raw = JSON.stringify({
      type: 'subscription.active',
      data: {
        subscription_id: 'sub_monthly_1',
        customer_id: 'cus_monthly_1',
        product_id: 'pdt_pro_monthly',
        status: 'active',
        current_period_end: new Date(periodEnd).toISOString(),
        metadata: { workspaceId: 'ws_monthly_1', plan: 'pro', interval: 'monthly' },
      },
    })
    const webhookId = 'msg_monthly_1'
    const timestamp = String(Math.floor(Date.now() / 1000))
    const sig = createHmac('sha256', secretBytes).update(`${webhookId}.${timestamp}.${raw}`).digest('base64')
    const res = await handleDodoWebhook(
      new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'webhook-id': webhookId,
          'webhook-timestamp': timestamp,
          'webhook-signature': `v1,${sig}`,
        },
        body: raw,
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true })
    expect(ws.plan).toBe('PRO')
    expect(ws.subscription_status).toBe('ACTIVE')
    expect(ws.dodo_product_id).toBe('pdt_pro_monthly')
    expect(ws.dodo_subscription_id).toBe('sub_monthly_1')
    expect(ws.current_period_end).toBe(periodEnd)

    const plan = effectivePlan(
      {
        plan: ws.plan,
        subscription_status: ws.subscription_status,
        current_period_end: ws.current_period_end,
        cancel_at_period_end: ws.cancel_at_period_end,
        past_due_ends_at: ws.past_due_ends_at,
      },
      Date.now(),
      { SELF_HOSTED: 'false' },
    )
    expect(plan).toBe('PRO')

    const previousApiKey = env.DODO_PAYMENTS_API_KEY
    env.DODO_PAYMENTS_API_KEY = ''
    try {
      const refundRaw = JSON.stringify({
        type: 'refund.succeeded',
        data: {
          customer_id: 'cus_monthly_1',
          subscription_id: 'sub_monthly_1',
          is_partial: false,
          amount: 500,
          currency: 'USD',
          metadata: { workspaceId: 'ws_monthly_1' },
        },
      })
      const refundId = 'msg_monthly_refund_1'
      const refundTimestamp = String(Math.floor(Date.now() / 1000))
      const refundSig = createHmac('sha256', secretBytes)
        .update(`${refundId}.${refundTimestamp}.${refundRaw}`)
        .digest('base64')
      const refundRes = await handleDodoWebhook(
        new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'webhook-id': refundId,
            'webhook-timestamp': refundTimestamp,
            'webhook-signature': `v1,${refundSig}`,
          },
          body: refundRaw,
        }),
      )
      expect(refundRes.status).toBe(200)
      expect(ws.plan).toBe('NONE')
      expect(ws.subscription_status).toBe('REFUNDED')

      const replayRaw = JSON.stringify({
        type: 'subscription.active',
        data: {
          subscription_id: 'sub_monthly_1',
          customer_id: 'cus_monthly_1',
          product_id: 'pdt_pro_monthly',
          status: 'active',
          current_period_end: new Date(periodEnd + DAY_MS).toISOString(),
          metadata: { workspaceId: 'ws_monthly_1', plan: 'pro', interval: 'monthly' },
        },
      })
      const replayId = 'msg_monthly_replay_1'
      const replayTimestamp = String(Math.floor(Date.now() / 1000))
      const replaySig = createHmac('sha256', secretBytes)
        .update(`${replayId}.${replayTimestamp}.${replayRaw}`)
        .digest('base64')
      const replayRes = await handleDodoWebhook(
        new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'webhook-id': replayId,
            'webhook-timestamp': replayTimestamp,
            'webhook-signature': `v1,${replaySig}`,
          },
          body: replayRaw,
        }),
      )
      expect(replayRes.status).toBe(200)
      expect(ws.plan).toBe('NONE')
      expect(ws.subscription_status).toBe('REFUNDED')
    } finally {
      env.DODO_PAYMENTS_API_KEY = previousApiKey
    }
  })

  it('ignores subscription events once a workspace is LIFETIME', async () => {
    const secretBytes = Buffer.from('test-webhook-secret-key-bytes-32')
    env.DODO_PAYMENTS_WEBHOOK_KEY = `whsec_${secretBytes.toString('base64')}`
    env.DODO_PRO_MONTHLY_PRODUCT_ID = 'pdt_pro_monthly'
    const seen = new Set<string>()
    let workspaceUpdates = 0
    const ws = {
      id: 'ws_life_ignore',
      name: 'Lifetime Studio',
      plan: 'PRO',
      subscription_status: 'LIFETIME' as string | null,
      dodo_customer_id: 'cus_life_ignore',
      dodo_subscription_id: null as string | null,
      dodo_product_id: 'pdt_pro_lifetime',
      current_period_end: null as number | null,
      cancel_at_period_end: 0,
      past_due_ends_at: null as number | null,
    }
    env.DB = {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            if (sql.includes('FROM workspaces WHERE id = ?') && params[0] === ws.id) return ws
            return null
          },
          async run() {
            if (sql.includes('INSERT INTO dodo_webhook_receipts')) {
              const id = String(params[0])
              if (seen.has(id)) return { meta: { changes: 0 } }
              seen.add(id)
              return { meta: { changes: 1 } }
            }
            if (sql.includes('UPDATE workspaces SET')) workspaceUpdates += 1
            return { meta: { changes: 1 } }
          },
        })
        return make()
      },
    }

    const raw = JSON.stringify({
      type: 'subscription.active',
      data: {
        subscription_id: 'sub_stray_monthly',
        customer_id: 'cus_life_ignore',
        product_id: 'pdt_pro_monthly',
        status: 'active',
        current_period_end: new Date(Date.now() + 30 * DAY_MS).toISOString(),
        metadata: { workspaceId: ws.id, plan: 'pro', interval: 'monthly' },
      },
    })
    const webhookId = 'msg_life_ignore_1'
    const timestamp = String(Math.floor(Date.now() / 1000))
    const sig = createHmac('sha256', secretBytes).update(`${webhookId}.${timestamp}.${raw}`).digest('base64')
    const res = await handleDodoWebhook(
      new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'webhook-id': webhookId,
          'webhook-timestamp': timestamp,
          'webhook-signature': `v1,${sig}`,
        },
        body: raw,
      }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ received: true })
    expect(ws.plan).toBe('PRO')
    expect(ws.subscription_status).toBe('LIFETIME')
    expect(workspaceUpdates).toBe(0)
  })

  it('does not re-grant a refunded lifetime payment on webhook replay, but allows a new payment id', async () => {
    const secretBytes = Buffer.from('test-webhook-secret-key-bytes-32')
    env.DODO_PAYMENTS_WEBHOOK_KEY = `whsec_${secretBytes.toString('base64')}`
    const seen = new Set<string>()
    let ws = {
      id: 'ws_life_replay',
      name: 'Replay Studio',
      plan: 'NONE',
      subscription_status: 'REFUNDED' as string | null,
      dodo_customer_id: 'cus_life_replay',
      dodo_subscription_id: null as string | null,
      dodo_product_id: 'pdt_pro_lifetime',
      current_period_end: null as number | null,
      cancel_at_period_end: 0,
      past_due_ends_at: null as number | null,
      last_payment_id: 'pay_old' as string | null,
      refunded_payment_id: 'pay_old' as string | null,
    }
    env.DB = {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            if (sql.includes('FROM workspaces WHERE id = ?') && params[0] === ws.id) return ws
            return null
          },
          async run() {
            if (sql.includes('INSERT INTO dodo_webhook_receipts')) {
              const id = String(params[0])
              if (seen.has(id)) return { meta: { changes: 0 } }
              seen.add(id)
              return { meta: { changes: 1 } }
            }
            if (sql.includes("subscription_status = 'LIFETIME'")) {
              ws = {
                ...ws,
                plan: 'PRO',
                subscription_status: 'LIFETIME',
                dodo_customer_id: (params[0] as string | null) ?? ws.dodo_customer_id,
                dodo_product_id: (params[1] as string | null) ?? ws.dodo_product_id,
                last_payment_id: (params[2] as string | null) ?? ws.last_payment_id,
                refunded_payment_id: null,
                current_period_end: null,
              }
            }
            return { meta: { changes: 1 } }
          },
        })
        return make()
      },
    }

    const sendPayment = async (webhookId: string, paymentId: string) => {
      const raw = JSON.stringify({
        type: 'payment.succeeded',
        data: {
          payment_id: paymentId,
          customer_id: 'cus_life_replay',
          product_cart: [{ product_id: 'pdt_pro_lifetime', quantity: 1 }],
          metadata: { workspaceId: ws.id, plan: 'pro', interval: 'lifetime' },
        },
      })
      const timestamp = String(Math.floor(Date.now() / 1000))
      const sig = createHmac('sha256', secretBytes).update(`${webhookId}.${timestamp}.${raw}`).digest('base64')
      return handleDodoWebhook(
        new Request('https://pinloom.morrowoodstudio.dev/api/webhooks/dodo', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'webhook-id': webhookId,
            'webhook-timestamp': timestamp,
            'webhook-signature': `v1,${sig}`,
          },
          body: raw,
        }),
      )
    }

    const replayRes = await sendPayment('msg_life_replay_old', 'pay_old')
    expect(replayRes.status).toBe(200)
    expect(await replayRes.json()).toEqual({ received: true })
    expect(ws.plan).toBe('NONE')
    expect(ws.subscription_status).toBe('REFUNDED')

    const newRes = await sendPayment('msg_life_replay_new', 'pay_new')
    expect(newRes.status).toBe(200)
    expect(await newRes.json()).toEqual({ received: true })
    expect(ws.plan).toBe('PRO')
    expect(ws.subscription_status).toBe('LIFETIME')
    expect(ws.last_payment_id).toBe('pay_new')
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
