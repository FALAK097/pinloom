import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Building2, CreditCard, History, KeyRound, Plug, UserRound, Users, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx } from '../components/dashboard/format'
import { ApiKeysPanel } from '../components/settings/ApiKeysPanel'
import { AuditPanel } from '../components/settings/AuditPanel'
import { BillingPanel, type BillingSearch, type CheckoutCode } from '../components/settings/BillingPanel'
import { IntegrationsPanel } from '../components/settings/IntegrationsPanel'
import { MembersPanel } from '../components/settings/MembersPanel'
import { ProfilePanel } from '../components/settings/ProfilePanel'
import { WorkspacePanel } from '../components/settings/WorkspacePanel'
import { normalizePlan } from '../lib/dashboard-client'

type SettingsTab = 'profile' | 'workspace' | 'billing' | 'members' | 'integrations' | 'api-keys' | 'audit'

type SettingsSearch = {
  tab?: SettingsTab
  checkout?: CheckoutCode
  plan?: 'pro'
  interval?: 'lifetime' | 'monthly' | 'annual'
  autostart?: string
  welcome?: string
}

const TABS: Array<{ id: SettingsTab; label: string; description: string; icon: LucideIcon }> = [
  { id: 'profile', label: 'Profile', description: 'Your personal details.', icon: UserRound },
  { id: 'workspace', label: 'Workspace', description: 'Name, plan, and usage.', icon: Building2 },
  { id: 'billing', label: 'Billing', description: 'Plan, payment, and usage.', icon: CreditCard },
  { id: 'members', label: 'Members', description: 'People and invites in this workspace.', icon: Users },
  { id: 'integrations', label: 'Integrations', description: 'Where new client notes are delivered.', icon: Plug },
  { id: 'api-keys', label: 'API keys', description: 'Access for agents and scripts.', icon: KeyRound },
  { id: 'audit', label: 'Audit', description: 'Recent workspace activity.', icon: History },
]

function validateSearch(search: Record<string, unknown>): SettingsSearch {
  const rawTab = typeof search.tab === 'string' ? search.tab : ''
  const tab = TABS.some((item) => item.id === rawTab) ? (rawTab as SettingsTab) : undefined
  const code = search.checkout
  const checkout: CheckoutCode | undefined =
    code === 'success' || code === 'cancelled' || code === 'unavailable' || code === 'error' ? code : undefined
  const interval =
    search.interval === 'lifetime' || search.interval === 'monthly' || search.interval === 'annual'
      ? search.interval
      : undefined
  return {
    ...(tab ? { tab } : {}),
    ...(checkout ? { checkout } : {}),
    ...(search.plan === 'pro' ? { plan: 'pro' as const } : {}),
    ...(interval ? { interval } : {}),
    ...(typeof search.autostart === 'string' ? { autostart: search.autostart } : {}),
    ...(typeof search.welcome === 'string' ? { welcome: search.welcome } : {}),
  }
}

export const Route = createFileRoute('/app/settings')({
  validateSearch,
  head: () => ({
    meta: [{ title: 'Settings | Pinloom' }],
  }),
  component: SettingsPage,
})

function SettingsPage() {
  const search = Route.useSearch()
  const navigate = useNavigate()
  const { me } = useDashboard()
  const plan = normalizePlan(me.workspace.plan)
  const active = me.isSelfHosted || plan === 'pro' || plan === 'enterprise'
  const requestedTab: SettingsTab = search.tab ?? 'profile'
  const activeTab: SettingsTab = active ? requestedTab : 'billing'

  useEffect(() => {
    if (active) return
    if (requestedTab === 'billing') return
    navigate({ to: '/app/settings', search: { tab: 'billing' }, replace: true })
  }, [active, requestedTab, navigate])

  const meta = TABS.find((item) => item.id === activeTab) ?? TABS[0]!
  const billingSearch: BillingSearch = {
    ...(search.checkout ? { checkout: search.checkout } : {}),
    ...(search.plan ? { plan: search.plan } : {}),
    ...(search.interval ? { interval: search.interval } : {}),
    ...(search.autostart ? { autostart: search.autostart } : {}),
    ...(search.welcome ? { welcome: search.welcome } : {}),
  }

  return (
    <div className="d-settings-page">
      <div className="d-settings-layout">
        <aside className="d-settings-side" aria-label="Settings navigation">
          <h1 className="d-settings-title">Settings</h1>
          <nav className="d-settings-nav" aria-label="Settings sections">
            {TABS.map((tab) => {
              const Icon = tab.icon
              const isActive = tab.id === activeTab
              const targetTab = active ? tab.id : 'billing'
              return (
                <Link
                  key={tab.id}
                  to="/app/settings"
                  search={{ tab: targetTab }}
                  className={cx('d-settings-nav-item', isActive && 'is-active')}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon size={16} aria-hidden="true" />
                  <span>{tab.label}</span>
                </Link>
              )
            })}
          </nav>
        </aside>

        <div className="d-settings-main">
          <header className="d-settings-content-head">
            <h2>{meta.label}</h2>
            <p>{meta.description}</p>
          </header>

          {activeTab === 'profile' ? <ProfilePanel /> : null}
          {activeTab === 'workspace' ? <WorkspacePanel /> : null}
          {activeTab === 'billing' ? <BillingPanel search={billingSearch} /> : null}
          {activeTab === 'members' ? <MembersPanel /> : null}
          {activeTab === 'integrations' ? <IntegrationsPanel /> : null}
          {activeTab === 'api-keys' ? <ApiKeysPanel plan={me.isSelfHosted ? 'pro' : plan} /> : null}
          {activeTab === 'audit' ? <AuditPanel /> : null}
        </div>
      </div>
    </div>
  )
}
