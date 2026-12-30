import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowUpRight,
  LifeBuoy,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'

import { AgentAccess } from '../components/dashboard/AgentAccess'
import { useDashboard } from '../components/dashboard/DashboardShell'
import { formatDate, initials, subscriptionStatusLabel } from '../components/dashboard/format'
import { ConfirmDialog, PageHeader, PlanTag, StatusPill, type PillTone } from '../components/dashboard/ui'
import { errorMessage, logout, normalizePlan } from '../lib/dashboard-client'
import { site } from '../lib/site'

export const Route = createFileRoute('/app/settings')({
  head: () => ({
    meta: [{ title: 'Settings | Pinloom' }],
  }),
  component: SettingsPage,
})

const PLAN_BLURB: Record<'none' | 'pro' | 'enterprise', string> = {
  none: 'Inactive on Pinloom Cloud. Activate Pro ($10/mo or $70/yr, 7-day refund policy) or self-host for free under MIT.',
  pro: 'Pro. Unlimited sites and notes, screenshots, every integration, team access, and AI agent access.',
  enterprise: 'Enterprise. Dedicated support, custom agreements, and unlimited access across your organization.',
}

function SettingsPage() {
  const { me, notify } = useDashboard()
  const navigate = useNavigate()
  const [signOutOpen, setSignOutOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  const plan = normalizePlan(me.workspace.plan)
  const planName = me.isSelfHosted ? 'Self-hosted (MIT)' : plan === 'enterprise' ? 'Enterprise' : plan === 'pro' ? 'Pro' : 'Inactive'
  const authMethods = me.user.authMethods
  const signInMethodLabel = authMethods?.google
    ? authMethods.password
      ? 'Email, password & Google'
      : 'Google'
    : 'Email and password'
  const signOutHint = authMethods?.google
    ? authMethods.password
      ? 'Sign back in with Google or your email and password.'
      : 'Sign back in with Google anytime.'
    : 'You will need your email and password to sign back in.'
  const subscription = me.workspace.subscription
  const rawStatus = (subscription?.status ?? '').toLowerCase()
  const statusHealthy = rawStatus === 'active' || rawStatus === 'trialing' || rawStatus === 'on_trial'
  const statusTone: PillTone = !subscription?.status ? 'neutral' : statusHealthy ? 'resolved' : 'coral'
  const periodEnd = subscription?.currentPeriodEnd ? formatDate(subscription.currentPeriodEnd) : null
  const periodLine =
    subscription?.status && periodEnd
      ? subscription.cancelAtPeriodEnd
        ? `Cancels on ${periodEnd}. You keep access until then.`
        : statusHealthy
          ? `Renews on ${periodEnd}.`
          : `Current period ends ${periodEnd}.`
      : null

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    setSignOutError(null)
    try {
      await logout()
      navigate({ to: '/login', replace: true })
    } catch (error) {
      const message = errorMessage(error, 'We could not sign you out. Try again.')
      setSignOutError(message)
      notify(message, 'error')
      setSigningOut(false)
    }
  }

  return (
    <div className="d-page">
      <PageHeader
        title="Settings"
        description="Your account, workspace, and plan at a glance."
      />

      <div className="d-settings-grid">
        <div className="d-settings-col">
          <section className="d-panel d-settings-card" aria-labelledby="settings-workspace">
            <div className="d-settings-card-head">
              <h2 id="settings-workspace">Workspace</h2>
              <p>The shared space for your projects, notes, and plan.</p>
            </div>
            <dl className="d-info-list">
              <div className="d-info-row">
                <dt>Workspace name</dt>
                <dd>{me.workspace.name}</dd>
              </div>
              <div className="d-info-row">
                <dt>Plan</dt>
                <dd>
                  <PlanTag plan={plan} />
                </dd>
              </div>
            </dl>
            <p className="d-settings-note">
              The workspace name is set when you sign up. Need it changed?{' '}
              <a
                className="d-textlink"
                href={`mailto:${site.email}?subject=${encodeURIComponent('Pinloom workspace name change')}`}
              >
                Email us
                <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            </p>
          </section>

          <section className="d-panel d-settings-card" aria-labelledby="settings-account">
            <div className="d-settings-card-head">
              <h2 id="settings-account">Account</h2>
              <p>The person signed in on this device.</p>
            </div>

            <div className="d-settings-identity">
              <span className="d-avatar d-avatar-lg d-avatar-ink" aria-hidden="true">
                {initials(me.user.name)}
              </span>
              <div>
                <strong>{me.user.name}</strong>
                <span>{me.user.email}</span>
              </div>
            </div>

            <dl className="d-info-list">
              <div className="d-info-row">
                <dt>Name</dt>
                <dd>{me.user.name}</dd>
              </div>
              <div className="d-info-row">
                <dt>Email</dt>
                <dd>{me.user.email}</dd>
              </div>
              <div className="d-info-row">
                <dt>Sign-in method</dt>
                <dd>{signInMethodLabel}</dd>
              </div>
            </dl>

            <div className="d-settings-actions">
              <button
                type="button"
                className="d-btn d-btn-secondary d-btn-sm"
                onClick={() => {
                  setSignOutError(null)
                  setSignOutOpen(true)
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                Sign out
              </button>
              <span className="d-hint">{signOutHint}</span>
            </div>
          </section>
        </div>

        <div className="d-settings-col">
          <section className="d-panel d-settings-card d-settings-plan" aria-labelledby="settings-plan">
            <div className="d-settings-card-head">
              <p className="d-eyebrow">Plan</p>
              <div className="d-settings-plan-title">
                <h2 id="settings-plan">{planName}</h2>
                <StatusPill tone={statusTone} dot>
                  {me.isSelfHosted ? 'MIT Edition' : subscription?.status ? subscriptionStatusLabel(subscription.status) : 'Inactive'}
                </StatusPill>
              </div>
            </div>
            <p className="d-settings-plan-blurb">{PLAN_BLURB[plan]}</p>
            {periodLine ? <p className="d-settings-plan-period">{periodLine}</p> : null}

            <dl className="d-plan-facts">
              <div>
                <dt>Projects</dt>
                <dd>
                  {me.usage.projects}
                  {me.limits.projects === null ? ' · Unlimited' : ` of ${me.limits.projects}`}
                </dd>
              </div>
              <div>
                <dt>Notes this month</dt>
                <dd>
                  {me.usage.notesThisMonth}
                  {me.limits.notesPerMonth === null ? ' · Unlimited' : ` of ${me.limits.notesPerMonth}`}
                </dd>
              </div>
              <div>
                <dt>Integrations</dt>
                <dd>
                  {me.usage.integrations}
                  {me.limits.integrations === null ? ' · Unlimited' : ` of ${me.limits.integrations}`}
                </dd>
              </div>
            </dl>

            <Link to="/app/billing" className="d-btn d-btn-primary d-btn-sm d-settings-plan-cta">
              {plan === 'none' && !me.isSelfHosted ? 'Activate Pro' : 'Manage plan'}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </section>

          <section className="d-panel d-settings-card" aria-labelledby="settings-help">
            <div className="d-settings-card-head">
              <h2 id="settings-help">Help and legal</h2>
              <p>Short reads, plain language.</p>
            </div>
            <ul className="d-link-stack">
              <li>
                <a href={`mailto:${site.email}`} className="d-help-link">
                  <span className="d-help-icon" aria-hidden="true">
                    <LifeBuoy size={16} />
                  </span>
                  <span className="d-help-text">
                    <strong>Email support</strong>
                    <em>{site.email}</em>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link to="/privacy" className="d-help-link">
                  <span className="d-help-icon" aria-hidden="true">
                    <ShieldCheck size={16} />
                  </span>
                  <span className="d-help-text">
                    <strong>Privacy policy</strong>
                    <em>What we store and why</em>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="d-help-link">
                  <span className="d-help-icon" aria-hidden="true">
                    <ShieldCheck size={16} />
                  </span>
                  <span className="d-help-text">
                    <strong>7-day refund policy</strong>
                    <em>Full refund within 7 days of payment</em>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
              <li>
                <Link to="/terms" className="d-help-link">
                  <span className="d-help-icon" aria-hidden="true">
                    <ShieldCheck size={16} />
                  </span>
                  <span className="d-help-text">
                    <strong>Terms of service</strong>
                    <em>The agreement for using Pinloom</em>
                  </span>
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <AgentAccess plan={me.isSelfHosted ? 'pro' : plan} />

      <ConfirmDialog
        open={signOutOpen}
        title="Sign out of Pinloom?"
        description="You will need your email and password to sign back in on this device."
        confirmLabel={signingOut ? 'Signing out...' : 'Sign out'}
        cancelLabel="Stay signed in"
        tone="primary"
        loading={signingOut}
        error={signOutError}
        onConfirm={() => void handleSignOut()}
        onClose={() => {
          if (!signingOut) {
            setSignOutOpen(false)
            setSignOutError(null)
          }
        }}
      />
    </div>
  )
}
