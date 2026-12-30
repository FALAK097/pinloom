import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  RefreshCw,
  Server,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx, formatDate, subscriptionStatusLabel } from '../components/dashboard/format'
import { ActionButton, InlineNotice, PageHeader, Spinner, StatusPill, type PillTone } from '../components/dashboard/ui'
import { EnterpriseContactModal } from '../components/EnterpriseContactModal'
import {
  ApiError,
  createCheckout,
  createPortal,
  errorMessage,
  normalizePlan,
  syncBilling,
  type BillingInterval,
} from '../lib/dashboard-client'
import { PRO_PRICE, formatPrice } from '../lib/pricing'
import { site } from '../lib/site'

type CheckoutCode = 'success' | 'cancelled' | 'unavailable' | 'error'
type BillingSearch = {
  checkout?: CheckoutCode
  plan?: 'pro'
  interval?: BillingInterval
  autostart?: string
  welcome?: string
}

export const Route = createFileRoute('/app/billing')({
  validateSearch: (search: Record<string, unknown>): BillingSearch => {
    const code = search.checkout
    return {
      checkout:
        code === 'success' || code === 'cancelled' || code === 'unavailable' || code === 'error' ? code : undefined,
      plan: search.plan === 'pro' ? 'pro' : undefined,
      interval: search.interval === 'monthly' || search.interval === 'annual' ? search.interval : undefined,
      autostart: typeof search.autostart === 'string' ? search.autostart : undefined,
      welcome: typeof search.welcome === 'string' ? search.welcome : undefined,
    }
  },
  head: () => ({
    meta: [{ title: 'Billing & plan | Pinloom' }],
  }),
  component: BillingPage,
})

const PRO_FEATURES = [
  'Unlimited sites and notes',
  'Unlimited client reviewers (no login)',
  'Automatic page screenshots on every note',
  'Email, Slack, Google Chat & Composio apps',
  'Unlimited team members & shared inbox',
  'Markdown fix packets & remote MCP server',
  'Remove the Powered by Pinloom badge',
]

const ENTERPRISE_FEATURES = [
  'Everything in Pro, plus:',
  'Dedicated Cloudflare deployment & data residency',
  'Custom contracts, DPA, and invoicing',
  'Priority engineering support & onboarding',
  'Custom SSO & security review assistance',
]

type BillingNotice = {
  tone: 'success' | 'info' | 'warning' | 'error'
  title: string
  body: string
  showMail?: boolean
  showRefresh?: boolean
}

function initialNotice(code: CheckoutCode | undefined, welcome?: string): BillingNotice | null {
  switch (code) {
    case 'success':
      return {
        tone: 'success',
        title: 'Payment received',
        body: 'Syncing your subscription with Dodo Payments. Every payment is covered by our 7-day full refund policy.',
        showRefresh: true,
      }
    case 'cancelled':
      return {
        tone: 'info',
        title: 'Checkout cancelled',
        body: 'No charge was made. Activate Pro whenever your studio is ready — or self-host for free under MIT.',
      }
    case 'unavailable':
      return {
        tone: 'warning',
        title: 'Checkout is not open yet',
        body: 'Paid checkout is not configured on this server yet, so nothing was charged. Email us and we will set up your plan.',
        showMail: true,
      }
    case 'error':
      return {
        tone: 'error',
        title: 'We could not start checkout',
        body: 'Try starting checkout from the Pro card below, or email us and we will sort it out right away.',
        showMail: true,
      }
    default:
      if (welcome === '1') {
        return {
          tone: 'info',
          title: 'Welcome to Pinloom — activate your workspace',
          body: 'Pick Pro monthly ($10/mo) or annual ($70/yr) backed by a 7-day full refund policy. Prefer free? Self-host our MIT codebase with one curl command or on Cloudflare.',
        }
      }
      return null
  }
}

function setupMailto(interval?: BillingInterval): string {
  const cadence = interval === 'annual' ? 'annual' : 'monthly'
  const subject = `Pinloom Pro plan (${cadence})`
  const body = `Hi Pinloom team,\n\nI would like help setting up Pinloom Pro (${cadence}) for my studio.\n\nThanks!`
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

function BillingPage() {
  const search = Route.useSearch()
  const navigate = useNavigate()
  const { me, refreshMe, notify } = useDashboard()

  const initialCode = useRef<CheckoutCode | undefined>(search.checkout).current
  const initialWelcome = useRef<string | undefined>(search.welcome).current
  const [notice, setNotice] = useState<BillingNotice | null>(() => initialNotice(initialCode, initialWelcome))
  const [interval, setInterval] = useState<BillingInterval>(search.interval ?? 'annual')
  const [busy, setBusy] = useState(false)
  const [portalBusy, setPortalBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [enterpriseOpen, setEnterpriseOpen] = useState(false)

  const plan = normalizePlan(me.workspace.plan)
  const isActive = plan === 'pro' || plan === 'enterprise'
  const selfHosted = me.isSelfHosted

  // Clear one-shot query flags cleanly.
  useEffect(() => {
    if (!search.checkout && !search.welcome && !search.autostart) return
    navigate({ to: '/app/billing', search: {}, replace: true })
  }, [search.checkout, search.welcome, search.autostart, navigate])

  // Immediately sync with Dodo Payments on return from checkout.
  useEffect(() => {
    if (initialCode !== 'success' || selfHosted) return
    let cancelled = false
    const runSync = async () => {
      try {
        await syncBilling()
      } catch {
        // Webhook handles activation if direct sync encounters a transient issue.
      }
      if (cancelled) return
      const fresh = await refreshMe()
      if (cancelled) return
      if (fresh && (normalizePlan(fresh.workspace.plan) === 'pro' || normalizePlan(fresh.workspace.plan) === 'enterprise')) {
        setNotice({
          tone: 'success',
          title: 'Pinloom Pro is active',
          body: 'Your workspace is unlocked with unlimited sites, notes, screenshots, team members, and MCP.',
        })
      }
    }
    void runSync()
    const retry = window.setTimeout(() => void runSync(), 3500)
    return () => {
      cancelled = true
      window.clearTimeout(retry)
    }
  }, [initialCode, refreshMe, selfHosted])

  const subscription = me.workspace.subscription
  const hasSubscription = Boolean(subscription && (subscription.status || subscription.currentPeriodEnd))
  const rawStatus = (subscription?.status ?? '').toLowerCase()
  const statusHealthy = rawStatus === 'active' || rawStatus === 'trialing' || rawStatus === 'on_trial'
  const statusLabel = selfHosted ? 'Self-hosted (MIT)' : subscription?.status ? subscriptionStatusLabel(subscription.status) : 'Not active'
  const statusTone: PillTone = selfHosted
    ? 'resolved'
    : !isActive
      ? 'butter'
      : statusHealthy
        ? subscription?.cancelAtPeriodEnd
          ? 'butter'
          : 'resolved'
        : 'coral'
  const periodEnd = subscription?.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : null
  const refundEligibleUntil = subscription?.refundEligibleUntil ? formatDate(subscription.refundEligibleUntil) : null
  const periodLine = selfHosted
    ? 'Running with SELF_HOSTED=true. Every Pro feature is unlocked with no billing required.'
    : subscription?.status && periodEnd
      ? subscription.cancelAtPeriodEnd
        ? `Cancels on ${periodEnd}. You keep full access until then.`
        : statusHealthy
          ? `Renews on ${periodEnd}.`
          : `Current period ends ${periodEnd}.`
      : isActive
        ? 'Manage renewals and invoices in the Dodo Payments customer portal.'
        : 'Activate Pro for managed hosting, or self-host Pinloom for free with one curl command or on your own Cloudflare account.'

  async function handleRefresh() {
    if (refreshing) return
    setRefreshing(true)
    try {
      try {
        await syncBilling()
      } catch {
        // Fallback to me refresh.
      }
      const fresh = await refreshMe()
      if (!fresh) {
        notify('We could not refresh your plan. Try again in a moment.', 'error')
        return
      }
      const freshPlan = normalizePlan(fresh.workspace.plan)
      if (freshPlan === 'pro' || freshPlan === 'enterprise') {
        setNotice({
          tone: 'success',
          title: `${freshPlan === 'enterprise' ? 'Enterprise' : 'Pro'} plan is active`,
          body: 'Your workspace is unlocked and ready.',
        })
      } else {
        notify('Still inactive. If you just paid, wait a moment and click refresh again.')
      }
    } finally {
      setRefreshing(false)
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
    } finally {
      setPortalBusy(false)
    }
  }

  async function startCheckout(selectedInterval: BillingInterval) {
    if (busy) return
    setBusy(true)
    setCheckoutError(null)
    setUnavailable(false)
    try {
      const { checkoutUrl } = await createCheckout('pro', selectedInterval)
      window.location.assign(checkoutUrl)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 503 || err.code === 'not_configured')) {
        setUnavailable(true)
      } else {
        setCheckoutError(errorMessage(err, 'We could not start checkout. Try again in a moment.'))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="d-page">
      <PageHeader
        title="Billing & plan"
        description={
          selfHosted
            ? 'This is a self-hosted MIT Pinloom deployment with all Pro features unlocked.'
            : 'Manage your Pinloom Cloud subscription, 7-day refund coverage, and payment portal.'
        }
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
                <span>{refreshing ? 'Checking...' : 'Sync plan status'}</span>
              </button>
            ) : notice.showMail ? (
              <a href={setupMailto(interval)} className="d-btn d-btn-primary d-btn-sm">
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
          <p className="d-eyebrow">Current workspace status</p>
          <div className="d-plan-current-title">
            <h2 id="current-plan-title">
              {selfHosted ? 'Self-hosted (MIT)' : plan === 'enterprise' ? 'Enterprise' : plan === 'pro' ? 'Pro' : 'Subscription required'}
            </h2>
            <StatusPill tone={statusTone} dot>
              {statusLabel}
            </StatusPill>
          </div>
          <p className="d-plan-current-line">
            {selfHosted
              ? '$0 forever · hosted on your own infrastructure.'
              : plan === 'enterprise'
                ? 'Custom agreement with dedicated support and billing.'
                : plan === 'pro'
                  ? `${formatPrice(PRO_PRICE.monthly)}/month, or ${formatPrice(PRO_PRICE.annualTotal)} a year.`
                  : 'Pinloom Cloud has no free tier. Activate Pro ($10/mo or $70/yr) or self-host for free.'}
          </p>
          <p className="d-plan-period">
            <CalendarDays size={14} aria-hidden="true" />
            {periodLine}
          </p>
          {refundEligibleUntil ? (
            <p className="d-plan-period">
              <ShieldCheck size={14} aria-hidden="true" />
              Covered by our 7-day full refund policy through <strong>{refundEligibleUntil}</strong>.{' '}
              <Link to="/refund-policy" className="d-textlink">
                Refund policy
              </Link>
            </p>
          ) : null}
          <div className="d-plan-current-actions">
            {hasSubscription && !selfHosted ? (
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
            {!selfHosted && !isActive ? (
              <button
                type="button"
                className="d-btn d-btn-primary d-btn-sm"
                onClick={() => void startCheckout(interval)}
                disabled={busy}
              >
                {busy ? <Spinner size={14} /> : <Sparkles size={14} aria-hidden="true" />}
                <span>{busy ? 'Opening checkout...' : 'Activate Pro'}</span>
              </button>
            ) : null}
            {!selfHosted ? (
              <button
                type="button"
                className="d-btn d-btn-ghost d-btn-sm"
                onClick={() => void handleRefresh()}
                disabled={refreshing}
              >
                <RefreshCw size={13} aria-hidden="true" />
                {refreshing ? 'Syncing...' : 'Sync status'}
              </button>
            ) : null}
          </div>
        </div>

        <div className="d-plan-usage" aria-label="Workspace counts">
          <div className="d-meter">
            <div className="d-meter-head">
              <span className="d-meter-label">Projects</span>
              <span className="d-meter-value">{me.usage.projects} {isActive ? '· Unlimited' : '· Inactive'}</span>
            </div>
          </div>
          <div className="d-meter">
            <div className="d-meter-head">
              <span className="d-meter-label">Notes this month</span>
              <span className="d-meter-value">{me.usage.notesThisMonth} {isActive ? '· Unlimited' : '· Inactive'}</span>
            </div>
          </div>
          <div className="d-meter">
            <div className="d-meter-head">
              <span className="d-meter-label">Integrations</span>
              <span className="d-meter-value">{me.usage.integrations} {isActive ? '· Unlimited' : '· Inactive'}</span>
            </div>
          </div>
        </div>
      </section>

      {selfHosted ? (
        <section className="d-panel" style={{ padding: '1.75rem' }}>
          <div className="d-plan-card-top">
            <h3>
              <Server size={18} style={{ display: 'inline', marginRight: 8, verticalAlign: '-3px' }} aria-hidden="true" />
              All Pro features are enabled
            </h3>
            <StatusPill tone="resolved">MIT Open Source</StatusPill>
          </div>
          <p className="d-plan-blurb" style={{ marginTop: 8 }}>
            Your instance is running in self-hosted mode. You have unlimited projects, notes, automatic screenshots,
            team members, Composio integrations, badge removal, and remote MCP access with no payment required.
          </p>
        </section>
      ) : (
        <section id="plans" className="d-plans" aria-labelledby="plans-title">
          <div className="d-plans-head">
            <div>
              <p className="d-eyebrow">Plans</p>
              <h2 id="plans-title">Pro or Enterprise — plus free MIT self-hosting.</h2>
              <p>Prices in USD via Dodo Payments. Every payment carries a 7-day full refund policy.</p>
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
                <span>save $50</span>
              </button>
            </div>
          </div>

          {unavailable ? (
            <InlineNotice
              tone="warning"
              title="Checkout is not open yet"
              onDismiss={() => setUnavailable(false)}
              action={
                <a href={setupMailto(interval)} className="d-btn d-btn-primary d-btn-sm">
                  Email us to set it up
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              }
            >
              Nothing was charged. Email <strong>{site.email}</strong> and we will activate Pro on{' '}
              {interval === 'annual' ? 'annual' : 'monthly'} billing.
            </InlineNotice>
          ) : null}

          {checkoutError ? (
            <InlineNotice tone="error" title="Checkout did not start" onDismiss={() => setCheckoutError(null)}>
              {checkoutError}
            </InlineNotice>
          ) : null}

          <div className="d-plan-grid">
            <article className={cx('d-plan-card is-featured', plan === 'pro' && 'is-current')}>
              <div className="d-plan-card-top">
                <h3>Pro</h3>
                {plan === 'pro' ? (
                  <StatusPill tone="ink">Current plan</StatusPill>
                ) : (
                  <StatusPill tone="coral">7-day refund</StatusPill>
                )}
              </div>
              <p className="d-plan-blurb">Everything a web studio needs for client reviews.</p>

              <div className="d-plan-price">
                <span className="d-plan-amount">
                  {formatPrice(interval === 'annual' ? PRO_PRICE.annualMonthly : PRO_PRICE.monthly)}
                </span>
                <span className="d-plan-per">{interval === 'annual' ? '/ mo, billed yearly' : '/ month'}</span>
              </div>
              <p className="d-plan-billed">
                {interval === 'annual'
                  ? `$${PRO_PRICE.annualTotal} billed once a year. Save $50.`
                  : 'Billed monthly. Cancel anytime.'}
              </p>

              <div className="d-plan-action">
                {plan === 'pro' ? (
                  <button type="button" className="d-btn d-btn-secondary d-plan-btn" disabled>
                    Current plan
                  </button>
                ) : (
                  <button
                    type="button"
                    className="d-btn d-btn-primary d-plan-btn"
                    onClick={() => void startCheckout(interval)}
                    disabled={busy}
                    aria-busy={busy || undefined}
                  >
                    {busy ? <Spinner size={15} /> : <Sparkles size={15} aria-hidden="true" />}
                    <span>{busy ? 'Opening checkout...' : 'Get Pro'}</span>
                  </button>
                )}
              </div>

              <ul className="d-plan-features">
                {PRO_FEATURES.map((feature) => (
                  <li key={feature}>
                    <Check size={14} strokeWidth={2.8} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className={cx('d-plan-card', plan === 'enterprise' && 'is-current')}>
              <div className="d-plan-card-top">
                <h3>Enterprise</h3>
                <StatusPill tone="neutral">Custom</StatusPill>
              </div>
              <p className="d-plan-blurb">Dedicated deployments, SLAs, custom billing, and security support.</p>

              <div className="d-plan-price">
                <span className="d-plan-amount">Custom</span>
                <span className="d-plan-per">for your team</span>
              </div>
              <p className="d-plan-billed">Tailored contract, DPA, and invoicing.</p>

              <div className="d-plan-action">
                <button
                  type="button"
                  className="d-btn d-btn-secondary d-plan-btn"
                  onClick={() => setEnterpriseOpen(true)}
                >
                  <Building2 size={15} aria-hidden="true" />
                  <span>Contact us</span>
                </button>
              </div>

              <ul className="d-plan-features">
                {ENTERPRISE_FEATURES.map((feature) =>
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
          </div>

          <div className="d-selfhost-strip">
            <div>
              <strong>Want Pinloom for free? Self-host it under MIT.</strong>
              <p>Self-host the full app, widget, and remote MCP server with one curl command or on your own Cloudflare account with all Pro features unlocked.</p>
            </div>
            <Link to="/self-host" className="d-btn d-btn-secondary d-btn-sm">
              Self-hosting guide
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>

          <p className="d-plans-foot">
            <Link className="d-textlink" to="/refund-policy">
              7-day full refund policy
            </Link>{' '}
            · Need invoices or VAT details?{' '}
            <a className="d-textlink" href={setupMailto()}>
              Email {site.email}
            </a>
          </p>
        </section>
      )}

      <EnterpriseContactModal open={enterpriseOpen} onClose={() => setEnterpriseOpen(false)} />
    </div>
  )
}
