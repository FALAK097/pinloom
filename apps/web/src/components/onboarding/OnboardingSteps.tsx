import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  Info,
} from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

import {
  createToken,
  errorMessage,
  type Access,
  type BillingInterval,
  type CreatedApiToken,
  type OnboardingFocus,
  type OnboardingReferralSource,
  type OnboardingRole,
} from '../../lib/dashboard-client'
import { site } from '../../lib/site'
import { cx, normalizeSiteUrl, validateSiteUrl } from '../dashboard/format'
import { CopyButton, Spinner } from '../dashboard/ui'

// ---------------------------------------------------------------------------
// Shared bits
// ---------------------------------------------------------------------------

export function StepProgress({ step }: { step: 1 | 2 | 3 }) {
  const percent = Math.round((step / 4) * 100)
  return (
    <div className="ob-progress">
      <div className="ob-progress-head">
        <span className="ob-progress-label">Step {step} of 4</span>
      </div>
      <div
        className="ob-progress-bar"
        role="progressbar"
        aria-label="Onboarding progress"
        aria-valuemin={1}
        aria-valuemax={4}
        aria-valuenow={step}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function StepError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <div className="ob-error" role="alert">
      <TriangleAlert size={16} aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

function OptionCard({
  name,
  value,
  label,
  checked,
  onChange,
}: {
  name: string
  value: string
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className={cx('ob-option ob-option-chip', checked && 'is-selected')}>
      <input
        type="radio"
        name={name}
        value={value}
        className="ob-control"
        checked={checked}
        onChange={onChange}
      />
      <span className="ob-option-body">
        <strong>{label}</strong>
      </span>
      <span className="ob-option-check" aria-hidden="true">
        <Check size={12} strokeWidth={2.5} />
      </span>
    </label>
  )
}

// ---------------------------------------------------------------------------
// Step 1: About you
// ---------------------------------------------------------------------------

const ROLE_OPTIONS: Array<{ value: OnboardingRole; label: string }> = [
  { value: 'studio', label: 'Studio owner' },
  { value: 'freelancer', label: 'Freelancer' },
  { value: 'agency', label: 'Agency team' },
  { value: 'developer', label: 'Developer' },
  { value: 'other', label: 'Other' },
]

const FOCUS_OPTIONS: Array<{ value: OnboardingFocus; label: string }> = [
  { value: 'client_reviews', label: 'Client websites' },
  { value: 'staging_qa', label: 'Staging QA' },
  { value: 'design_handoff', label: 'Design handoff' },
  { value: 'site_maintenance', label: 'Site maintenance' },
]

const REFERRAL_OPTIONS: Array<{ value: OnboardingReferralSource; label: string }> = [
  { value: 'google', label: 'Google' },
  { value: 'ai_assistant', label: 'ChatGPT or another AI assistant' },
  { value: 'friend_colleague', label: 'A colleague or friend' },
  { value: 'x_twitter', label: 'X / Twitter' },
  { value: 'linkedin', label: 'LinkedIn' },
  { value: 'newsletter_blog', label: 'Newsletter or blog' },
  { value: 'product_hunt', label: 'Product Hunt' },
  { value: 'other', label: 'Other' },
]

export type QuestionAnswers = {
  role: OnboardingRole | null
  focus: OnboardingFocus | null
  referralSource: OnboardingReferralSource | null
  referralDetail: string | null
}

export function QuestionsStep({
  initial,
  busy,
  error,
  onContinue,
  onSkip,
  onClearError,
}: {
  initial: QuestionAnswers
  busy: boolean
  error: string | null
  onContinue: (answers: QuestionAnswers) => void
  onSkip: () => void
  onClearError: () => void
}) {
  const otherId = useId()
  const [role, setRole] = useState<OnboardingRole | null>(initial.role)
  const [focus, setFocus] = useState<OnboardingFocus | null>(initial.focus)
  const [referralSource, setReferralSource] = useState<OnboardingReferralSource | null>(initial.referralSource)
  const [referralDetail, setReferralDetail] = useState(initial.referralDetail ?? '')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    onContinue({
      role,
      focus,
      referralSource,
      referralDetail: referralSource === 'other' ? referralDetail.trim() || null : null,
    })
  }

  function update<T>(setter: (value: T) => void, value: T) {
    setter(value)
    onClearError()
  }

  return (
    <form className="ob-form" onSubmit={handleSubmit} noValidate>
      <StepProgress step={1} />
      <p className="ob-eyebrow">Profile</p>
      <h2 className="ob-title">About you</h2>
      <p className="ob-sub">A few optional details. Skip anything you do not want to answer.</p>

      <fieldset className="ob-fieldset">
        <legend className="ob-legend">
          Role <span className="ob-optional">Optional</span>
        </legend>
        <div className="ob-options ob-options-2">
          {ROLE_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              name="role"
              value={option.value}
              label={option.label}
              checked={role === option.value}
              onChange={() => update(setRole, option.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="ob-fieldset">
        <legend className="ob-legend">
          Focus <span className="ob-optional">Optional</span>
        </legend>
        <div className="ob-options ob-options-2">
          {FOCUS_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              name="focus"
              value={option.value}
              label={option.label}
              checked={focus === option.value}
              onChange={() => update(setFocus, option.value)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="ob-fieldset">
        <legend className="ob-legend">
          How did you hear about Pinloom? <span className="ob-optional">Optional</span>
        </legend>
        <div className="ob-options ob-options-referral">
          {REFERRAL_OPTIONS.map((option) => (
            <OptionCard
              key={option.value}
              name="referralSource"
              value={option.value}
              label={option.label}
              checked={referralSource === option.value}
              onChange={() => update(setReferralSource, option.value)}
            />
          ))}
        </div>
        {referralSource === 'other' ? (
          <div className="ob-inline-field">
            <label className="ob-label" htmlFor={otherId}>
              Tell us where
            </label>
            <input
              id={otherId}
              className="ob-input"
              type="text"
              value={referralDetail}
              onChange={(event) => {
                setReferralDetail(event.target.value)
                onClearError()
              }}
              placeholder="Podcast, event, or publication"
              maxLength={120}
              autoComplete="off"
              disabled={busy}
            />
          </div>
        ) : null}
      </fieldset>

      <StepError message={error} />

      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onSkip} disabled={busy}>
          Skip
        </button>
        <button type="submit" className="ob-btn ob-btn-primary" disabled={busy}>
          {busy ? <Spinner size={15} /> : null}
          {busy ? 'Saving...' : 'Continue'}
        </button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Step 2: Workspace
// ---------------------------------------------------------------------------

export function WorkspaceStep({
  initialWorkspaceName,
  initialSiteUrl,
  busy,
  error,
  onContinue,
  onSkipUrl,
  onClearError,
}: {
  initialWorkspaceName: string
  initialSiteUrl: string
  busy: boolean
  error: string | null
  onContinue: (workspaceName: string, firstSiteUrl: string | null) => void
  onSkipUrl: (workspaceName: string) => void
  onClearError: () => void
}) {
  const nameId = useId()
  const urlId = useId()
  const [workspaceName, setWorkspaceName] = useState(initialWorkspaceName)
  const [siteUrl, setSiteUrl] = useState(initialSiteUrl)
  const [nameError, setNameError] = useState<string | null>(null)
  const [urlError, setUrlError] = useState<string | null>(null)

  function validateName(): string | null {
    const trimmed = workspaceName.trim()
    if (trimmed.length < 2) {
      const message = 'Use at least 2 characters for the studio name.'
      setNameError(message)
      return null
    }
    setNameError(null)
    return trimmed
  }

  function validateUrlInput(): { ok: boolean; value: string | null } {
    if (!siteUrl.trim()) {
      setUrlError(null)
      return { ok: true, value: null }
    }
    const validation = validateSiteUrl(siteUrl)
    if (validation) {
      setUrlError(validation)
      return { ok: false, value: null }
    }
    setUrlError(null)
    return { ok: true, value: normalizeSiteUrl(siteUrl) }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    onClearError()
    const name = validateName()
    const url = validateUrlInput()
    if (!name || !url.ok) return
    onContinue(name, url.value)
  }

  function handleSkipUrl() {
    if (busy) return
    onClearError()
    setUrlError(null)
    const name = validateName()
    if (!name) return
    onSkipUrl(name)
  }

  return (
    <form className="ob-form" onSubmit={handleSubmit} noValidate>
      <StepProgress step={2} />
      <p className="ob-eyebrow">Studio</p>
      <h2 className="ob-title">Set up your studio</h2>
      <p className="ob-sub">Name your workspace. Add your first site now or leave it for later.</p>

      <div className="ob-fields">
        <div className="ob-field">
          <label className="ob-label" htmlFor={nameId}>
            Studio name
          </label>
          <input
            id={nameId}
            className="ob-input"
            type="text"
            value={workspaceName}
            onChange={(event) => {
              setWorkspaceName(event.target.value)
              if (nameError) setNameError(null)
              onClearError()
            }}
            placeholder="My studio"
            maxLength={80}
            autoComplete="organization"
            disabled={busy}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? `${nameId}-error` : undefined}
          />
          {nameError ? (
            <p id={`${nameId}-error`} className="ob-field-error" role="alert">
              {nameError}
            </p>
          ) : null}
        </div>

        <div className="ob-field">
          <label className="ob-label" htmlFor={urlId}>
            First site URL <span className="ob-optional">Optional</span>
          </label>
          <input
            id={urlId}
            className="ob-input"
            type="url"
            inputMode="url"
            value={siteUrl}
            onChange={(event) => {
              setSiteUrl(event.target.value)
              if (urlError) setUrlError(null)
              onClearError()
            }}
            placeholder="https://acme.com"
            autoComplete="url"
            disabled={busy}
            aria-invalid={urlError ? true : undefined}
            aria-describedby={urlError ? `${urlId}-error` : `${urlId}-hint`}
          />
          {urlError ? (
            <p id={`${urlId}-error`} className="ob-field-error" role="alert">
              {urlError}
            </p>
          ) : (
            <p id={`${urlId}-hint`} className="ob-hint">
              You can add more sites after your workspace unlocks.
            </p>
          )}
        </div>
      </div>

      <StepError message={error} />

      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={handleSkipUrl} disabled={busy}>
          Skip URL for now
        </button>
        <button type="submit" className="ob-btn ob-btn-primary" disabled={busy}>
          {busy ? <Spinner size={15} /> : null}
          {busy ? 'Saving...' : 'Continue'}
        </button>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------------------
// Step 3: Agent
// ---------------------------------------------------------------------------

type AgentTabId = 'claude' | 'cursor' | 'codex'

const AGENT_TABS: Array<{ id: AgentTabId; label: string; hint: string }> = [
  { id: 'claude', label: 'Claude Code', hint: 'Run this in your terminal.' },
  { id: 'cursor', label: 'Cursor', hint: 'Add this server to your MCP JSON config, then restart Cursor.' },
  { id: 'codex', label: 'Codex', hint: 'Add this to ~/.codex/config.toml, then restart Codex.' },
]

function claudeSnippet(token: string, mcpUrl: string): string {
  return `claude mcp add --transport http pinloom ${mcpUrl} --header "Authorization: Bearer ${token}"`
}

function jsonSnippet(token: string, mcpUrl: string): string {
  return [
    '{',
    '  "mcpServers": {',
    '    "pinloom": {',
    `      "url": "${mcpUrl}",`,
    `      "headers": { "Authorization": "Bearer ${token}" }`,
    '    }',
    '  }',
    '}',
  ].join('\n')
}

function codexSnippet(token: string, mcpUrl: string): string {
  return [
    '[mcp_servers.pinloom]',
    `url = "${mcpUrl}"`,
    `http_headers = { Authorization = "Bearer ${token}" }`,
  ].join('\n')
}

function snippetFor(tab: AgentTabId, token: string, mcpUrl: string): string {
  if (tab === 'claude') return claudeSnippet(token, mcpUrl)
  if (tab === 'codex') return codexSnippet(token, mcpUrl)
  return jsonSnippet(token, mcpUrl)
}

export function AgentStep({
  busy,
  error,
  onContinue,
  onSkip,
  onClearError,
  onKeyCreated,
}: {
  busy: boolean
  error: string | null
  onContinue: () => void
  onSkip: () => void
  onClearError: () => void
  onKeyCreated: () => void
}) {
  const [origin, setOrigin] = useState<string>(site.url)
  const [activeTab, setActiveTab] = useState<AgentTabId>('claude')
  const [created, setCreated] = useState<CreatedApiToken | null>(null)
  const [creating, setCreating] = useState(false)
  const [tokenError, setTokenError] = useState<string | null>(null)

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const mcpUrl = `${origin}/api/mcp`
  const snippetToken = created?.rawToken ?? 'plm_your_token'
  const activeTabInfo = AGENT_TABS.find((tab) => tab.id === activeTab) ?? AGENT_TABS[0]!
  const snippet = snippetFor(activeTab, snippetToken, mcpUrl)

  async function handleCreateKey() {
    if (creating) return
    setCreating(true)
    setTokenError(null)
    onClearError()
    try {
      const token = await createToken('Onboarding key')
      setCreated(token)
      onKeyCreated()
    } catch (err) {
      setTokenError(errorMessage(err, 'We could not create the key. Try again.'))
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="ob-form">
      <StepProgress step={3} />
      <p className="ob-eyebrow">Agent</p>
      <h2 className="ob-title">Connect your agent</h2>
      <p className="ob-sub">
        Create a provisional API key for Claude Code, Cursor, or Codex. The key activates when your
        payment is confirmed.
      </p>

      <section className="ob-agent-block" aria-labelledby="ob-agent-key-title">
        <div className="ob-agent-head">
          <div>
            <h3 id="ob-agent-key-title">API key</h3>
            <p>Create a key now so your agent is ready as soon as the workspace unlocks.</p>
          </div>
          {!created ? (
            <button
              type="button"
              className="ob-btn ob-btn-primary"
              onClick={() => void handleCreateKey()}
              disabled={creating || busy}
            >
              {creating ? <Spinner size={15} /> : <KeyRound size={15} aria-hidden="true" />}
              {creating ? 'Creating key...' : 'Create API key'}
            </button>
          ) : null}
        </div>

        {created ? (
          <div className="ob-key-reveal" role="status" aria-live="polite">
            <div className="ob-key-reveal-head">
              <div>
                <strong>{created.name}</strong>
                <span>Copy this key now. It will not be shown again.</span>
              </div>
              <CopyButton
                value={created.rawToken}
                label="Copy key"
                copiedLabel="Key copied"
                variant="secondary"
                size="sm"
              />
            </div>
            <code className="ob-key-value">{created.rawToken}</code>
          </div>
        ) : null}

        {tokenError ? (
          <div className="ob-error" role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>{tokenError}</span>
          </div>
        ) : null}

        <p className="ob-key-note">
          <LockKeyhole size={14} aria-hidden="true" />
          <span>This key is provisional. It cannot connect until payment is confirmed.</span>
        </p>
      </section>

      <div className="ob-mcp-row">
        <div className="ob-mcp-text">
          <span>MCP server URL</span>
          <code>{mcpUrl}</code>
        </div>
        <CopyButton
          value={mcpUrl}
          label="Copy URL"
          copiedLabel="URL copied"
          variant="secondary"
          size="sm"
        />
      </div>

      <section className="ob-agent-snippets" aria-labelledby="ob-agent-snippets-title">
        <div className="ob-agent-head">
          <div>
            <h3 id="ob-agent-snippets-title">Agent setup</h3>
            <p>
              {created
                ? 'Copy the snippet into your agent. Finish plan setup to activate the key.'
                : 'The snippets use a placeholder key until you create one.'}
            </p>
          </div>
        </div>

        <div className="ob-tabs" role="group" aria-label="Choose an agent">
          {AGENT_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={cx('ob-tab', activeTab === tab.id && 'is-active')}
              aria-pressed={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="ob-code-block">
          <div className="ob-code-head">
            <span>{activeTabInfo.label}</span>
            <CopyButton
              value={snippet}
              label="Copy snippet"
              copiedLabel="Copied"
              variant="secondary"
              size="sm"
            />
          </div>
          <pre tabIndex={0} aria-label={`${activeTabInfo.label} setup snippet`}>
            <code>{snippet}</code>
          </pre>
        </div>
        <p className="ob-hint">{activeTabInfo.hint}</p>
      </section>

      <StepError message={error} />

      <div className="ob-actions">
        <button type="button" className="ob-btn ob-btn-ghost" onClick={onSkip} disabled={busy || creating}>
          Skip for now
        </button>
        <button
          type="button"
          className="ob-btn ob-btn-primary"
          onClick={onContinue}
          disabled={busy || creating}
        >
          {busy ? <Spinner size={15} /> : null}
          {busy ? 'Saving...' : 'Continue'}
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Step 4: Plan
// ---------------------------------------------------------------------------

type LockKind = 'never_paid' | 'past_due' | 'churned'

function lockKindFor(access: Access | null): LockKind {
  if (!access) return 'never_paid'
  const state = access.state.toLowerCase()
  const reason = (access.reason ?? '').toLowerCase()
  if (
    state.includes('past_due') ||
    state.includes('dunning') ||
    reason.includes('past_due') ||
    reason.includes('payment_failed') ||
    reason.includes('payment failed')
  ) {
    return 'past_due'
  }
  if (
    state.includes('churn') ||
    state.includes('expired') ||
    state.includes('cancel') ||
    reason.includes('churn') ||
    reason.includes('monthly') ||
    reason.includes('ended') ||
    access.wasPaid
  ) {
    return 'churned'
  }
  return 'never_paid'
}

export function PlanStep({
  access,
  notice,
  busyInterval,
  error,
  onChoose,
  onClearError,
}: {
  access: Access | null
  notice: 'cancelled' | null
  busyInterval: BillingInterval | null
  error: string | null
  onChoose: (interval: BillingInterval) => void
  onClearError: () => void
}) {
  const lock = lockKindFor(access)
  const busy = busyInterval !== null

  function choose(interval: BillingInterval) {
    if (busy) return
    onClearError()
    onChoose(interval)
  }

  return (
    <div className="ob-form ob-form-plan">
      <p className="ob-eyebrow">Plan</p>
      <h2 className="ob-title">Choose your plan</h2>
      <p className="ob-sub">
        Both plans include every feature. Pick the payment that fits how you work.
      </p>

      {notice === 'cancelled' ? (
        <div className="ob-notice" role="status">
          <Info size={16} aria-hidden="true" />
          <span>Payment not completed. Your setup is saved. Choose a plan when you&apos;re ready.</span>
        </div>
      ) : null}

      {lock === 'never_paid' ? (
        <div className="ob-notice" role="status">
          <span>Choose a plan to unlock your workspace.</span>
        </div>
      ) : lock === 'past_due' ? (
        <div className="ob-notice ob-notice-danger" role="alert">
          <TriangleAlert size={16} aria-hidden="true" />
          <div className="ob-notice-body">
            <strong>Payment failed. Your workspace is locked.</strong>
            <span>Projects, notes, screenshots, and keys are saved. Update your payment method to restore access.</span>
            <Link
              to="/app/settings"
              search={{ tab: 'billing' }}
              className="ob-btn ob-btn-secondary ob-btn-sm"
            >
              Update payment method
            </Link>
          </div>
        </div>
      ) : lock === 'churned' ? (
        <div className="ob-notice ob-notice-danger" role="status">
          <LockKeyhole size={16} aria-hidden="true" />
          <div className="ob-notice-body">
            <strong>Your workspace is locked.</strong>
            <span>Your plan is no longer active. Projects, notes, screenshots, and keys are saved. Choose a plan to unlock them.</span>
          </div>
        </div>
      ) : null}

      {lock !== 'past_due' ? (
      <div className="ob-plan-grid">
        <article className="ob-plan-card" aria-labelledby="ob-plan-once-title">
          <div className="ob-plan-card-head">
            <h3 id="ob-plan-once-title">One-time</h3>
            <span className="ob-plan-term">No renewal</span>
          </div>
          <div className="ob-plan-price">
            <span className="ob-plan-amount">$19</span>
            <span className="ob-plan-per">once</span>
          </div>
          <p className="ob-plan-desc">Pay once. Keep lifetime Cloud access. No renewal.</p>
          <ul className="ob-plan-list">
            <li>
              <Check size={14} aria-hidden="true" />
              <span>No renewal</span>
            </li>
            <li>
              <Check size={14} aria-hidden="true" />
              <span>7-day full refund</span>
            </li>
            <li>
              <Check size={14} aria-hidden="true" />
              <span>Every feature included</span>
            </li>
          </ul>
          <button
            type="button"
            className="ob-btn ob-btn-primary ob-plan-cta"
            onClick={() => choose('lifetime')}
            disabled={busy}
            aria-busy={busyInterval === 'lifetime' || undefined}
          >
            {busyInterval === 'lifetime' ? <Spinner size={15} /> : null}
            {busyInterval === 'lifetime' ? 'Opening checkout...' : 'Pay $19 once'}
          </button>
        </article>

        <article className="ob-plan-card" aria-labelledby="ob-plan-monthly-title">
          <div className="ob-plan-card-head">
            <h3 id="ob-plan-monthly-title">Monthly</h3>
            <span className="ob-plan-term">Cancel anytime</span>
          </div>
          <div className="ob-plan-price">
            <span className="ob-plan-amount">$5</span>
            <span className="ob-plan-per">/ month</span>
          </div>
          <p className="ob-plan-desc">Billed monthly. Cancel anytime; access continues through your paid period.</p>
          <ul className="ob-plan-list">
            <li>
              <Check size={14} aria-hidden="true" />
              <span>Cancel anytime</span>
            </li>
            <li>
              <Check size={14} aria-hidden="true" />
              <span>7-day full refund</span>
            </li>
            <li>
              <Check size={14} aria-hidden="true" />
              <span>Every feature included</span>
            </li>
          </ul>
          <button
            type="button"
            className="ob-btn ob-btn-secondary ob-plan-cta"
            onClick={() => choose('monthly')}
            disabled={busy}
            aria-busy={busyInterval === 'monthly' || undefined}
          >
            {busyInterval === 'monthly' ? <Spinner size={15} /> : null}
            {busyInterval === 'monthly' ? 'Opening checkout...' : 'Start monthly'}
          </button>
        </article>
      </div>
      ) : null}

      <StepError message={error} />

      <div className="ob-plan-foot">
        <p>
          Same features on both plans: unlimited projects, notes, client reviewers, team members,
          MCP, and REST agent access.
        </p>
        <p>
          Secure checkout by Dodo Payments.{' '}
          <Link to="/refund-policy" className="d-textlink">
            7-day full refund policy
          </Link>
        </p>
        <p className="ob-plan-selfhost">
          <Link to="/self-host" className="d-textlink">
            Self-host Pinloom for free under MIT
          </Link>
        </p>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Verifying + complete states
// ---------------------------------------------------------------------------

export function VerifyingScreen({
  busy,
  timedOut,
  error,
  onCheckAgain,
}: {
  busy: boolean
  timedOut: boolean
  error: string | null
  onCheckAgain: () => void
}) {
  return (
    <div className="ob-form ob-status">
      <span className="ob-status-icon" aria-hidden="true">
        <Spinner size={22} />
      </span>
      <h2 className="ob-title">Checking your payment...</h2>
      <p className="ob-sub">
        We&apos;re waiting for payment confirmation. This page updates automatically.
      </p>
      {timedOut ? (
        <p className="ob-hint">
          This is taking longer than expected. Check again or keep this page open.
        </p>
      ) : null}
      <StepError message={error} />
      <div className="ob-status-actions">
        <button type="button" className="ob-btn ob-btn-secondary" onClick={onCheckAgain} disabled={busy}>
          {busy ? <Spinner size={15} /> : <RefreshCw size={15} aria-hidden="true" />}
          {busy ? 'Checking...' : 'Check again'}
        </button>
      </div>
      <p className="ob-status-note">
        After confirmation, your workspace unlocks and your provisional agent key becomes active.
      </p>
    </div>
  )
}

export function CompleteScreen({
  projectId,
  workspaceName,
  showConnectAgent,
}: {
  projectId?: string
  workspaceName: string
  showConnectAgent: boolean
}) {
  return (
    <div className="ob-form ob-status">
      <span className="ob-status-icon ob-status-icon-success" aria-hidden="true">
        <CheckCircle2 size={24} />
      </span>
      <h2 className="ob-title">You&apos;re in. Your workspace is ready.</h2>
      <p className="ob-sub">
        {workspaceName ? `${workspaceName} is unlocked and ready for client reviews.` : 'Your workspace is unlocked and ready for client reviews.'}
      </p>
      <div className="ob-status-actions">
        {projectId ? (
          <Link
            to="/app/projects/$projectId"
            params={{ projectId }}
            className="ob-btn ob-btn-primary"
          >
            Open project
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        ) : (
          <Link to="/app" className="ob-btn ob-btn-primary">
            Open workspace
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        )}
        {showConnectAgent ? (
          <Link
            to="/app/settings"
            search={{ tab: 'api-keys' }}
            className="ob-btn ob-btn-secondary"
          >
            <ShieldCheck size={15} aria-hidden="true" />
            Connect your agent
          </Link>
        ) : null}
      </div>
    </div>
  )
}
