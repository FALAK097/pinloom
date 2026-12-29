import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Hash,
  Mail,
  MessageSquareText,
  Plug,
  Send,
  Trash2,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import {
  cx,
  formatDate,
  integrationLabel,
  validateEmail,
} from '../components/dashboard/format'
import {
  ActionButton,
  InlineNotice,
  PageHeader,
  Spinner,
  StatusPill,
} from '../components/dashboard/ui'
import {
  ApiError,
  createIntegration,
  deleteIntegration,
  errorMessage,
  listIntegrations,
  normalizePlan,
  testIntegration,
  type Integration,
  type IntegrationKind,
} from '../lib/dashboard-client'

export const Route = createFileRoute('/app/integrations')({
  head: () => ({
    meta: [{ title: 'Integrations | Pinloom' }],
  }),
  component: IntegrationsPage,
})

type KindMeta = {
  kind: IntegrationKind
  title: string
  blurb: string
  icon: LucideIcon
  tile: string
}

const KINDS: KindMeta[] = [
  {
    kind: 'email',
    title: 'Email',
    blurb: 'Send a short summary of each new note round to your inbox.',
    icon: Mail,
    tile: 'butter',
  },
  {
    kind: 'slack',
    title: 'Slack',
    blurb: 'Post new notes to a channel through an incoming webhook.',
    icon: Hash,
    tile: 'lilac',
  },
  {
    kind: 'google_chat',
    title: 'Google Chat',
    blurb: 'Drop new notes into a Chat space through a webhook.',
    icon: MessageSquareText,
    tile: 'mint',
  },
]

const KIND_BY_ID: Record<IntegrationKind, KindMeta> = {
  email: KINDS[0]!,
  slack: KINDS[1]!,
  google_chat: KINDS[2]!,
}

function normalizeKind(kind: string): IntegrationKind | null {
  return kind === 'email' || kind === 'slack' || kind === 'google_chat' ? kind : null
}

type ComposioApp = {
  slug: string
  name: string
  description: string
  connected: boolean
  status: string | null
  config: Record<string, string>
  actionConfigured?: boolean
}

const COMPOSIO_APPS: Array<{ slug: string; name: string; blurb: string; mark: string; tone: string }> = [
  { slug: 'gmail', name: 'Gmail', blurb: 'Send feedback email from your inbox', mark: 'M', tone: 'coral' },
  { slug: 'slack', name: 'Slack', blurb: 'Post a round summary to a channel', mark: 'S', tone: 'mint' },
  { slug: 'linear', name: 'Linear', blurb: 'Create issues from new notes', mark: 'L', tone: 'iris' },
  { slug: 'github', name: 'GitHub', blurb: 'Open issues in your repo', mark: 'GH', tone: 'ink' },
  { slug: 'notion', name: 'Notion', blurb: 'Add rows to a database', mark: 'N', tone: 'paper' },
  { slug: 'jira', name: 'Jira', blurb: 'File tickets for your team', mark: 'J', tone: 'sky' },
]

const COMPOSIO_APP_META: Record<string, { mark: string; tone: string }> = {
  gmail: { mark: 'M', tone: 'coral' },
  slack: { mark: 'S', tone: 'mint' },
  linear: { mark: 'L', tone: 'iris' },
  github: { mark: 'GH', tone: 'ink' },
  notion: { mark: 'N', tone: 'paper' },
  jira: { mark: 'J', tone: 'sky' },
}

type ComposioConfigField = {
  key: string
  label: string
  placeholder: string
  hint?: string
  optional?: boolean
}

const COMPOSIO_CONFIG_FIELDS: Record<string, ComposioConfigField[]> = {
  github: [
    {
      key: 'repository',
      label: 'Repository',
      placeholder: 'owner/repo',
      hint: 'Use the owner and repo from your GitHub URL, like studio/website.',
    },
  ],
  linear: [
    {
      key: 'teamId',
      label: 'Team ID',
      placeholder: 'T_... or team UUID',
      hint: 'In Linear, open Settings then Teams. Copy the team ID.',
    },
  ],
  notion: [
    {
      key: 'databaseId',
      label: 'Database ID',
      placeholder: '32 character database ID',
      hint: 'Open the database in Notion and copy the 32 character ID from its link.',
    },
  ],
  jira: [
    {
      key: 'projectKey',
      label: 'Project key',
      placeholder: 'PROJ',
      hint: 'The short key that starts each issue, like PROJ.',
    },
    {
      key: 'issueType',
      label: 'Issue type',
      placeholder: 'Task',
      hint: 'Optional. Bug, Task, or Story. Defaults to Task.',
      optional: true,
    },
    {
      key: 'cloudId',
      label: 'Cloud ID',
      placeholder: 'Optional',
      hint: 'Optional. Most teams can leave this blank.',
      optional: true,
    },
  ],
  slack: [
    {
      key: 'channel',
      label: 'Channel',
      placeholder: 'C0123456789 or general',
      hint: 'Use a channel name or ID. Pinloom sends one summary per new round.',
    },
  ],
}

function composioInitialValues(slug: string, config: Record<string, string> | undefined): Record<string, string> {
  const source = config ?? {}
  if (slug === 'github') {
    return { repository: source.owner && source.repo ? `${source.owner}/${source.repo}` : '' }
  }
  if (slug === 'linear') return { teamId: source.teamId ?? '' }
  if (slug === 'notion') return { databaseId: source.databaseId ?? '' }
  if (slug === 'jira') {
    return { projectKey: source.projectKey ?? '', issueType: source.issueType ?? '', cloudId: source.cloudId ?? '' }
  }
  if (slug === 'slack') return { channel: source.channel ?? '' }
  return {}
}

function buildComposioConfig(
  slug: string,
  values: Record<string, string>,
): { config?: Record<string, string>; error?: string } {
  const read = (key: string) => (values[key] ?? '').trim()
  if (slug === 'github') {
    const repository = read('repository')
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/\/+$/, '')
    const parts = repository.split('/')
    if (parts.length !== 2 || !parts[0] || !parts[1]) {
      return { error: 'Enter the repository as owner/repo, like studio/website.' }
    }
    const owner = parts[0]
    const repo = parts[1]
    if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(owner)) {
      return { error: 'That GitHub owner does not look right. Use letters, numbers, or dashes.' }
    }
    if (!/^[A-Za-z0-9._-]{1,100}$/.test(repo) || repo === '.' || repo === '..') {
      return { error: 'That GitHub repository name does not look right.' }
    }
    return { config: { owner, repo } }
  }
  if (slug === 'linear') {
    const teamId = read('teamId')
    if (!teamId) return { error: 'Enter your Linear team ID.' }
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(teamId)) {
      return { error: 'Use letters, numbers, dashes, or underscores from the team ID.' }
    }
    return { config: { teamId } }
  }
  if (slug === 'notion') {
    const databaseId = read('databaseId')
    if (!databaseId) return { error: 'Enter your Notion database ID.' }
    if (!/^[0-9a-fA-F]{32}$|^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(databaseId)) {
      return { error: 'Use a Notion database ID with 32 letters and numbers.' }
    }
    return { config: { databaseId } }
  }
  if (slug === 'jira') {
    const projectKey = read('projectKey').toUpperCase()
    if (!projectKey) return { error: 'Enter your Jira project key, like PROJ.' }
    if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(projectKey)) {
      return { error: 'Use a Jira project key like PROJ (2 to 10 letters or numbers).' }
    }
    const issueType = read('issueType')
    if (issueType && !/^[A-Za-z][A-Za-z0-9 _-]{0,40}$/.test(issueType)) {
      return { error: 'Use an issue type like Bug, Task, or Story.' }
    }
    const cloudId = read('cloudId')
    if (cloudId && !/^[A-Za-z0-9-]{1,64}$/.test(cloudId)) {
      return { error: 'Use a cloud ID with letters, numbers, and dashes, or leave it blank.' }
    }
    const config: Record<string, string> = { projectKey }
    if (issueType) config.issueType = issueType
    if (cloudId) config.cloudId = cloudId
    return { config }
  }
  if (slug === 'slack') {
    const raw = read('channel').replace(/^#/, '')
    if (!raw) return { error: 'Enter a Slack channel name or ID.' }
    const channel = /^[CGD][A-Z0-9]{6,}$/.test(raw) ? raw : raw.toLowerCase()
    if (!/^[CGD][A-Z0-9]{6,}$/.test(channel) && !/^[a-z0-9][a-z0-9_-]{0,79}$/.test(channel)) {
      return { error: 'Use a channel name like general or a channel ID like C0123456789.' }
    }
    return { config: { channel } }
  }
  return { error: 'This app does not need any settings.' }
}

function composioActionReady(app: ComposioApp): boolean {
  if (typeof app.actionConfigured === 'boolean') return app.actionConfigured
  if (!app.connected) return false
  const config = app.config ?? {}
  if (app.slug === 'github') return Boolean(config.owner && config.repo)
  if (app.slug === 'linear') return Boolean(config.teamId)
  if (app.slug === 'notion') return Boolean(config.databaseId)
  if (app.slug === 'jira') return Boolean(config.projectKey)
  if (app.slug === 'slack') return Boolean(config.channel)
  return false
}

function IntegrationsPage() {
  const { me, notify } = useDashboard()
  const [integrations, setIntegrations] = useState<Integration[]>([])
  const [composioApps, setComposioApps] = useState<ComposioApp[]>([])
  const [composioConfigured, setComposioConfigured] = useState(false)
  const [composioBusy, setComposioBusy] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    listIntegrations()
      .then((result) => {
        if (cancelled) return
        setIntegrations(result.integrations)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(errorMessage(err, 'We could not load your integrations. Try again.'))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    let cancelled = false
    fetch('/api/app/composio', { credentials: 'include' })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (cancelled || !data || typeof data !== 'object') return
        const payload = data as { configured?: boolean; toolkits?: ComposioApp[] }
        setComposioConfigured(Boolean(payload.configured))
        setComposioApps(
          Array.isArray(payload.toolkits)
            ? payload.toolkits.map((toolkit) => ({ ...toolkit, config: toolkit.config ?? {} }))
            : [],
        )
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  async function connectComposio(toolkit: string) {
    setComposioBusy(toolkit)
    try {
      const response = await fetch('/api/app/composio', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolkit }),
      })
      const data = (await response.json().catch(() => null)) as { redirectUrl?: string; message?: string } | null
      if (response.ok && data?.redirectUrl) {
        window.location.assign(data.redirectUrl)
        return
      }
      notify(data?.message || 'Could not start the connection. Try again.', 'error')
    } catch {
      notify('Could not reach the integration service. Try again.', 'error')
    } finally {
      setComposioBusy(null)
    }
  }

  async function refresh(flash?: string) {
    const result = await listIntegrations()
    setIntegrations(result.integrations)
    if (flash) notify(flash, 'success')
  }

  const plan = normalizePlan(me.workspace.plan)
  const isPro = plan === 'pro'
  const limit = me.limits.integrations
  const connectedCount = integrations.length
  const atLimit = limit !== null && connectedCount >= limit
  const extraIntegrations = integrations.filter((integration) => !normalizeKind(integration.kind))

  return (
    <div className="d-page">
      <PageHeader
        title="Integrations"
        description="Send new client notes to the tools your studio already checks."
        actions={
          <span className="d-usage-chip" title="Plan usage">
            <strong>{limit === null ? 'Unlimited' : `${connectedCount} of ${limit}`}</strong>
            <span>{limit === null ? 'integrations' : connectedCount === 1 && limit === 1 ? 'integration connected' : 'integrations connected'}</span>
            {atLimit && plan === 'free' ? (
              <Link to="/app/billing" className="d-usage-upgrade">
                Upgrade
              </Link>
            ) : null}
          </span>
        }
      />

      <section aria-labelledby="direct-title">
        <div className="d-section-head">
          <h2 id="direct-title">Direct integrations</h2>
          <p>Each round of client notes goes out once, right after it lands in your inbox.</p>
        </div>

        {loading ? (
          <div className="d-int-list" aria-hidden="true">
            {KINDS.map((meta) => (
              <div key={meta.kind} className="d-int-card">
                <div className="d-int-head">
                  <span className="d-skel d-skel-glyph" />
                  <div className="d-skel-stack">
                    <span className="d-skel d-skel-line" style={{ width: 120, height: 16 }} />
                    <span className="d-skel d-skel-line" style={{ width: 260, height: 11 }} />
                  </div>
                </div>
                <span className="d-skel d-skel-line" style={{ width: '100%', height: 44, marginTop: 18 }} />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="d-state-card" role="alert">
            <span className="d-state-icon d-state-icon-coral" aria-hidden="true">
              <TriangleAlert size={22} />
            </span>
            <h2>We could not load your integrations</h2>
            <p>{error}</p>
            <div className="d-state-actions">
              <button
                type="button"
                className="d-btn d-btn-primary d-btn-sm"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          </div>
        ) : (
          <div className="d-int-list">
            {KINDS.map((meta) => {
              const existing = integrations.filter((integration) => integration.kind === meta.kind)
              if (existing.length > 0) {
                return existing.map((integration) => (
                  <ConnectedCard
                    key={integration.id}
                    integration={integration}
                    onChanged={refresh}
                  />
                ))
              }
              return (
                <article key={meta.kind} className="d-int-card">
                  <div className="d-int-head">
                    <span className={cx('d-int-tile', `d-tile-${meta.tile}`)} aria-hidden="true">
                      <meta.icon size={20} />
                    </span>
                    <div className="d-int-title">
                      <h3>{meta.title}</h3>
                      <p>{meta.blurb}</p>
                    </div>
                    <StatusPill tone="neutral">Not connected</StatusPill>
                  </div>
                  <ConnectForm kind={meta.kind} defaultEmail={me.user.email} onCreated={refresh} />
                </article>
              )
            })}

            {extraIntegrations.map((integration) => (
              <ConnectedCard key={integration.id} integration={integration} onChanged={refresh} />
            ))}
          </div>
        )}
      </section>

      <section className="d-composio" aria-labelledby="composio-title">
        <div className="d-composio-head">
          <div className="d-composio-copy">
            <p className="d-eyebrow">More apps with Composio</p>
            <h2 id="composio-title">Bring Pinloom into the rest of your stack.</h2>
            <p>
              Connect Gmail, Slack, Linear, GitHub, Notion and Jira with one click. New feedback
              rounds can open issues, add database rows, or send a channel message. Composio stores
              the OAuth tokens. Pinloom only keeps the account reference and settings.
            </p>
          </div>
          <div className="d-composio-side">
            {isPro ? (
              composioConfigured ? (
                <StatusPill tone="resolved" dot>
                  Composio ready
                </StatusPill>
              ) : (
                <StatusPill tone="butter" dot>
                  Setup pending
                </StatusPill>
              )
            ) : (
              <Link to="/app/billing" className="d-btn d-btn-secondary d-btn-sm">
                See Pro plan
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>

        <ul className="d-app-grid" aria-label="Composio apps available on Pro">
          {composioApps.length > 0
            ? composioApps.map((app) => (
                <ComposioAppTile
                  key={app.slug}
                  app={app}
                  isPro={isPro}
                  composioConfigured={composioConfigured}
                  busy={composioBusy === app.slug}
                  onConnect={() => void connectComposio(app.slug)}
                  onSaved={(toolkit) => {
                    setComposioApps((current) =>
                      current.map((item) => (item.slug === toolkit.slug ? { ...item, ...toolkit } : item)),
                    )
                    notify(`${toolkit.name} settings saved.`, 'success')
                  }}
                />
              ))
            : COMPOSIO_APPS.map((app) => (
                <li key={app.slug} className="d-app-tile">
                  <div className="d-app-top">
                    <span className={cx('d-app-glyph', `d-app-glyph-${app.tone}`)} aria-hidden="true">
                      {app.mark}
                    </span>
                    <span className="d-app-badge">Pro plan</span>
                  </div>
                  <strong>{app.name}</strong>
                  <span className="d-app-blurb">{app.blurb}</span>
                </li>
              ))}
        </ul>

        <div className="d-composio-foot">
          {isPro ? (
            <p>
              {composioConfigured
                ? 'Connected Gmail sends feedback email when no Resend sender is configured. Linear, GitHub, Notion, Jira, and Slack send each new feedback round once you save their settings below.'
                : 'Composio is not configured on this deployment yet.'}
            </p>
          ) : (
            <p>
              Composio apps are included in Pro.{' '}
              <Link to="/app/billing" className="d-textlink">
                Compare plans
                <ArrowRight size={12} aria-hidden="true" />
              </Link>
            </p>
          )}
        </div>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Connect form for a kind that is not connected yet
// ---------------------------------------------------------------------------

function ConnectForm({
  kind,
  defaultEmail,
  onCreated,
}: {
  kind: IntegrationKind
  defaultEmail: string
  onCreated: (flash?: string) => Promise<void>
}) {
  const inputId = useId()
  const meta = KIND_BY_ID[kind]
  const [value, setValue] = useState(kind === 'email' ? defaultEmail : '')
  const [error, setError] = useState<string | null>(null)
  const [upgrade, setUpgrade] = useState(false)
  const [busy, setBusy] = useState(false)

  const label = kind === 'email' ? 'Destination email' : kind === 'slack' ? 'Slack webhook URL' : 'Google Chat webhook URL'
  const placeholder =
    kind === 'email'
      ? 'you@studio.com'
      : kind === 'slack'
        ? 'https://hooks.slack.com/services/...'
        : 'https://chat.googleapis.com/v1/spaces/...'
  const hint =
    kind === 'email'
      ? 'New notes go to this address. A shared studio inbox works well.'
      : kind === 'slack'
        ? 'In Slack: Apps, then Incoming Webhooks, then Add to Slack. Pick a channel and paste its webhook URL.'
        : 'In Google Chat: open the space, then Apps & integrations, then Webhooks. Add one and paste its URL.'

  function validate(raw: string): string | null {
    const trimmed = raw.trim()
    if (!trimmed) return kind === 'email' ? 'Enter a destination email.' : 'Paste the webhook URL.'
    if (kind === 'email') return validateEmail(trimmed)
    if (kind === 'slack') {
      return /^https:\/\/hooks\.slack\.com\/\S+$/i.test(trimmed)
        ? null
        : 'Use a Slack webhook URL that starts with https://hooks.slack.com/'
    }
    return /^https:\/\/chat\.googleapis\.com\/\S+$/i.test(trimmed)
      ? null
      : 'Use a Google Chat webhook URL that starts with https://chat.googleapis.com/'
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const problem = validate(value)
    if (problem) {
      setError(problem)
      setUpgrade(false)
      return
    }
    setBusy(true)
    setError(null)
    setUpgrade(false)
    try {
      const trimmed = value.trim()
      if (kind === 'email') await createIntegration({ kind, email: trimmed })
      else await createIntegration({ kind, webhookUrl: trimmed })
      await onCreated(`${meta.title} connected.`)
    } catch (err) {
      const isLimit = err instanceof ApiError && (err.status === 402 || err.upgrade)
      setUpgrade(isLimit)
      setError(errorMessage(err, `We could not connect ${meta.title}. Try again.`))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="d-int-form" onSubmit={handleSubmit} noValidate>
      <label className="d-label" htmlFor={inputId}>
        {label}
      </label>
      <div className="d-int-inputrow">
        <input
          id={inputId}
          className={cx('d-input', error && !upgrade && 'has-error')}
          type={kind === 'email' ? 'email' : 'url'}
          inputMode={kind === 'email' ? 'email' : 'url'}
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            if (error) {
              setError(null)
              setUpgrade(false)
            }
          }}
          placeholder={placeholder}
          disabled={busy}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={error && !upgrade ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
        />
        <button type="submit" className="d-btn d-btn-primary d-btn-sm d-int-connect" disabled={busy}>
          {busy ? <Spinner size={14} /> : <Plug size={15} aria-hidden="true" />}
          <span>{busy ? 'Connecting...' : 'Connect'}</span>
        </button>
      </div>

      {error ? (
        upgrade ? (
          <InlineNotice
            tone="upgrade"
            title="Integration limit reached"
            action={
              <Link to="/app/billing" className="d-btn d-btn-primary d-btn-sm">
                See plans
                <ArrowUpRight size={14} aria-hidden="true" />
              </Link>
            }
          >
            {error}
          </InlineNotice>
        ) : (
          <p id={`${inputId}-error`} className="d-inline-error" role="alert">
            {error}
          </p>
        )
      ) : null}
      <p id={`${inputId}-hint`} className="d-field-hint">
        {hint}
      </p>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Connected integration card
// ---------------------------------------------------------------------------

function ConnectedCard({
  integration,
  onChanged,
}: {
  integration: Integration
  onChanged: (flash?: string) => Promise<void>
}) {
  const kind = normalizeKind(integration.kind)
  const meta = kind ? KIND_BY_ID[kind] : null
  const Icon = meta?.icon ?? Plug
  const tile = meta?.tile ?? 'paper'
  const title = integration.name || meta?.title || integrationLabel(integration.kind)
  const blurb = meta?.blurb ?? 'New client notes are delivered to this integration.'

  const [testing, setTesting] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | null>(null)

  async function handleTest() {
    if (testing) return
    setTesting(true)
    setResult(null)
    try {
      const response = await testIntegration(integration.id)
      setResult(
        response.ok
          ? { ok: true, message: 'Test sent. Check your destination.' }
          : {
              ok: false,
              message: response.error
                ? `Test failed: ${response.error}`
                : 'Test failed. Check the destination and try again.',
            },
      )
    } catch (err) {
      setResult({ ok: false, message: errorMessage(err, 'We could not send a test. Try again.') })
    } finally {
      setTesting(false)
    }
  }

  async function handleRemove() {
    if (removing) return
    setRemoving(true)
    setRemoveError(null)
    try {
      await deleteIntegration(integration.id)
      await onChanged(`${title} removed.`)
    } catch (err) {
      setRemoveError(errorMessage(err, 'We could not remove that integration. Try again.'))
      setRemoving(false)
    }
  }

  return (
    <article className="d-int-card is-connected">
      <div className="d-int-head">
        <span className={cx('d-int-tile', `d-tile-${tile}`)} aria-hidden="true">
          <Icon size={20} />
        </span>
        <div className="d-int-title">
          <h3>{title}</h3>
          <p>{blurb}</p>
        </div>
        <StatusPill tone={integration.enabled ? 'resolved' : 'neutral'} dot>
          {integration.enabled ? 'Connected' : 'Paused'}
        </StatusPill>
      </div>

      <div className="d-int-detail">
        <span className="d-mini-label">Delivering to</span>
        <code>{integration.detail || (kind === 'email' ? 'Destination email saved' : 'Webhook URL saved')}</code>
      </div>

      {result ? (
        <InlineNotice
          tone={result.ok ? 'success' : 'error'}
          icon={result.ok ? CheckCircle2 : TriangleAlert}
        >
          {result.message}
        </InlineNotice>
      ) : null}

      {removeError ? (
        <p className="d-inline-error" role="alert">
          {removeError}
        </p>
      ) : null}

      <div className="d-int-foot">
        <div className="d-int-actions">
          <ActionButton
            variant="secondary"
            size="sm"
            icon={Send}
            loading={testing}
            onClick={() => void handleTest()}
          >
            {testing ? 'Sending test...' : 'Send test'}
          </ActionButton>

          {confirming ? (
            <div className="d-confirm-inline" role="group" aria-label="Confirm removing this integration">
              <span>Remove this integration?</span>
              <button
                type="button"
                className="d-btn d-btn-secondary d-btn-xs"
                onClick={() => setConfirming(false)}
                disabled={removing}
              >
                Keep
              </button>
              <button
                type="button"
                className="d-btn d-btn-danger d-btn-xs"
                onClick={() => void handleRemove()}
                disabled={removing}
              >
                {removing ? 'Removing...' : 'Remove'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="d-btn d-btn-ghost d-btn-sm d-btn-ghost-danger"
              onClick={() => {
                setConfirming(true)
                setRemoveError(null)
              }}
            >
              <Trash2 size={14} aria-hidden="true" />
              Remove
            </button>
          )}
        </div>
        <span className="d-int-added">Added {formatDate(integration.createdAt, 'recently')}</span>
      </div>
    </article>
  )
}

// ---------------------------------------------------------------------------
// Composio app tile with optional per-app settings
// ---------------------------------------------------------------------------

function ComposioAppTile({
  app,
  isPro,
  composioConfigured,
  busy,
  onConnect,
  onSaved,
}: {
  app: ComposioApp
  isPro: boolean
  composioConfigured: boolean
  busy: boolean
  onConnect: () => void
  onSaved: (toolkit: ComposioApp) => void
}) {
  const meta = COMPOSIO_APP_META[app.slug] ?? { mark: app.name.slice(0, 1).toUpperCase(), tone: 'coral' }
  const configurable = isPro && app.connected && app.slug !== 'gmail'

  if (configurable) {
    return (
      <li className="d-app-tile d-app-tile-wide">
        <div className="d-app-wide-head">
          <span className={cx('d-app-glyph', `d-app-glyph-${meta.tone}`)} aria-hidden="true">
            {meta.mark}
          </span>
          <div className="d-app-wide-title">
            <strong>{app.name}</strong>
            <span className="d-app-blurb">{app.description}</span>
          </div>
          <span className="d-app-badge">Connected</span>
        </div>
        <ComposioConfigForm app={app} onSaved={onSaved} />
      </li>
    )
  }

  return (
    <li className="d-app-tile">
      <div className="d-app-top">
        <span className={cx('d-app-glyph', `d-app-glyph-${meta.tone}`)} aria-hidden="true">
          {meta.mark}
        </span>
        {app.connected && isPro ? (
          <span className="d-app-badge">Connected</span>
        ) : isPro ? (
          <button
            type="button"
            className="d-btn d-btn-secondary d-btn-sm"
            disabled={!composioConfigured || busy}
            onClick={onConnect}
          >
            {busy ? 'Opening...' : 'Connect'}
          </button>
        ) : (
          <span className="d-app-badge">Pro plan</span>
        )}
      </div>
      <strong>{app.name}</strong>
      <span className="d-app-blurb">{app.description}</span>
      {isPro && app.connected && app.slug === 'gmail' ? (
        <span className="d-app-note">
          <CheckCircle2 size={12} aria-hidden="true" />
          Used for email delivery
        </span>
      ) : null}
    </li>
  )
}

function ComposioConfigForm({ app, onSaved }: { app: ComposioApp; onSaved: (toolkit: ComposioApp) => void }) {
  const inputId = useId()
  const fields = COMPOSIO_CONFIG_FIELDS[app.slug] ?? []
  const [values, setValues] = useState<Record<string, string>>(() => composioInitialValues(app.slug, app.config))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setError(null)
    setSaved(false)
    const built = buildComposioConfig(app.slug, values)
    if (built.error || !built.config) {
      setError(built.error ?? 'Check the fields and try again.')
      return
    }
    setBusy(true)
    try {
      const response = await fetch('/api/app/composio', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolkit: app.slug, config: built.config }),
      })
      const data = (await response.json().catch(() => null)) as
        | { toolkit?: ComposioApp; message?: string }
        | null
      if (!response.ok || !data?.toolkit) {
        setError(data?.message || 'We could not save these settings. Try again.')
        return
      }
      const savedToolkit: ComposioApp = {
        ...data.toolkit,
        config: data.toolkit.config ?? built.config,
      }
      setValues(composioInitialValues(app.slug, savedToolkit.config))
      setSaved(true)
      onSaved(savedToolkit)
    } catch {
      setError('Could not reach the server. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="d-app-form" onSubmit={handleSave} noValidate>
      <div className="d-app-form-grid">
        {fields.map((field) => {
          const fieldId = `${inputId}-${field.key}`
          return (
            <div className="d-app-field" key={field.key}>
              <label className="d-app-label" htmlFor={fieldId}>
                {field.label}
                {field.optional ? <span> optional</span> : null}
              </label>
              <input
                id={fieldId}
                className={cx('d-app-input', error && 'has-error')}
                type="text"
                value={values[field.key] ?? ''}
                onChange={(event) => {
                  const next = event.target.value
                  setValues((current) => ({ ...current, [field.key]: next }))
                  if (error) setError(null)
                  if (saved) setSaved(false)
                }}
                placeholder={field.placeholder}
                disabled={busy}
                autoComplete="off"
                spellCheck={false}
                aria-invalid={error ? true : undefined}
                aria-describedby={field.hint ? `${fieldId}-hint` : undefined}
              />
              {field.hint ? (
                <p className="d-app-field-hint" id={`${fieldId}-hint`}>
                  {field.hint}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>

      {error ? (
        <p className="d-app-msg is-error" role="alert">
          {error}
        </p>
      ) : null}
      {saved && !error ? (
        <p className="d-app-msg is-success" role="status">
          Saved. New feedback rounds will use these settings.
        </p>
      ) : null}

      <div className="d-app-form-foot">
        <span className="d-app-form-note">
          {composioActionReady(app) ? 'Ready for new feedback rounds.' : 'Add the details above to start sending.'}
        </span>
        <button type="submit" className="d-btn d-btn-primary d-btn-sm" disabled={busy}>
          {busy ? <Spinner size={14} /> : null}
          <span>{busy ? 'Saving...' : 'Save'}</span>
        </button>
      </div>
    </form>
  )
}
