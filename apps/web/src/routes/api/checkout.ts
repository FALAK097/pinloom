import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import {
  BillingNotConfiguredError,
  createLandingCheckout,
  getAppUrl,
} from '../../lib/billing.server'

const checkoutSchema = z.object({
  plan: z.enum(['studio', 'agency']),
  interval: z.enum(['monthly', 'annual']),
})

// A small in-isolate guard against accidental double-clicks and trivial abuse.
// Production checkout also relies on Dodo's own risk controls; a durable
// Cloudflare rate limit + Turnstile gate arrives with the dashboard in Phase 2.
const attempts = new Map<string, { count: number; resetAt: number }>()
const WINDOW_MS = 60_000
const MAX_ATTEMPTS = 8

function allowAttempt(key: string) {
  const now = Date.now()
  const entry = attempts.get(key)
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return true
  }
  if (entry.count >= MAX_ATTEMPTS) return false
  entry.count += 1
  return true
}

function sameOrigin(origin: string | null, baseUrl: string) {
  if (!origin) return false
  try {
    return new URL(origin).origin === new URL(baseUrl).origin
  } catch {
    return false
  }
}

export const Route = createFileRoute('/api/checkout')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const requestUrl = new URL(request.url)
        const appUrl = getAppUrl()
        const configuredOrigin = (() => {
          try {
            return new URL(appUrl).origin
          } catch {
            return requestUrl.origin
          }
        })()
        const baseUrl = sameOrigin(request.headers.get('origin'), requestUrl.origin)
          ? requestUrl.origin
          : configuredOrigin

        if (!sameOrigin(request.headers.get('origin'), baseUrl)) {
          return Response.json({ error: 'Invalid request origin.' }, { status: 403 })
        }

        const ip = request.headers.get('cf-connecting-ip') || 'local'
        if (!allowAttempt(ip)) {
          return Response.json(
            { error: 'Too many checkout attempts. Try again in a minute.' },
            { status: 429 },
          )
        }

        let payload: unknown
        try {
          const raw = await request.text()
          if (raw.length > 2_000) {
            return Response.json({ error: 'Request body is too large.' }, { status: 413 })
          }
          payload = JSON.parse(raw)
        } catch {
          return Response.json({ error: 'Invalid JSON body.' }, { status: 400 })
        }

        const parsed = checkoutSchema.safeParse(payload)
        if (!parsed.success) {
          return Response.json({ error: 'Choose a paid plan and billing interval.' }, { status: 400 })
        }

        try {
          const result = await createLandingCheckout({
            plan: parsed.data.plan,
            interval: parsed.data.interval,
            baseUrl,
          })
          return Response.json(result, { headers: { 'Cache-Control': 'no-store' } })
        } catch (error) {
          if (error instanceof BillingNotConfiguredError) {
            console.warn('Checkout requested before Dodo was configured')
            return Response.json(
              {
                error: 'not_configured',
                message: 'Pinloom Cloud checkout is opening with the first cohort of studios.',
              },
              { status: 503, headers: { 'Cache-Control': 'no-store' } },
            )
          }
          console.error('Dodo checkout creation failed', {
            name: error instanceof Error ? error.name : 'unknown',
          })
          return Response.json(
            { error: 'Could not start checkout. Try again in a moment.' },
            { status: 502, headers: { 'Cache-Control': 'no-store' } },
          )
        }
      },
    },
  },
})
