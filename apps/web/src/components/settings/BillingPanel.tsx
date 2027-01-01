import { Link, useNavigate } from '@tanstack/react-router'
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

import {
  ApiError,
  createCheckout,
  createPortal,
  errorMessage,
  normalizePlan,
  notifyCheckoutAbandoned,
  syncBilling,
  type BillingInterval,
  type PlanId,
} from '../../lib/dashboard-client'
import { PRO_PRICE, formatPrice, readBillingInterval, writeBillingInterval } from '../../lib/pricing'
import { site } from '../../lib/site'
import { useDashboard } from '../dashboard/DashboardShell'
import { formatDate, subscriptionStatusLabel } from '../dashboard/format'
import { InlineNotice, Spinner, StatusPill, type PillTone } from '../dashboard/ui'
import { EnterpriseContactModal } from '../EnterpriseContactModal'

export type CheckoutCode = 'success' | 'cancelled' | 'unavailable' | 'error'

export type BillingSearch = {
  checkout?: CheckoutCode
  plan?: 'pro'
  interval?: 'lifetime' | 'monthly'
  autostart?: string
  welcome?: string
}

const PRO_FEATURES = [
  'Unlimited projects and notes',
  'Unlimited client reviewers',
  'Automatic screenshots and integrations',
  'Team members and shared inbox',
  'AI agent access over MCP and REST',
]

const ENTERPRISE_FEATURES = [
  'Everything in Pro, plus:',
  'Dedicated Cloudflare deployment and data residency',
  'Custom contracts, DPA, and invoicing',
  'Priority engineering support and onboarding',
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
        body: 'Syncing your Pinloom Pro access with Dodo Payments. Includes a 7-day full refund.',
        showRefresh: true,
      }
    case 'cancelled':
      return {
        tone: 'info',
        title: 'Checkout cancelled',
        body: 'No charge was made. Activate Pro whenever your studio is ready.',
      }
    case 'unavailable':
      return {
        tone: 'warning',
        title: 'Checkout is not open yet',
        body: 'Paid checkout is not configured on this server yet. Nothing was charged.',
        showMail: true,
      }
    case 'error':
      return {
        tone: 'error',
        title: 'We could not start checkout',
        body: 'Try again from the Pro plan below, or email us and we will sort it out.',
        showMail: true,
      }
    default:
      if (welcome === '1') {
        return {
          tone: 'info',
          title: 'Activate Pro to open your workspace',
          body: 'Pay $19 once (regularly $29) for lifetime access, or $5/month (regularly $10). Includes a 7-day full refund.',
        }
      }
      return null
  }
}

function setupMailto(): string {
  const subject = 'Pinloom Pro plan ($19 one-time or $5/month)'
  const body = `Hi Pinloom team,\n\nI would like help setting up Pinloom Pro ($19 one-time or $5/month) for my studio.\n\nThanks!`
  return `mailto:${site.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

function planDisplayName(plan: PlanId, selfHosted: boolean): string {
  if (selfHosted) return 'Self-hosted (MIT)'
  if (plan === 'enterprise') return 'Enterprise'
  if (plan === 'pro') return 'Pro'
  return 'Not active'
}

export function BillingPanel({ search }: { search: BillingSearch }) {
  const navigate = useNavigate()
  const { me, refreshMe, notify } = useDashboard()

  const initialCode = useRef<CheckoutCode | undefined>(search.checkout).current
  const initialWelcome = useRef<string | undefined>(search.welcome).current
  const [notice, setNotice] = useState<BillingNotice | null>(() => initialNotice(initialCode, initialWelcome))
  const [busy, setBusy] = useState(false)
  const [portalBusy, setPortalBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [enterpriseOpen, setEnterpriseOpen] = useState(false)
  const initialSearchInterval = useRef(search.interval).current
  const hadSearchInterval = initialSearchInterval === 'lifetime' || initialSearchInterval === 'monthly'
  const [checkoutInterval, setCheckoutInterval] = useState<BillingInterval>(
    initialSearchInterval === 'monthly' ? 'monthly' : 'lifetime',
  )

  const plan = normalizePlan(me.workspace.plan)
  const isActive = plan === 'pro' || plan === 'enterprise'
  const selfHosted = me.isSelfHosted

  useEffect(() => {
    if (hadSearchInterval) return
    setCheckoutInterval(readBillingInterval())
  }, [hadSearchInterval])

  function chooseCheckoutInterval(next: BillingInterval) {
    setCheckoutInterval(next)
    writeBillingInterval(next)
  }

  useEffect(() => {
    if (!search.checkout && !search.welcome && !search.autostart && !search.plan) return
    navigate({ to: '/app/settings', search: { tab: 'billing' }, replace: true })
  }, [search.checkout, search.welcome, search.autostart, search.plan, navigate])

  useEffect(() => {
    if (initialCode === 'cancelled' && !selfHosted) {
      void notifyCheckoutAbandoned().catch(() => {
        // Best effort; the hourly scheduled job sends the reminder if this fails.
      })
    }
  }, [initialCode, selfHosted])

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
          body: 'Your workspace is unlocked.',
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
  const isLifetime = rawStatus === 'lifetime'
  const statusHealthy = isLifetime || rawStatus === 'active' || rawStatus === 'trialing' || rawStatus === 'on_trial'
  const statusLabel = selfHosted
    ? 'Self-hosted (MIT)'
    : subscription?.status
      ? subscriptionStatusLabel(subscription.status)
      : 'Not active'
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
    ? 'Every Pro feature is unlocked on this instance with no billing required.'
    : isLifetime
      ? 'Paid once. No recurring charges or renewals.'
      : subscription?.status && periodEnd
        ? subscription.cancelAtPeriodEnd
          ? `Cancels on ${periodEnd}. You keep access until then.`
          : statusHealthy
            ? `Renews on ${periodEnd}.`
            : `Current period ends ${periodEnd}.`
        : isActive
          ? 'Manage receipts and invoices in the Dodo Payments portal.'
          : 'Activate Pro for $19 one-time or $5/month to unlock the workspace, or self-host Pinloom for free.'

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
        notify('Still inactive. If you just paid, wait a moment and try again.')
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

  async function startCheckout(interval: BillingInterval = checkoutInterval) {
    if (busy) return
    setBusy(true)
    setCheckoutError(null)
    setUnavailable(false)
    try {
      const { checkoutUrl } = await createCheckout('pro', interval)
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
    <div className="d-settings-panel">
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

      <section className="d-settings-section" aria-labelledby="current-plan-title">
        <div className="d-settings-section-head">
          <h3 id="current-plan-title">{planDisplayName(plan, selfHosted)}</h3>
          <StatusPill tone={statusTone} dot>
            {statusLabel}
          </StatusPill>
        </div>
        <p className="d-settings-value">
          {selfHosted
            ? '$0 forever, hosted on your own infrastructure.'
            : plan === 'enterprise'
              ? 'Custom agreement with dedicated support and billing.'
              : plan === 'pro'
                ? isLifetime
                  ? `${formatPrice(PRO_PRICE.oneTime)} one-time - lifetime Cloud access.`
                  : 'Cloud Pro subscription active - manage billing and renewals in the Dodo Payments portal.'
                : `Not active - ${formatPrice(PRO_PRICE.oneTime)} one-time or ${formatPrice(PRO_PRICE.monthly)}/month unlocks Pro.`}
        </p>
        <p className="d-settings-meta">
          <CalendarDays size={14} aria-hidden="true" />
          {periodLine}
        </p>
        {refundEligibleUntil ? (
          <p className="d-settings-meta">
            <ShieldCheck size={14} aria-hidden="true" />
            Refund eligible through <strong>{refundEligibleUntil}</strong>.{' '}
            <Link to="/refund-policy" className="d-textlink">
              Refund policy
            </Link>
          </p>
        ) : null}
        <div className="d-settings-actions">
          {hasSubscription && !selfHosted ? (
            <button
              type="button"
              className="d-btn d-btn-secondary d-btn-sm"
              onClick={() => void handlePortal()}
              disabled={portalBusy}
            >
              {portalBusy ? <Spinner size={14} /> : <ExternalLink size={14} aria-hidden="true" />}
              {portalBusy ? 'Opening portal...' : 'Manage billing'}
            </button>
          ) : null}
          {!selfHosted && !isActive ? (
            <button
              type="button"
              className="d-btn d-btn-primary d-btn-sm"
              onClick={() => void startCheckout()}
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
      </section>

      <section className="d-settings-section" aria-label="Workspace usage">
        <div className="d-settings-table-wrap">
          <table className="d-settings-table">
            <thead>
              <tr>
                <th scope="col">Usage</th>
                <th scope="col">Current</th>
                <th scope="col">Plan limit</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Projects</td>
                <td>{me.usage.projects}</td>
                <td>{isActive ? 'Unlimited' : 'Inactive'}</td>
              </tr>
              <tr>
                <td>Notes this month</td>
                <td>{me.usage.notesThisMonth}</td>
                <td>{isActive ? 'Unlimited' : 'Inactive'}</td>
              </tr>
              <tr>
                <td>Integrations</td>
                <td>{me.usage.integrations}</td>
                <td>{isActive ? 'Unlimited' : 'Inactive'}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {selfHosted ? (
        <section className="d-settings-section" aria-labelledby="selfhost-active-title">
          <div className="d-settings-section-head">
            <h3 id="selfhost-active-title">
              <Server size={16} aria-hidden="true" />
              All Pro features are enabled
            </h3>
            <StatusPill tone="resolved">MIT Open Source</StatusPill>
          </div>
          <p className="d-settings-hint">No payment required on this self-hosted instance.</p>
        </section>
      ) : (
        <section id="plans" className="d-settings-section" aria-labelledby="plans-title">
          <div className="d-settings-section-head">
            <div>
              <h3 id="plans-title">Pro, Enterprise, or self-host free</h3>
              <p className="d-settings-hint">Prices in USD via Dodo Payments. 7-day full refund on every payment.</p>
            </div>
          </div>

          {unavailable ? (
            <InlineNotice
              tone="warning"
              title="Checkout is not open yet"
              onDismiss={() => setUnavailable(false)}
              action={
                <a href={setupMailto()} className="d-btn d-btn-primary d-btn-sm">
                  Email us to set it up
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              }
            >
              Nothing was charged. Email <strong>{site.email}</strong> to activate Pro ($19 one-time or $5/month).
            </InlineNotice>
          ) : null}

          {checkoutError ? (
            <InlineNotice tone="error" title="Checkout did not start" onDismiss={() => setCheckoutError(null)}>
              {checkoutError}
            </InlineNotice>
          ) : null}

          <div className="d-settings-plan-grid">
            <div className="d-settings-plan-option is-featured">
              <div className="d-settings-section-head">
                <h4>Pro</h4>
                {plan === 'pro' ? <StatusPill tone="ink">Current plan</StatusPill> : <StatusPill tone="coral">7-day refund</StatusPill>}
              </div>
              <p className="d-settings-hint">Everything a web studio needs for client reviews.</p>
              <div className="d-plan-interval" role="group" aria-label="Pro billing interval">
                <button
                  type="button"
                  aria-pressed={checkoutInterval === 'lifetime'}
                  className={checkoutInterval === 'lifetime' ? 'is-active' : ''}
                  onClick={() => chooseCheckoutInterval('lifetime')}
                >
                  One-time
                  <s aria-label={`Regular price ${formatPrice(PRO_PRICE.compareAt)}`}>
                    {formatPrice(PRO_PRICE.compareAt)}
                  </s>
                  <strong>{formatPrice(PRO_PRICE.oneTime)}</strong>
                </button>
                <button
                  type="button"
                  aria-pressed={checkoutInterval === 'monthly'}
                  className={checkoutInterval === 'monthly' ? 'is-active' : ''}
                  onClick={() => chooseCheckoutInterval('monthly')}
                >
                  Monthly
                  <s aria-label={`Regular price ${formatPrice(PRO_PRICE.monthlyCompareAt)}`}>
                    {formatPrice(PRO_PRICE.monthlyCompareAt)}
                  </s>
                  <strong>{formatPrice(PRO_PRICE.monthly)}/mo</strong>
                </button>
              </div>
              <div className="d-plan-price">
                <s
                  className="d-plan-compare"
                  aria-label={`Regular price ${formatPrice(
                    checkoutInterval === 'monthly' ? PRO_PRICE.monthlyCompareAt : PRO_PRICE.compareAt,
                  )}`}
                >
                  {formatPrice(checkoutInterval === 'monthly' ? PRO_PRICE.monthlyCompareAt : PRO_PRICE.compareAt)}
                </s>
                <span className="d-plan-amount">
                  {formatPrice(checkoutInterval === 'monthly' ? PRO_PRICE.monthly : PRO_PRICE.oneTime)}
                </span>
                <span className="d-plan-per">{checkoutInterval === 'monthly' ? '/ month' : 'one-time'}</span>
              </div>
              <p className="d-plan-billed">
                {checkoutInterval === 'monthly'
                  ? 'Billed monthly. Cancel anytime. 7-day full refund.'
                  : 'Pay once. Lifetime Cloud access, no renewals.'}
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
                    onClick={() => void startCheckout(checkoutInterval)}
                    disabled={busy}
                    aria-busy={busy || undefined}
                  >
                    {busy ? <Spinner size={15} /> : <Sparkles size={15} aria-hidden="true" />}
                    <span>
                      {busy
                        ? 'Opening checkout...'
                        : checkoutInterval === 'monthly'
                          ? `Start monthly - ${formatPrice(PRO_PRICE.monthly)}/mo`
                          : `Get Pro - ${formatPrice(PRO_PRICE.oneTime)}`}
                    </span>
                  </button>
                )}
              </div>
              <ul className="d-plan-features">
                {PRO_FEATURES.map((feature) => (
                  <li key={feature}>
                    <Check size={14} aria-hidden="true" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="d-settings-plan-option">
              <div className="d-settings-section-head">
                <h4>Enterprise</h4>
                <StatusPill tone="neutral">Custom</StatusPill>
              </div>
              <p className="d-settings-hint">Dedicated deployments, SLAs, and custom billing.</p>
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
                      <Check size={14} aria-hidden="true" />
                      <span>{feature}</span>
                    </li>
                  ),
                )}
              </ul>
            </div>
          </div>

          <div className="d-selfhost-strip">
            <div>
              <strong>Want Pinloom for free? Self-host it under MIT.</strong>
              <p>Run the full app, widget, and MCP server with one curl command.</p>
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
