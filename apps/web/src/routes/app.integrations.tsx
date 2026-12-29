import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Plug,
  Send,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx, integrationLabel, validateEmail } from '../components/dashboard/format'
import { ActionButton, InlineNotice, Spinner } from '../components/dashboard/ui'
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

// ---------------------------------------------------------------------------
// Catalog metadata: what each integration does for the studio, not how it works
// ---------------------------------------------------------------------------

type DirectMeta = {
  kind: IntegrationKind
  title: string
  blurb: string
  tag: string
  icon: string
  footHint: string
}

const DIRECT_KINDS: DirectMeta[] = [
  {
    kind: 'email',
    title: 'Email',
    blurb: 'Get one tidy summary of every new note round in your studio inbox.',
    tag: 'Built in',
    icon: '/integrations/email.svg',
    footHint: 'Use any inbox',
  },
  {
    kind: 'slack',
    title: 'Slack',
    blurb: 'Post each round to the channel your team already watches.',
    tag: 'No OAuth',
    icon: '/integrations/slack.svg',
    footHint: 'Paste a webhook URL',
  },
  {
    kind: 'google_chat',
    title: 'Google Chat',
    blurb: 'Drop new client notes into the Google Chat space you use.',
    tag: 'No OAuth',
    icon: '/integrations/google-chat.svg',
    footHint: 'Paste a webhook URL',
  },
]

const DIRECT_BY_KIND: Record<IntegrationKind, DirectMeta> = {
  email: DIRECT_KINDS[0]!,
  slack: DIRECT_KINDS[1]!,
  google_chat: DIRECT_KINDS[2]!,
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

type AppMeta = {
  slug: string
  name: string
  icon: string
  tag: string
  blurb: string
}

const APP_ORDER = ['gmail', 'linear', 'github', 'jira', 'notion'] as const

const APP_META: Record<string, AppMeta> = {
  gmail: {
    slug: 'gmail',
    name: 'Gmail',
    icon: '/integrations/gmail.svg',
    tag: 'Email',
    blurb: 'Send round summaries from your own Gmail inbox.',
  },
  linear: {
    slug: 'linear',
    name: 'Linear',
    icon: '/integrations/linear.svg',
    tag: 'Issues',
    blurb: 'Turn each new feedback round into a Linear issue for your team.',
  },
  github: {
    slug: 'github',
    name: 'GitHub',
    icon: '/integrations/github.svg',
    tag: 'Issues',
    blurb: 'Open issues in your repo with the client notes and page details.',
  },
  jira: {
    slug: 'jira',
    name: 'Jira',
    icon: '/integrations/jira.svg',
    tag: 'Tickets',
    blurb: 'File tickets in the right project without copy and paste.',
  },
  notion: {
    slug: 'notion',
    name: 'Notion',
    icon: '/integrations/notion.svg',
    tag: 'Database',
    blurb: 'Add every new round to a Notion database you can plan from.',
  },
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
    if (
      !/^[0-9a-fA-F]{32}$|^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
        databaseId,
      )
    ) {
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
  return false
}

function appDestination(slug: string, config: Record<string, string> | undefined): string {
  const source = config ?? {}
  if (slug === 'github') return source.owner && source.repo ? `${source.owner}/${source.repo}` : ''
  if (slug === 'linear') return source.teamId ?? ''
  if (slug === 'notion') return source.databaseId ?? ''
  if (slug === 'jira') return source.projectKey ?? ''
  return ''
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

function IntegrationsPage() {
  const { me, notify } = useDashboard()
  const [integrations, setIntegrations] = useState<Integration[]>([])
  const [composioApps, setComposioApps] = useState<ComposioApp[]>([])
  const [composioConfigured, setComposioConfigured] = useState(false)
  const [composioLoaded, setComposioLoaded] = useState(false)
  const [composioBusy, setComposioBusy] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [openDirect, setOpenDirect] = useState<string | null>(null)
  const [openApp, setOpenApp] = useState<string | null>(null)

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
        if (cancelled) return
        if (data && typeof data === 'object') {
          const payload = data as { configured?: boolean; toolkits?: ComposioApp[] }
          setComposioConfigured(Boolean(payload.configured))
          setComposioApps(
            Array.isArray(payload.toolkits)
              ? payload.toolkits.map((toolkit) => ({ ...toolkit, config: toolkit.config ?? {} }))
              : [],
          )
        }
        setComposioLoaded(true)
      })
      .catch(() => {
        if (!cancelled) setComposioLoaded(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function connectComposio(toolkit: string) {
    if (composioBusy) return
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
      notify('Could not reach Pinloom. Check your connection and try again.', 'error')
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
  const composioBySlug = new Map(composioApps.map((app) => [app.slug, app]))
  const appCards = APP_ORDER.map((slug) => ({
    meta: APP_META[slug]!,
    app: composioBySlug.get(slug),
  }))

  const usageChip = (
    <span className="d-usage-chip" title="Plan usage">
      <strong>{limit === null ? 'Unlimited' : `${connectedCount} of ${limit}`}</strong>
      <span>
        {limit === null
          ? 'integrations'
          : connectedCount === 1 && limit === 1
            ? 'integration connected'
            : 'integrations connected'}
      </span>
      {atLimit && plan === 'free' ? (
        <Link to="/app/billing" className="d-usage-upgrade">
          Upgrade
        </Link>
      ) : null}
    </span>
  )

  return (
    <div className="d-page d-integrations-page">
      <header className="di-head">
        <div className="di-head-copy">
          <p className="d-eyebrow">Integrations</p>
          <h1>Send feedback where your team already works.</h1>
          <p className="di-lede">
            Connect the channels you check every day and the apps that turn client notes into
            action. Direct channels take seconds. App connections take one sign-in.
          </p>
        </div>
        <div className="di-head-side">{usageChip}</div>
      </header>

      <section className="di-section" aria-labelledby="di-direct-title">
        <div className="di-sec-head">
          <div className="di-sec-copy">
            <h2 id="di-direct-title">Direct channels</h2>
            <p>
              Email, Slack, and Google Chat are built in. No OAuth and no app install: add an email
              address or paste a webhook URL and you are set.
            </p>
          </div>
        </div>

        {loading ? (
          <ul className="di-grid" aria-hidden="true">
            {DIRECT_KINDS.map((meta) => (
              <li key={meta.kind} className="di-card di-card-skeleton">
                <div className="di-card-top">
                  <span className="d-skel d-skel-glyph" />
                  <span className="d-skel d-skel-pill" />
                </div>
                <div className="di-card-copy">
                  <span className="d-skel d-skel-line" style={{ width: '42%', height: 16 }} />
                  <span className="d-skel d-skel-line" style={{ width: '92%', height: 12 }} />
                  <span className="d-skel d-skel-line" style={{ width: '68%', height: 12 }} />
                </div>
              </li>
            ))}
          </ul>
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
          <ul className="di-grid">
            {DIRECT_KINDS.flatMap((meta) => {
              const existing = integrations.filter((integration) => integration.kind === meta.kind)
              if (existing.length > 0) {
                return existing.map((integration) => (
                  <ConnectedDirectCard
                    key={integration.id}
                    integration={integration}
                    meta={meta}
                    onChanged={refresh}
                  />
                ))
              }
              return [
                <DirectCard
                  key={meta.kind}
                  meta={meta}
                  defaultEmail={me.user.email}
                  open={openDirect === meta.kind}
                  onToggle={() => setOpenDirect((current) => (current === meta.kind ? null : meta.kind))}
                  onCreated={async (flash) => {
                    setOpenDirect(null)
                    await refresh(flash)
                  }}
                />,
              ]
            })}
            {extraIntegrations.map((integration) => (
              <ConnectedDirectCard
                key={integration.id}
                integration={integration}
                meta={normalizeKind(integration.kind) ? DIRECT_BY_KIND[normalizeKind(integration.kind)!] : null}
                onChanged={refresh}
              />
            ))}
          </ul>
        )}
      </section>

      <section className="di-section" aria-labelledby="di-apps-title">
        <div className="di-sec-head">
          <div className="di-sec-copy">
            <h2 id="di-apps-title">Turn notes into action</h2>
            <p>
              Connect Gmail, Linear, GitHub, Jira, or Notion through Composio with one quick
              sign-in. Each new review round can send an email, open an issue, file a ticket, or add
              a database row for your team.
            </p>
          </div>
          {!isPro ? (
            <Link to="/app/billing" className="di-sec-link">
              See Pro plan
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        <ul className="di-grid" aria-label="App actions">
          {!composioLoaded
            ? APP_ORDER.map((slug) => (
                <li key={slug} className="di-card di-card-skeleton" aria-hidden="true">
                  <div className="di-card-top">
                    <span className="d-skel d-skel-glyph" />
                    <span className="d-skel d-skel-pill" />
                  </div>
                  <div className="di-card-copy">
                    <span className="d-skel d-skel-line" style={{ width: '42%', height: 16 }} />
                    <span className="d-skel d-skel-line" style={{ width: '92%', height: 12 }} />
                    <span className="d-skel d-skel-line" style={{ width: '68%', height: 12 }} />
                  </div>
                </li>
              ))
            : appCards.map(({ meta, app }) => (
                <AppCard
                  key={meta.slug}
                  meta={meta}
                  app={app}
                  isPro={isPro}
                  composioConfigured={composioConfigured}
                  busy={composioBusy === meta.slug}
                  open={openApp === meta.slug}
                  onToggle={() => setOpenApp((current) => (current === meta.slug ? null : meta.slug))}
                  onConnect={() => void connectComposio(meta.slug)}
                  onSaved={(toolkit) => {
                    setComposioApps((current) =>
                      current.map((item) => (item.slug === toolkit.slug ? { ...item, ...toolkit } : item)),
                    )
                    notify(`${toolkit.name} settings saved.`, 'success')
                  }}
                />
              ))}
        </ul>

        <p className="di-footnote">
          One tidy message per round, not a ping for every note. Change any destination whenever you
          like.
        </p>
      </section>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Shared card pieces
// ---------------------------------------------------------------------------

function CardTop({ icon, tag }: { icon: string; tag: string }) {
  return (
    <div className="di-card-top">
      <span className="di-icon" aria-hidden="true">
        <img src={icon} alt="" width={26} height={26} />
      </span>
      <span className="di-tag">{tag}</span>
    </div>
  )
}

function CardCopy({ title, blurb }: { title: string; blurb: string }) {
  return (
    <div className="di-card-copy">
      <h3>{title}</h3>
      <p>{blurb}</p>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Direct channel card (not connected yet)
// ---------------------------------------------------------------------------

function DirectCard({
  meta,
  defaultEmail,
  open,
  onToggle,
  onCreated,
}: {
  meta: DirectMeta
  defaultEmail: string
  open: boolean
  onToggle: () => void
  onCreated: (flash?: string) => Promise<void>
}) {
  const panelId = useId()
  return (
    <li className={cx('di-card', open && 'is-open')}>
      <CardTop icon={meta.icon} tag={meta.tag} />
      <CardCopy title={meta.title} blurb={meta.blurb} />
      <div className="di-card-foot">
        <span className="di-foot-hint">{meta.footHint}</span>
        <button
          type="button"
          className="di-link-btn"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
        >
          {open ? 'Close' : 'Connect'}
          {open ? <X size={14} aria-hidden="true" /> : <ArrowRight size={14} aria-hidden="true" />}
        </button>
      </div>
      {open ? (
        <div className="di-form-wrap" id={panelId}>
          <ConnectForm kind={meta.kind} defaultEmail={defaultEmail} onCreated={onCreated} />
        </div>
      ) : null}
    </li>
  )
}

// ---------------------------------------------------------------------------
// Connect form for a direct channel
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
  const meta = DIRECT_BY_KIND[kind]
  const [value, setValue] = useState(kind === 'email' ? defaultEmail : '')
  const [error, setError] = useState<string | null>(null)
  const [upgrade, setUpgrade] = useState(false)
  const [busy, setBusy] = useState(false)

  const label =
    kind === 'email' ? 'Destination email' : kind === 'slack' ? 'Slack webhook URL' : 'Google Chat webhook URL'
  const placeholder =
    kind === 'email'
      ? 'you@studio.com'
      : kind === 'slack'
        ? 'https://hooks.slack.com/services/...'
        : 'https://chat.googleapis.com/v1/spaces/...'
  const hint =
    kind === 'email'
      ? 'Every new round lands in this inbox as one tidy summary. A shared studio inbox works well.'
      : kind === 'slack'
        ? 'In Slack, open Apps, search Incoming Webhooks, add one to a channel, then paste its URL here.'
        : 'In Google Chat, open the space, go to Apps and integrations, add a Webhook, then paste its URL here.'
  const buttonLabel = busy ? 'Connecting...' : `Connect ${meta.title}`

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
    <form className="di-form" onSubmit={handleSubmit} noValidate>
      <label className="di-label" htmlFor={inputId}>
        {label}
      </label>
      <div className="di-form-row">
        <input
          id={inputId}
          className={cx('di-input', error && !upgrade && 'has-error')}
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
          autoFocus
          aria-invalid={error && !upgrade ? true : undefined}
          aria-describedby={error ? `${inputId}-error` : `${inputId}-hint`}
        />
        <button type="submit" className="d-btn d-btn-primary di-form-btn" disabled={busy}>
          {busy ? <Spinner size={14} /> : <Plug size={15} aria-hidden="true" />}
          <span>{buttonLabel}</span>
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
      <p id={`${inputId}-hint`} className="di-hint">
        {hint}
      </p>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Connected direct channel card
// ---------------------------------------------------------------------------

function ConnectedDirectCard({
  integration,
  meta,
  onChanged,
}: {
  integration: Integration
  meta: DirectMeta | null
  onChanged: (flash?: string) => Promise<void>
}) {
  const kind = normalizeKind(integration.kind)
  const title = meta?.title ?? integration.name ?? integrationLabel(integration.kind)
  const blurb = meta?.blurb ?? 'New client notes are delivered to this destination.'
  const tag = meta?.tag ?? 'Connected'
  const icon = meta?.icon ?? '/integrations/email.svg'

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
    <li className="di-card is-connected">
      <CardTop icon={icon} tag={tag} />
      <CardCopy title={title} blurb={blurb} />
      <div className="di-card-state">
        <span className={cx('di-status', !integration.enabled && 'is-paused')}>
          <i aria-hidden="true" />
          {integration.enabled ? 'Connected' : 'Paused'}
        </span>
        <code className="di-dest" title={integration.detail || undefined}>
          {integration.detail || (kind === 'email' ? 'Destination email saved' : 'Webhook URL saved')}
        </code>
      </div>

      {result ? (
        <InlineNotice tone={result.ok ? 'success' : 'error'} icon={result.ok ? CheckCircle2 : TriangleAlert}>
          {result.message}
        </InlineNotice>
      ) : null}

      {removeError ? (
        <p className="d-inline-error" role="alert">
          {removeError}
        </p>
      ) : null}

      <div className="di-card-foot di-card-actions">
        <ActionButton
          variant="secondary"
          size="sm"
          icon={Send}
          loading={testing}
          onClick={() => void handleTest()}
        >
          {testing ? 'Sending...' : 'Send test'}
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
    </li>
  )
}

// ---------------------------------------------------------------------------
// App action card (Composio)
// ---------------------------------------------------------------------------

function AppCard({
  meta,
  app,
  isPro,
  composioConfigured,
  busy,
  open,
  onToggle,
  onConnect,
  onSaved,
}: {
  meta: AppMeta
  app: ComposioApp | undefined
  isPro: boolean
  composioConfigured: boolean
  busy: boolean
  open: boolean
  onToggle: () => void
  onConnect: () => void
  onSaved: (toolkit: ComposioApp) => void
}) {
  const connected = Boolean(isPro && app?.connected)
  const configurable = meta.slug !== 'gmail'
  const configured = app ? composioActionReady(app) : false
  const destination = app && configurable && configured ? appDestination(meta.slug, app.config) : ''
  const showSettings = connected && configurable
  const connectDisabled = !composioConfigured || busy || !app
  const panelId = useId()

  return (
    <li className={cx('di-card', connected && 'is-connected', open && showSettings && 'is-open')}>
      <CardTop icon={meta.icon} tag={meta.tag} />
      <CardCopy title={meta.name} blurb={meta.blurb} />

      {connected ? (
        <>
          <div className="di-card-state">
            <span className="di-status">
              <i aria-hidden="true" />
              Connected
            </span>
            <code className="di-dest" title={meta.slug === 'gmail' ? undefined : destination || undefined}>
              {meta.slug === 'gmail'
                ? 'Sends round summaries from your Gmail'
                : destination || 'Add a destination to start sending'}
            </code>
          </div>

          {open && showSettings && app ? (
            <div className="di-form-wrap" id={panelId}>
              <ComposioConfigForm app={app} onSaved={onSaved} />
            </div>
          ) : null}

          {showSettings ? (
            <div className="di-card-foot">
              <span className="di-foot-hint">{configured ? 'Ready for new rounds' : 'Setup needed'}</span>
              <button
                type="button"
                className="di-link-btn"
                onClick={onToggle}
                aria-expanded={open}
                aria-controls={panelId}
              >
                {open ? 'Done' : configured ? 'Edit settings' : 'Finish setup'}
                {open ? <X size={14} aria-hidden="true" /> : <ArrowRight size={14} aria-hidden="true" />}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div className="di-card-foot">
          <span className="di-foot-hint">
            {!isPro
              ? 'Included with Pro'
              : app && !composioConfigured
                ? 'Unavailable right now'
                : 'One quick sign-in'}
          </span>
          {isPro ? (
            <button
              type="button"
              className="di-link-btn"
              onClick={onConnect}
              disabled={connectDisabled}
              title={
                app && !composioConfigured ? 'App connections are temporarily unavailable.' : undefined
              }
            >
              {busy ? 'Opening...' : 'Connect'}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <Link to="/app/billing" className="di-link-btn">
              See Pro plan
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </li>
  )
}

// ---------------------------------------------------------------------------
// Settings form for a connected app action
// ---------------------------------------------------------------------------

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
    <form className="di-config-form" onSubmit={handleSave} noValidate>
      <div className="di-config-grid">
        {fields.map((field) => {
          const fieldId = `${inputId}-${field.key}`
          return (
            <div className="di-config-field" key={field.key}>
              <label className="di-config-label" htmlFor={fieldId}>
                {field.label}
                {field.optional ? <span> optional</span> : null}
              </label>
              <input
                id={fieldId}
                className={cx('di-input', error && 'has-error')}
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
                <p className="di-config-field-hint" id={`${fieldId}-hint`}>
                  {field.hint}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>

      {error ? (
        <p className="di-config-msg is-error" role="alert">
          {error}
        </p>
      ) : null}
      {saved && !error ? (
        <p className="di-config-msg is-success" role="status">
          Saved. New feedback rounds will use these settings.
        </p>
      ) : null}

      <div className="di-config-foot">
        <span className="di-config-note">
          {composioActionReady(app) ? 'Ready for new feedback rounds.' : 'Add the details above to start sending.'}
        </span>
        <button type="submit" className="d-btn d-btn-primary d-btn-sm" disabled={busy}>
          {busy ? <Spinner size={14} /> : null}
          <span>{busy ? 'Saving...' : 'Save settings'}</span>
        </button>
      </div>
    </form>
  )
}
