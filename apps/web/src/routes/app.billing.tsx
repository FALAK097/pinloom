import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx, formatDate, subscriptionStatusLabel } from '../components/dashboard/format'
import { ActionButton, InlineNotice, PageHeader, Spinner, StatusPill, type PillTone } from '../components/dashboard/ui'
import {
  ApiError,
  createCheckout,
  createPortal,
  errorMessage,
  normalizePlan,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from '../lib/dashboard-client'
import { site } from '../lib/site'

type CheckoutCode = 'success' | 'cancelled' | 'unavailable' | 'error'
type BillingSearch = { checkout?: CheckoutCode }

export const Route = createFileRoute('/app/billing')({
  validateSearch: (search: Record<string, unknown>): BillingSearch => {
    const code = search.checkout
    return {
      checkout: code === 'success' || code === 'cancelled' || code === 'unavailable' || code === 'error' ? code : undefined,
    }
  },
  head: () => ({
    meta: [{ title: 'Billing & plan | Pinloom Studio' }],
  }),
  component: BillingPage,
})

type PlanCard = {
  id: PlanId
  name: string
  monthly: number
  annualMonthly: number
  annualTotal: number
  blurb: string
  featured?: boolean
  features: string[]
}

const BILLING_PLANS: PlanCard[] = [
  {
    id: 'free',
    name: 'Free',
    monthly: 0,
    annualMonthly: 0,
    annualTotal: 0,
    blurb: 'One site and a light feedback loop.',
    features: ['1 site', '20 notes a month', '1 integration', 'Unlimited client reviewers'],
  },
  {
    id: 'studio',
    name: 'Studio',
    monthly: 19,
    annualMonthly: 15,
    annualTotal: 180,
    blurb: 'For freelancers and small studios with weekly reviews.',
    featured: true,
    features: [
      'Everything in Free, plus:',
      '5 sites',
      'Unlimited notes',
      'Email, Slack, and Google Chat',
      'Remove the Pinloom badge',
      'Fix packets for any AI agent',
    ],
  },
  {
    id: 'agency',
    name: 'Agency',
    monthly: 49,
    annualMonthly: 41,
    annualTotal: 490,
    blurb: 'For teams with a steady queue of client sites.',
    features: [
      'Everything in Studio, plus:',
      'Unlimited sites',
      'Composio app connections',
      'Email delivery through your own Gmail',
      'Priority email support',
    ],
  },
]

const PLAN_ORDER: Record<PlanId, number> = { free: 0, studio: 1, agency: 2 }

type BillingNotice = {
  tone: 'success' | 'info' | 'warning' | 'error'
  title: string
  body: string
  showMail?: boolean
  showRefresh?: boolean
}

function initialNotice(code: CheckoutCode | undefined): BillingNotice | null {
  switch (code) {
    case 'success':
      return {
        tone: 'success',
        title: 'Payment received',
        body: 'Thanks! Your plan will update shortly. If it still shows Free after a minute, refresh the plan status below.',
        showRefresh: true,
      }
    case 'cancelled':
      return {
        tone: 'info',
        title: 'Checkout cancelled',
        body: 'No charge was made. Pick a plan whenever your studio is ready.',
      }
    case 'unavailable':
      return {
        tone: 'warning',
        title: 'Your studio is ready. Checkout is not open yet.',
        body: 'Paid checkout is not switched on yet, so nothing was charged. Email us and we will set up your plan by hand.',
        showMail: true,
      }
    case 'error':
      return {
        tone: 'error',
        title: 'We could not start checkout',
        body: 'Your studio is ready. Try again from the plans below, or email us and we will sort it out.',
        showMail: true,
      }
    default:
      return null
  }
}

function setupMailto(plan?: PaidPlanId, interval?: BillingInterval): string {
  const planName = plan === 'agency' ? 'Agency' : plan === 'studio' ? 'Studio' : 'a paid'
  const cadence = interval === 'annual' ? 'annual' : 'monthly'
  const subject = plan ? `Pinloom ${planName} plan (${cadence})` : 'Pinloom plan setup'
  const body = plan
    ? `Hi Pinloom team,\n\nI would like to set up the ${planName} plan on ${cadence} billing for my studio.\n\nWorkspace name:\n\nThanks!`
    : 'Hi Pinloom team,\n\nI would like help setting up a paid plan for my studio.\n\nThanks!'
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

function UsageMeter({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const unlimited = limit === null
  const pct = unlimited ? 100 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100))
  const near = !unlimited && pct >= 80
  const valueText = unlimited ? `${used} used` : `${used} of ${limit}`

  return (
    <div className="d-meter">
      <div className="d-meter-head">
        <span className="d-meter-label">{label}</span>
        <span className={cx('d-meter-value', near && 'is-near')}>
          {valueText}
          <span className="d-meter-tag">{unlimited ? 'Unlimited' : `${pct}%`}</span>
        </span>
      </div>
      <div
        className={cx('d-meter-track', unlimited && 'is-unlimited')}
        role={unlimited ? undefined : 'progressbar'}
        aria-label={unlimited ? undefined : label}
        aria-valuemin={unlimited ? undefined : 0}
        aria-valuemax={unlimited ? undefined : limit}
        aria-valuenow={unlimited ? undefined : used}
        aria-valuetext={unlimited ? undefined : valueText}
      >
        <span
          className={cx('d-meter-fill', near && 'is-near', unlimited && 'is-unlimited')}
          style={{ width: unlimited ? '100%' : `${Math.max(used > 0 ? 4 : 0, pct)}%` }}
        />
      </div>
    </div>
  )
}

function BillingPage() {
  const search = Route.useSearch()
  const navigate = useNavigate()
  const { me, refreshMe, notify } = useDashboard()

  const initialCode = useRef<CheckoutCode | undefined>(search.checkout).current
  const [notice, setNotice] = useState<BillingNotice | null>(() => initialNotice(initialCode))
  const [interval, setInterval] = useState<BillingInterval>('monthly')
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [portalBusy, setPortalBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [unavailable, setUnavailable] = useState<{ plan: PaidPlanId; interval: BillingInterval } | null>(null)

  // Drop the checkout flag from the URL once it has been read into state.
  useEffect(() => {
    if (!search.checkout) return
    navigate({ to: '/app/billing', search: {}, replace: true })
  }, [search.checkout, navigate])

  // After a successful checkout, give the webhook a beat and refresh the plan.
  useEffect(() => {
    if (initialCode !== 'success') return
    const timer = window.setTimeout(() => {
      void refreshMe()
    }, 3500)
    return () => window.clearTimeout(timer)
  }, [initialCode, refreshMe])

  const plan = normalizePlan(me.workspace.plan)
  const planInfo = BILLING_PLANS.find((card) => card.id === plan) ?? BILLING_PLANS[0]!
  const subscription = me.workspace.subscription
  const hasSubscription = Boolean(subscription && (subscription.status || subscription.currentPeriodEnd))
  const rawStatus = (subscription?.status ?? '').toLowerCase()
  const statusHealthy = rawStatus === 'active' || rawStatus === 'trialing' || rawStatus === 'on_trial'
  const statusLabel = subscriptionStatusLabel(subscription?.status)
  const statusTone: PillTone =
    !subscription?.status ? 'neutral' : statusHealthy ? (subscription.cancelAtPeriodEnd ? 'butter' : 'resolved') : 'coral'
  const periodEnd = subscription?.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : null
  const periodLine =
    subscription?.status && periodEnd
      ? subscription.cancelAtPeriodEnd
        ? `Cancels on ${periodEnd}. You keep access until then.`
        : statusHealthy
          ? `Renews on ${periodEnd}.`
          : `Current period ends ${periodEnd}.`
      : null

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    const fresh = await refreshMe()
    setRefreshing(false)
    if (!fresh) {
      notify('We could not refresh your plan. Try again in a moment.', 'error')
      return
    }
    const freshPlan = normalizePlan(fresh.workspace.plan)
    if (freshPlan !== 'free') {
      setNotice({
        tone: 'success',
        title: `${freshPlan === 'agency' ? 'Agency' : 'Studio'} plan is active`,
        body: 'Your plan and limits are up to date.',
      })
    } else {
      notify('Still on Free. If you just paid, wait a moment and refresh again.')
    }
  }

  async function handlePortal() {
    if (portalBusy) return
    setPortalBusy(true)
    setCheckoutError(null)
    try {
      const { portalUrl } = await createPortal()
      window.location.assign(portalUrl)
    } catch (err) {
      setCheckoutError(errorMessage(err, 'We could not open the billing portal. Try again.'))
      setPortalBusy(false)
    }
  }

  async function startCheckout(target: PaidPlanId, selectedInterval: BillingInterval) {
    if (busyKey) return
    const key = `${target}-${selectedInterval}`
    setBusyKey(key)
    setCheckoutError(null)
    setUnavailable(null)
    try {
      const { checkoutUrl } = await createCheckout(target, selectedInterval)
      window.location.assign(checkoutUrl)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 503 || err.code === 'not_configured')) {
        setUnavailable({ plan: target, interval: selectedInterval })
      } else {
        setCheckoutError(errorMessage(err, 'We could not start checkout. Try again in a moment.'))
      }
      setBusyKey(null)
    }
  }

  function renderPlanAction(card: PlanCard) {
    if (card.id === plan) {
      return (
        <button type="button" className="d-btn d-btn-secondary d-plan-btn" disabled>
          Current plan
        </button>
      )
    }
    if (card.id === 'free') {
      return (
        <button type="button" className="d-btn d-btn-secondary d-plan-btn" disabled>
          Free plan
        </button>
      )
    }

    const target: PaidPlanId = card.id
    const busy = busyKey === `${target}-${interval}`
    const isUpgrade = PLAN_ORDER[target] > PLAN_ORDER[plan]

    if (isUpgrade) {
      return (
        <button
          type="button"
          className="d-btn d-btn-primary d-plan-btn"
          onClick={() => void startCheckout(target, interval)}
          disabled={Boolean(busyKey)}
          aria-busy={busy || undefined}
        >
          {busy ? <Spinner size={15} /> : <Sparkles size={15} aria-hidden="true" />}
          <span>{busy ? 'Opening checkout...' : plan === 'free' ? `Get ${card.name}` : `Upgrade to ${card.name}`}</span>
        </button>
      )
    }

    return (
      <button
        type="button"
        className="d-btn d-btn-secondary d-plan-btn"
        onClick={() => void handlePortal()}
        disabled={portalBusy || !hasSubscription}
      >
        <span>Switch in billing portal</span>
      </button>
    )
  }

  return (
    <div className="d-page">
      <PageHeader
        title="Billing & plan"
        description="Manage your plan, see this month's usage, and update payment details."
      />

      {notice ? (
        <InlineNotice
          tone={notice.tone}
          title={notice.title}
          icon={notice.tone === 'success' ? CheckCircle2 : notice.tone === 'info' ? Info : TriangleAlert}
          onDismiss={() => setNotice(null)}
          action={
            notice.showRefresh ? (
              <button
                type="button"
                className="d-btn d-btn-secondary d-btn-sm"
                onClick={() => void handleRefresh()}
                disabled={refreshing}
              >
                {refreshing ? <Spinner size={14} /> : <RefreshCw size={14} aria-hidden="true" />}
                <span>{refreshing ? 'Checking...' : 'Refresh plan status'}</span>
              </button>
            ) : notice.showMail ? (
              <a href={setupMailto()} className="d-btn d-btn-primary d-btn-sm">
                Email {site.email}
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            ) : undefined
          }
        >
          {notice.body}
        </InlineNotice>
      ) : null}

      <section className="d-plan-current" aria-labelledby="current-plan-title">
        <div className="d-plan-current-main">
          <p className="d-eyebrow">Current plan</p>
          <div className="d-plan-current-title">
            <h2 id="current-plan-title">{planInfo.name}</h2>
            <StatusPill tone={statusTone} dot>
              {subscription?.status ? statusLabel : 'Free forever'}
            </StatusPill>
          </div>
          <p className="d-plan-current-line">
            {plan === 'free'
              ? '$0. No card on file.'
              : `$${planInfo.monthly}/month, or $${planInfo.annualMonthly}/month billed yearly.`}
          </p>
          {periodLine ? (
            <p className="d-plan-period">
              <CalendarDays size={14} aria-hidden="true" />
              {periodLine}
            </p>
          ) : (
            <p className="d-plan-period">
              <CalendarDays size={14} aria-hidden="true" />
              {plan === 'free'
                ? 'Upgrade whenever your studio needs more room.'
                : 'Manage renewal and payment details in the billing portal.'}
            </p>
          )}
          <div className="d-plan-current-actions">
            {hasSubscription ? (
              <ActionButton
                variant="secondary"
                size="sm"
                icon={ExternalLink}
                loading={portalBusy}
                onClick={() => void handlePortal()}
              >
                {portalBusy ? 'Opening portal...' : 'Manage billing'}
              </ActionButton>
            ) : null}
            {plan === 'free' ? (
              <a href="#plans" className="d-btn d-btn-primary d-btn-sm">
                Compare plans
              </a>
            ) : null}
          </div>
        </div>

        <div className="d-plan-usage" aria-label="Plan usage">
          <UsageMeter label="Projects" used={me.usage.projects} limit={me.limits.projects} />
          <UsageMeter label="Notes this month" used={me.usage.notesThisMonth} limit={me.limits.notesPerMonth} />
          <UsageMeter label="Integrations" used={me.usage.integrations} limit={me.limits.integrations} />
        </div>
      </section>

      <section id="plans" className="d-plans" aria-labelledby="plans-title">
        <div className="d-plans-head">
          <div>
            <p className="d-eyebrow">Plans</p>
            <h2 id="plans-title">Pick the room your studio needs.</h2>
            <p>Unlimited client reviewers on every plan. Prices in USD, taxes handled at checkout.</p>
          </div>
          <div className="d-billing-toggle" role="group" aria-label="Billing interval">
            <button
              type="button"
              aria-pressed={interval === 'monthly'}
              className={cx(interval === 'monthly' && 'is-active')}
              onClick={() => setInterval('monthly')}
            >
              Monthly
            </button>
            <button
              type="button"
              aria-pressed={interval === 'annual'}
              className={cx(interval === 'annual' && 'is-active')}
              onClick={() => setInterval('annual')}
            >
              Annual
              <span>save up to 21%</span>
            </button>
          </div>
        </div>

        {unavailable ? (
          <InlineNotice
            tone="warning"
            title="Checkout is not open yet"
            onDismiss={() => setUnavailable(null)}
            action={
              <a href={setupMailto(unavailable.plan, unavailable.interval)} className="d-btn d-btn-primary d-btn-sm">
                Email us to set it up
                <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            }
          >
            Your studio is ready and nothing was charged. Email <strong>{site.email}</strong> and we will set up{' '}
            {unavailable.plan === 'agency' ? 'Agency' : 'Studio'} on {unavailable.interval === 'annual' ? 'annual' : 'monthly'}{' '}
            billing by hand.
          </InlineNotice>
        ) : null}

        {checkoutError ? (
          <InlineNotice tone="error" title="Checkout did not start" onDismiss={() => setCheckoutError(null)}>
            {checkoutError}
          </InlineNotice>
        ) : null}

        <div className="d-plan-grid">
          {BILLING_PLANS.map((card) => {
            const isCurrent = card.id === plan
            const price = interval === 'annual' ? card.annualMonthly : card.monthly
            const billingLine =
              card.id === 'free'
                ? 'No card needed.'
                : interval === 'annual'
                  ? `$${card.annualTotal} billed once a year. Save $${card.monthly * 12 - card.annualTotal}.`
                  : 'Billed monthly. Cancel anytime.'

            return (
              <article
                key={card.id}
                className={cx('d-plan-card', card.featured && 'is-featured', isCurrent && 'is-current')}
              >
                <div className="d-plan-card-top">
                  <h3>{card.name}</h3>
                  {isCurrent ? (
                    <StatusPill tone="ink">Current plan</StatusPill>
                  ) : card.featured ? (
                    <StatusPill tone="coral">Most studios</StatusPill>
                  ) : null}
                </div>
                <p className="d-plan-blurb">{card.blurb}</p>

                <div className="d-plan-price">
                  <span className="d-plan-amount">${price}</span>
                  <span className="d-plan-per">
                    {card.id === 'free' ? 'forever' : interval === 'annual' ? '/ mo, billed yearly' : '/ month'}
                  </span>
                </div>
                <p className="d-plan-billed">{billingLine}</p>

                <div className="d-plan-action">{renderPlanAction(card)}</div>

                <ul className="d-plan-features">
                  {card.features.map((feature) =>
                    feature.endsWith(':') ? (
                      <li key={feature} className="d-plan-inherit">
                        {feature}
                      </li>
                    ) : (
                      <li key={feature}>
                        <Check size={14} strokeWidth={2.8} aria-hidden="true" />
                        <span>{feature}</span>
                      </li>
                    ),
                  )}
                </ul>
              </article>
            )
          })}
        </div>

        <p className="d-plans-foot">
          Need invoices, VAT details, or a plan change?{' '}
          <a className="d-textlink" href={setupMailto()}>
            Email {site.email}
          </a>
        </p>
      </section>
    </div>
  )
}
