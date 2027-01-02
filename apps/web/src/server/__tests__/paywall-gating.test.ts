import { afterEach, describe, expect, it } from 'vitest'

import { authenticateAgentToken } from '../agent-auth.server'
import { requireCookieSession } from '../auth.server'
import { resolveWorkspaceAccess } from '../entitlements.server'
import { getOnboarding, saveOnboarding } from '../onboarding-flow.server'
import { handleGetReview } from '../review-api.server'
import { listApiTokens } from '../token-auth.server'
import { env } from './mock-cf-workers'

const DAY_MS = 86_400_000
const originalDb = env.DB
const originalCaches = (globalThis as unknown as { caches?: unknown }).caches

afterEach(() => {
  env.DB = originalDb
  if (originalCaches === undefined) {
    delete (globalThis as unknown as { caches?: unknown }).caches
  } else {
    ;(globalThis as unknown as { caches?: unknown }).caches = originalCaches
  }
})

function assert(value: unknown, message = 'assertion failed'): asserts value {
  if (!value) throw new Error(message)
}

describe('resolveWorkspaceAccess', () => {
  it('reports active, canceling, and locked states with wasPaid', () => {
    const now = 1_700_000_000_000
    const cloud = { SELF_HOSTED: 'false' }
    const base = {
      plan: 'PRO',
      subscription_status: null as string | null,
      current_period_end: null as number | null,
      cancel_at_period_end: 0,
      past_due_ends_at: null as number | null,
      first_paid_at: null as number | null,
      last_payment_at: null as number | null,
    }

    expect(
      resolveWorkspaceAccess({ ...base, plan: 'NONE' }, now, { SELF_HOSTED: 'true' }),
    ).toMatchObject({ active: true, state: 'self_hosted' })

    expect(
      resolveWorkspaceAccess({ ...base, subscription_status: 'LIFETIME', first_paid_at: now - DAY_MS }, now, cloud),
    ).toMatchObject({ active: true, state: 'active_lifetime', wasPaid: true })

    expect(
      resolveWorkspaceAccess(
        { ...base, subscription_status: 'ACTIVE', current_period_end: now + DAY_MS, last_payment_at: now - DAY_MS },
        now,
        cloud,
      ),
    ).toMatchObject({ active: true, state: 'active_monthly', wasPaid: true })

    expect(
      resolveWorkspaceAccess(
        {
          ...base,
          subscription_status: 'ACTIVE',
          current_period_end: now + DAY_MS,
          cancel_at_period_end: 1,
          last_payment_at: now - DAY_MS,
        },
        now,
        cloud,
      ),
    ).toMatchObject({ active: true, state: 'canceling_monthly', wasPaid: true })

    expect(
      resolveWorkspaceAccess(
        {
          ...base,
          subscription_status: 'PAST_DUE',
          current_period_end: now + DAY_MS,
          last_payment_at: now - DAY_MS,
        },
        now,
        cloud,
      ),
    ).toMatchObject({ active: false, state: 'past_due', wasPaid: true })

    expect(
      resolveWorkspaceAccess(
        { ...base, plan: 'NONE', subscription_status: 'REFUNDED', last_payment_at: now - DAY_MS },
        now,
        cloud,
      ),
    ).toMatchObject({ active: false, state: 'refunded', wasPaid: true })

    expect(
      resolveWorkspaceAccess({ ...base, subscription_status: 'EXPIRED', current_period_end: now - DAY_MS }, now, cloud),
    ).toMatchObject({ active: false, state: 'expired' })

    expect(resolveWorkspaceAccess({ ...base, plan: 'NONE' }, now, cloud)).toMatchObject({
      active: false,
      state: 'inactive',
      wasPaid: false,
    })
  })
})

describe('Cookie-session-only endpoints reject bearer tokens', () => {
  const bearerToken = `plm_${'a'.repeat(43)}`

  it('requireCookieSession rejects bearer auth with a clear error', async () => {
    const request = new Request('https://pinloom.morrowoodstudio.dev/api/onboarding', {
      headers: { authorization: `Bearer ${bearerToken}` },
    })
    await expect(requireCookieSession(request)).rejects.toMatchObject({
      status: 403,
      code: 'bearer_not_allowed',
    })
  })

  it('rejects bearer tokens on onboarding and token-management endpoints', async () => {
    const authHeaders = { authorization: `Bearer ${bearerToken}` }

    const onboardingGet = await getOnboarding(
      new Request('https://pinloom.morrowoodstudio.dev/api/onboarding', { headers: authHeaders }),
    )
    expect(onboardingGet.status).toBe(403)
    expect(await onboardingGet.json()).toMatchObject({ error: 'bearer_not_allowed' })

    const onboardingPatch = await saveOnboarding(
      new Request('https://pinloom.morrowoodstudio.dev/api/onboarding', {
        method: 'PATCH',
        headers: { ...authHeaders, 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'plan' }),
      }),
    )
    expect(onboardingPatch.status).toBe(403)
    expect(await onboardingPatch.json()).toMatchObject({ error: 'bearer_not_allowed' })

    const tokensGet = await listApiTokens(
      new Request('https://pinloom.morrowoodstudio.dev/api/app/tokens', { headers: authHeaders }),
    )
    expect(tokensGet.status).toBe(403)
    expect(await tokensGet.json()).toMatchObject({ error: 'bearer_not_allowed' })
  })
})

describe('Agent bearer tokens require an active paid plan', () => {
  const bearerToken = `plm_${'b'.repeat(43)}`
  const now = 1_700_000_000_000

  function mockTokenWorkspace(overrides: Record<string, unknown>) {
    const row = {
      t_id: 'tok_1',
      t_name: 'Onboarding key',
      t_last_used_at: now,
      id: 'ws_agent_1',
      name: 'Agent Studio',
      slug: 'agent-studio',
      plan: 'NONE',
      brand_color: null,
      logo_url: null,
      dodo_customer_id: null,
      dodo_subscription_id: null,
      dodo_product_id: null,
      subscription_status: null,
      current_period_end: null,
      cancel_at_period_end: 0,
      past_due_ends_at: null,
      last_event_at: null,
      first_paid_at: null,
      last_payment_at: null,
      created_at: now,
      u_id: 'usr_owner',
      u_name: 'Owner',
      u_email: 'owner@example.com',
      m_role: 'OWNER',
      ...overrides,
    }
    env.DB = {
      prepare: () => {
        const make = (_params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            return row
          },
          async run() {
            return { meta: { changes: 1 } }
          },
        })
        return make()
      },
    } as unknown as D1Database
  }

  const request = () =>
    new Request('https://pinloom.morrowoodstudio.dev/api/app/projects', {
      headers: { authorization: `Bearer ${bearerToken}` },
    })

  it('rejects provisional keys while the workspace is inactive', async () => {
    mockTokenWorkspace({})
    const result = await authenticateAgentToken(request(), now, { requireActivePlan: true })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.status).toBe(403)
      expect(result.code).toBe('plan_limit')
      expect(result.upgrade).toBe(true)
    }
  })

  it('accepts keys once the workspace is active', async () => {
    mockTokenWorkspace({
      plan: 'PRO',
      subscription_status: 'LIFETIME',
      first_paid_at: now - DAY_MS,
    })
    const result = await authenticateAgentToken(request(), now, { requireActivePlan: true })
    assert(result.ok)
    expect(result.auth.plan).toBe('PRO')
    expect(result.auth.workspace.id).toBe('ws_agent_1')
  })
})

describe('Public review endpoints check entitlement before cached payload reads', () => {
  function reviewRow(overrides: Record<string, unknown> = {}) {
    return {
      link_id: 'rl_1',
      link_client_name: 'Client',
      link_target_url: null,
      link_expires_at: null,
      link_revoked_at: null,
      project_id: 'prj_1',
      project_name: 'Project',
      project_site_url: 'https://studio.example.com',
      project_brand_color: null,
      project_badge_visible: 1,
      project_archived_at: null,
      project_is_sample: 0,
      w_id: 'ws_review_1',
      w_name: 'Review Studio',
      w_slug: 'review-studio',
      w_plan: 'NONE',
      w_brand_color: null,
      w_logo_url: null,
      w_dodo_customer_id: null,
      w_dodo_subscription_id: null,
      w_dodo_product_id: null,
      w_subscription_status: null,
      w_current_period_end: null,
      w_cancel_at_period_end: 0,
      w_past_due_ends_at: null,
      w_last_event_at: null,
      w_created_at: 1,
      ...overrides,
    }
  }

  const token = 'reviewtoken1234567890'

  it('returns unavailable for inactive workspaces (including sample links) without reading the cache', async () => {
    let cacheReads = 0
    ;(globalThis as unknown as { caches?: unknown }).caches = {
      default: {
        async match() {
          cacheReads += 1
          return new Response(JSON.stringify({ review: { projectName: 'Stale cached' }, notes: [] }))
        },
        async put() {},
        async delete() {},
      },
    }

    for (const isSample of [0, 1]) {
      env.DB = {
        prepare: () => {
          const make = () => ({
            bind: () => make(),
            async first() {
              return reviewRow({ project_is_sample: isSample })
            },
            async all() {
              return { results: [] }
            },
          })
          return make()
        },
      } as unknown as D1Database

      const response = await handleGetReview(
        new Request(`https://pinloom.morrowoodstudio.dev/api/v1/review?token=${token}`, {
          headers: { 'cf-connecting-ip': `review-inactive-${isSample}` },
        }),
      )
      expect(response.status).toBe(404)
    }
    expect(cacheReads).toBe(0)
  })

  it('serves the cached payload only after an active entitlement is confirmed', async () => {
    let cacheReads = 0
    const cachedPayload = JSON.stringify({ review: { projectName: 'Cached Studio' }, notes: [] })
    ;(globalThis as unknown as { caches?: unknown }).caches = {
      default: {
        async match() {
          cacheReads += 1
          return new Response(cachedPayload)
        },
        async put() {},
        async delete() {},
      },
    }
    env.DB = {
      prepare: () => {
        const make = () => ({
          bind: () => make(),
          async first() {
            return reviewRow({
              w_plan: 'PRO',
              w_subscription_status: 'LIFETIME',
            })
          },
          async all() {
            return { results: [] }
          },
        })
        return make()
      },
    } as unknown as D1Database

    const response = await handleGetReview(
      new Request(`https://pinloom.morrowoodstudio.dev/api/v1/review?token=${token}`, {
        headers: { 'cf-connecting-ip': 'review-active' },
      }),
    )
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(cachedPayload)
    expect(cacheReads).toBe(1)
  })
})
