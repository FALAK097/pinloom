import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, CheckCircle2, Plug, Send, Trash2, TriangleAlert, X } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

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
} from '../../lib/dashboard-client'
import { useDashboard } from '../dashboard/DashboardShell'
import { cx, integrationLabel, validateEmail } from '../dashboard/format'
import { ActionButton, InlineNotice, Spinner } from '../dashboard/ui'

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
    blurb: 'Send one round summary to your inbox.',
    tag: 'Built in',
    icon: '/integrations/email.svg',
    footHint: 'Use any inbox',
  },
  {
    kind: 'slack',
    title: 'Slack',
    blurb: 'Post each round to a channel.',
    tag: 'No OAuth',
    icon: '/integrations/slack.svg',
    footHint: 'Webhook URL',
  },
  {
    kind: 'google_chat',
    title: 'Google Chat',
    blurb: 'Drop new notes into a Chat space.',
    tag: 'No OAuth',
    icon: '/integrations/google-chat.svg',
    footHint: 'Webhook URL',
  },
  {
    kind: 'webhook',
    title: 'Webhook',
    blurb: 'Send signed JSON to Zapier, Make, or your own endpoint.',
    tag: 'Signed',
    icon: '/integrations/webhook.svg',
    footHint: 'HTTPS endpoint',
  },
]

const DIRECT_BY_KIND: Record<IntegrationKind, DirectMeta> = {
  email: DIRECT_KINDS[0]!,
  slack: DIRECT_KINDS[1]!,
  google_chat: DIRECT_KINDS[2]!,
  webhook: DIRECT_KINDS[3]!,
}

function normalizeKind(kind: string): IntegrationKind | null {
  return kind === 'email' || kind === 'slack' || kind === 'google_chat' || kind === 'webhook' ? kind : null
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
  gmail: { slug: 'gmail', name: 'Gmail', icon: '/integrations/gmail.svg', tag: 'Email', blurb: 'Send round summaries from your Gmail.' },
  linear: { slug: 'linear', name: 'Linear', icon: '/integrations/linear.svg', tag: 'Issues', blurb: 'Create an issue for each round.' },
  github: { slug: 'github', name: 'GitHub', icon: '/integrations/github.svg', tag: 'Issues', blurb: 'Open issues in your repo.' },
  jira: { slug: 'jira', name: 'Jira', icon: '/integrations/jira.svg', tag: 'Tickets', blurb: 'File tickets in the right project.' },
  notion: { slug: 'notion', name: 'Notion', icon: '/integrations/notion.svg', tag: 'Database', blurb: 'Add each round to a database.' },
}

type ComposioConfigField = {
  key: string
  label: string
  placeholder: string
  hint?: string
  optional?: boolean
}

const COMPOSIO_CONFIG_FIELDS: Record<string, ComposioConfigField[]> = {
  github: [{ key: 'repository', label: 'Repository', placeholder: 'owner/repo', hint: 'For example studio/website.' }],
  linear: [{ key: 'teamId', label: 'Team ID', placeholder: 'T_... or team UUID', hint: 'Find it under Linear Settings → Teams.' }],
  notion: [{ key: 'databaseId', label: 'Database ID', placeholder: '32 character database ID', hint: 'Copy the 32 character ID from the database link.' }],
  jira: [
    { key: 'projectKey', label: 'Project key', placeholder: 'PROJ', hint: 'The short key that starts each issue.' },
    { key: 'issueType', label: 'Issue type', placeholder: 'Task', hint: 'Optional. Defaults to Task.', optional: true },
    { key: 'cloudId', label: 'Cloud ID', placeholder: 'Optional', hint: 'Optional. Most teams can leave this blank.', optional: true },
  ],
}

function composioInitialValues(slug: string, config: Record<string, string> | undefined): Record<string, string> {
  const source = config ?? {}
  if (slug === 'github') return { repository: source.owner && source.repo ? `${source.owner}/${source.repo}` : '' }
  if (slug === 'linear') return { teamId: source.teamId ?? '' }
  if (slug === 'notion') return { databaseId: source.databaseId ?? '' }
  if (slug === 'jira') return { projectKey: source.projectKey ?? '', issueType: source.issueType ?? '', cloudId: source.cloudId ?? '' }
  return {}
}

function buildComposioConfig(slug: string, values: Record<string, string>): { config?: Record<string, string>; error?: string } {
  const read = (key: string) => (values[key] ?? '').trim()
  if (slug === 'github') {
    const repository = read('repository')
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/\/+$/, '')
    const parts = repository.split('/')
    if (parts.length !== 2 || !parts[0] || !parts[1]) return { error: 'Enter the repository as owner/repo, like studio/website.' }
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
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(teamId)) return { error: 'Use letters, numbers, dashes, or underscores.' }
    return { config: { teamId } }
  }
  if (slug === 'notion') {
    const databaseId = read('databaseId')
    if (!databaseId) return { error: 'Enter your Notion database ID.' }
    if (
      !/^[0-9a-fA-F]{32}$|^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(databaseId)
    ) {
      return { error: 'Use a Notion database ID with 32 letters and numbers.' }
    }
    return { config: { databaseId } }
  }
  if (slug === 'jira') {
    const projectKey = read('projectKey').toUpperCase()
    if (!projectKey) return { error: 'Enter your Jira project key, like PROJ.' }
    if (!/^[A-Z][A-Z0-9_]{1,9}$/.test(projectKey)) return { error: 'Use a Jira project key like PROJ (2 to 10 letters or numbers).' }
    const issueType = read('issueType')
    if (issueType && !/^[A-Za-z][A-Za-z0-9 _-]{0,40}$/.test(issueType)) return { error: 'Use an issue type like Bug, Task, or Story.' }
    const cloudId = read('cloudId')
    if (cloudId && !/^[A-Za-z0-9-]{1,64}$/.test(cloudId)) return { error: 'Use a cloud ID with letters, numbers, and dashes, or leave it blank.' }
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

export function IntegrationsPanel() {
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
  const isPro = me.isSelfHosted || plan === 'pro' || plan === 'enterprise'
  const connectedCount = integrations.length
  const extraIntegrations = integrations.filter((integration) => !normalizeKind(integration.kind))
  const composioBySlug = new Map(composioApps.map((app) => [app.slug, app]))
  const appRows = APP_ORDER.map((slug) => ({ meta: APP_META[slug]!, app: composioBySlug.get(slug) }))

  return (
    <div className="d-settings-panel">
      <section className="d-settings-section" aria-labelledby="di-direct-title">
        <div className="d-settings-section-head">
          <div>
            <h3 id="di-direct-title">Direct channels</h3>
            <p className="d-settings-hint">Email, Slack, and Google Chat. No OAuth or app install.</p>
          </div>
          <span className="d-settings-count">{connectedCount} connected</span>
        </div>

        {loading ? (
          <div className="d-settings-loading" role="status">
            <Spinner size={15} />
            <span>Loading integrations...</span>
          </div>
        ) : error ? (
          <InlineNotice
            tone="error"
            title="We could not load your integrations"
            action={
              <button type="button" className="d-btn d-btn-secondary d-btn-sm" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            }
          >
            {error}
          </InlineNotice>
        ) : (
          <div className="d-settings-table-wrap">
            <table className="d-settings-table d-settings-table-integrations">
              <thead>
                <tr>
                  <th scope="col">Channel</th>
                  <th scope="col">Destination</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="d-sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {DIRECT_KINDS.flatMap((meta) => {
                  const existing = integrations.filter((integration) => integration.kind === meta.kind)
                  if (existing.length > 0) {
                    return existing.flatMap((integration) => {
                      const row = (
                        <ConnectedDirectRow
                          key={integration.id}
                          integration={integration}
                          meta={meta}
                          onChanged={refresh}
                        />
                      )
                      return [row]
                    })
                  }
                  return [
                    <DirectRow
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
                  <ConnectedDirectRow
                    key={integration.id}
                    integration={integration}
                    meta={normalizeKind(integration.kind) ? DIRECT_BY_KIND[normalizeKind(integration.kind)!] : null}
                    onChanged={refresh}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="d-settings-section" aria-labelledby="di-apps-title">
        <div className="d-settings-section-head">
          <div>
            <h3 id="di-apps-title">Turn notes into action</h3>
            <p className="d-settings-hint">Connect Gmail, Linear, GitHub, Jira, or Notion through Composio.</p>
          </div>
          {!isPro ? (
            <Link to="/app/settings" search={{ tab: 'billing' }} className="d-settings-link">
              See Pro plan
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </div>

        {!composioLoaded ? (
          <div className="d-settings-loading" role="status">
            <Spinner size={15} />
            <span>Loading app actions...</span>
          </div>
        ) : (
          <div className="d-settings-table-wrap">
            <table className="d-settings-table d-settings-table-integrations">
              <thead>
                <tr>
                  <th scope="col">App</th>
                  <th scope="col">Destination</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="d-sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {appRows.map(({ meta, app }) => (
                  <AppRow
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
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

function ChannelName({ icon, title, blurb }: { icon: string; title: string; blurb: string; tag?: string }) {
  return (
    <div className="d-settings-channel">
      <span className="d-settings-channel-icon" aria-hidden="true">
        <img src={icon} alt="" width={20} height={20} />
      </span>
      <div>
        <span className="d-settings-actor">{title}</span>
        <span className="d-settings-subtle">{blurb}</span>
      </div>
    </div>
  )
}

function DirectRow({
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
    <>
      <tr>
        <td>
          <ChannelName icon={meta.icon} title={meta.title} blurb={meta.blurb} tag={meta.tag} />
        </td>
        <td className="d-settings-subtle">{meta.footHint}</td>
        <td>
          <span className="d-settings-subtle">Not connected</span>
        </td>
        <td className="d-settings-cell-actions">
          <button
            type="button"
            className="d-settings-link"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={panelId}
          >
            {open ? 'Close' : 'Connect'}
            {open ? <X size={14} aria-hidden="true" /> : <ArrowRight size={14} aria-hidden="true" />}
          </button>
        </td>
      </tr>
      {open ? (
        <tr className="d-settings-expand-row">
          <td colSpan={4} id={panelId}>
            <ConnectForm kind={meta.kind} defaultEmail={defaultEmail} onCreated={onCreated} />
          </td>
        </tr>
      ) : null}
    </>
  )
}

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
  const [signingSecret, setSigningSecret] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [upgrade, setUpgrade] = useState(false)
  const [busy, setBusy] = useState(false)

  const label =
    kind === 'email'
      ? 'Destination email'
      : kind === 'slack'
        ? 'Slack webhook URL'
        : kind === 'webhook'
          ? 'Webhook URL'
          : 'Google Chat webhook URL'
  const placeholder =
    kind === 'email'
      ? 'you@studio.com'
      : kind === 'slack'
        ? 'https://hooks.slack.com/services/...'
        : kind === 'webhook'
          ? 'https://hooks.example.com/pinloom'
          : 'https://chat.googleapis.com/v1/spaces/...'
  const hint =
    kind === 'email'
      ? 'Each new round arrives here as one summary.'
      : kind === 'slack'
        ? 'In Slack, create an Incoming Webhook for the channel, then paste its URL.'
        : kind === 'webhook'
          ? 'Pinloom POSTs signed JSON (review.round and integration.test events). Verify X-Pinloom-Signature with your signing secret.'
          : 'In Google Chat, add a Webhook to the space, then paste its URL.'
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
    if (kind === 'webhook') {
      if (!/^https:\/\//i.test(trimmed)) return 'Use a public https:// webhook URL.'
      if (/^https:\/\/(localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(trimmed)) {
        return 'Use a public webhook URL, not a local or private address.'
      }
      return null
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
    if (kind === 'webhook' && signingSecret.trim().length < 16) {
      setError('Signing secret must be at least 16 characters.')
      setUpgrade(false)
      return
    }
    setBusy(true)
    setError(null)
    setUpgrade(false)
    try {
      const trimmed = value.trim()
      if (kind === 'email') await createIntegration({ kind, email: trimmed })
      else if (kind === 'webhook') {
        await createIntegration({ kind, webhookUrl: trimmed, signingSecret: signingSecret.trim() })
      } else await createIntegration({ kind, webhookUrl: trimmed })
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
    <form className="d-settings-inline-form" onSubmit={handleSubmit} noValidate>
      <div className="d-settings-inline-field">
        <label className="d-settings-label" htmlFor={inputId}>
          {label}
        </label>
        <div className="d-settings-input-row">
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
          <button type="submit" className="d-btn d-btn-primary d-btn-sm" disabled={busy}>
            {busy ? <Spinner size={14} /> : <Plug size={15} aria-hidden="true" />}
            <span>{buttonLabel}</span>
          </button>
        </div>
        {kind === 'webhook' ? (
          <div className="d-settings-inline-field" style={{ marginTop: 'var(--space-3)' }}>
            <label className="d-settings-label" htmlFor={`${inputId}-secret`}>
              Signing secret
            </label>
            <input
              id={`${inputId}-secret`}
              className="d-input"
              type="password"
              value={signingSecret}
              onChange={(event) => setSigningSecret(event.target.value)}
              placeholder="At least 16 characters"
              minLength={16}
              maxLength={200}
              disabled={busy}
              autoComplete="new-password"
            />
            <p className="d-settings-hint">Pinloom signs timestamp + body with HMAC-SHA256 in X-Pinloom-Signature.</p>
          </div>
        ) : null}
        {error ? (
          upgrade ? (
            <InlineNotice
              tone="upgrade"
              title="Integration limit reached"
              action={
                <Link to="/app/settings" search={{ tab: 'billing' }} className="d-btn d-btn-primary d-btn-sm">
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
        ) : (
          <p id={`${inputId}-hint`} className="d-settings-hint">
            {hint}
          </p>
        )}
      </div>
    </form>
  )
}

function ConnectedDirectRow({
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
  const blurb = meta?.blurb ?? 'New client notes are delivered here.'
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
    <>
      <tr>
        <td>
          <ChannelName icon={icon} title={title} blurb={blurb} tag={tag} />
        </td>
        <td>
          <code className="d-settings-dest" title={integration.detail || undefined}>
            {integration.detail || (kind === 'email' ? 'Destination email saved' : 'Webhook URL saved')}
          </code>
        </td>
        <td>
          <span className={cx('d-settings-status', !integration.enabled && 'is-paused')}>
            <i aria-hidden="true" />
            {integration.enabled ? 'Connected' : 'Paused'}
          </span>
        </td>
        <td className="d-settings-cell-actions">
          {confirming ? (
            <div className="d-settings-row-actions">
              <span className="d-settings-subtle">Remove?</span>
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
            <div className="d-settings-row-actions">
              <ActionButton variant="secondary" size="sm" icon={Send} loading={testing} onClick={() => void handleTest()}>
                {testing ? 'Sending...' : 'Send test'}
              </ActionButton>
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
            </div>
          )}
        </td>
      </tr>
      {result ? (
        <tr className="d-settings-expand-row">
          <td colSpan={4}>
            <InlineNotice tone={result.ok ? 'success' : 'error'} icon={result.ok ? CheckCircle2 : TriangleAlert}>
              {result.message}
            </InlineNotice>
          </td>
        </tr>
      ) : null}
      {removeError ? (
        <tr className="d-settings-expand-row">
          <td colSpan={4}>
            <p className="d-inline-error" role="alert">
              {removeError}
            </p>
          </td>
        </tr>
      ) : null}
    </>
  )
}

function AppRow({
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
    <>
      <tr>
        <td>
          <ChannelName icon={meta.icon} title={meta.name} blurb={meta.blurb} tag={meta.tag} />
        </td>
        <td>
          {connected ? (
            <code className="d-settings-dest" title={meta.slug === 'gmail' ? undefined : destination || undefined}>
              {meta.slug === 'gmail'
                ? 'Sends from your Gmail'
                : destination || 'Add a destination to start sending'}
            </code>
          ) : (
            <span className="d-settings-subtle">{!isPro ? 'Included with Pro' : app && !composioConfigured ? 'Unavailable right now' : 'One quick sign-in'}</span>
          )}
        </td>
        <td>
          {connected ? (
            <span className="d-settings-status">
              <i aria-hidden="true" />
              Connected
            </span>
          ) : (
            <span className="d-settings-subtle">Not connected</span>
          )}
        </td>
        <td className="d-settings-cell-actions">
          {showSettings ? (
            <button
              type="button"
              className="d-settings-link"
              onClick={onToggle}
              aria-expanded={open}
              aria-controls={panelId}
            >
              {open ? 'Done' : configured ? 'Edit settings' : 'Finish setup'}
              {open ? <X size={14} aria-hidden="true" /> : <ArrowRight size={14} aria-hidden="true" />}
            </button>
          ) : connected ? null : isPro ? (
            <button
              type="button"
              className="d-settings-link"
              onClick={onConnect}
              disabled={connectDisabled}
              title={app && !composioConfigured ? 'App connections are temporarily unavailable.' : undefined}
            >
              {busy ? 'Opening...' : 'Connect'}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          ) : (
            <Link to="/app/settings" search={{ tab: 'billing' }} className="d-settings-link">
              See Pro plan
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          )}
        </td>
      </tr>
      {open && showSettings && app ? (
        <tr className="d-settings-expand-row">
          <td colSpan={4} id={panelId}>
            <ComposioConfigForm app={app} onSaved={onSaved} />
          </td>
        </tr>
      ) : null}
    </>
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
      const data = (await response.json().catch(() => null)) as { toolkit?: ComposioApp; message?: string } | null
      if (!response.ok || !data?.toolkit) {
        setError(data?.message || 'We could not save these settings. Try again.')
        return
      }
      const savedToolkit: ComposioApp = { ...data.toolkit, config: data.toolkit.config ?? built.config }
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
    <form className="d-settings-inline-form" onSubmit={handleSave} noValidate>
      <div className="d-settings-config-grid">
        {fields.map((field) => {
          const fieldId = `${inputId}-${field.key}`
          return (
            <div className="d-settings-field" key={field.key}>
              <label className="d-settings-label" htmlFor={fieldId}>
                {field.label}
                {field.optional ? <span> optional</span> : null}
              </label>
              <input
                id={fieldId}
                className={cx('d-input', error && 'has-error')}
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
                <p className="d-settings-hint" id={`${fieldId}-hint`}>
                  {field.hint}
                </p>
              ) : null}
            </div>
          )
        })}
      </div>
      {error ? (
        <p className="d-inline-error" role="alert">
          {error}
        </p>
      ) : null}
      {saved && !error ? <p className="d-settings-hint">Saved. New rounds will use these settings.</p> : null}
      <div className="d-settings-inline-form-foot">
        <button type="submit" className="d-btn d-btn-primary d-btn-sm" disabled={busy}>
          {busy ? <Spinner size={14} /> : null}
          <span>{busy ? 'Saving...' : 'Save settings'}</span>
        </button>
      </div>
    </form>
  )
}
