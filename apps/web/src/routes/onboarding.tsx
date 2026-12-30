import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  Code2,
  MessageSquare,
  Monitor,
  Palette,
  PenTool,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  User,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { Logo } from '../components/Brand'
import { cx } from '../components/dashboard/format'
import { Spinner } from '../components/dashboard/ui'
import {
  errorMessage,
  getMe,
  getOnboarding,
  normalizePlan,
  saveOnboarding,
  type OnboardingChannel,
  type OnboardingFocus,
  type OnboardingRole,
  type OnboardingTeamSize,
} from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'

export const Route = createFileRoute('/onboarding')({
  head: () =>
    buildHead({
      title: 'Set up your workspace | Pinloom',
      description: 'A few quick questions to tailor your Pinloom workspace.',
      path: '/onboarding',
      robots: 'noindex, nofollow',
    }),
  component: OnboardingPage,
})

type Option<T extends string> = {
  value: T
  title: string
  description?: string
  icon?: LucideIcon
  image?: string
}

const ROLE_OPTIONS: Array<Option<OnboardingRole>> = [
  { value: 'freelancer', title: 'Freelancer', description: 'I design or build sites for clients.', icon: PenTool },
  { value: 'studio', title: 'Web studio', description: 'A small studio shipping client sites.', icon: Briefcase },
  { value: 'agency', title: 'Agency', description: 'A larger team handling many clients.', icon: Building2 },
  { value: 'developer', title: 'Developer', description: 'I build and maintain sites in-house.', icon: Code2 },
  { value: 'other', title: 'Something else', description: 'I use Pinloom another way.', icon: Sparkles },
]

const FOCUS_OPTIONS: Array<Option<OnboardingFocus>> = [
  {
    value: 'client_reviews',
    title: 'Client reviews',
    description: 'Collect visual notes on live sites from clients.',
    icon: MessageSquare,
  },
  {
    value: 'staging_qa',
    title: 'Staging QA',
    description: 'Catch issues on previews before launch.',
    icon: Monitor,
  },
  {
    value: 'design_handoff',
    title: 'Design handoff',
    description: 'Point to exact elements during implementation.',
    icon: Palette,
  },
  {
    value: 'site_maintenance',
    title: 'Ongoing improvements',
    description: 'Keep a running list of site tweaks.',
    icon: RefreshCw,
  },
]

const TEAM_OPTIONS: Array<Option<OnboardingTeamSize>> = [
  { value: 'solo', title: 'Just me', description: 'I review sites on my own.', icon: User },
  { value: '2_5', title: '2–5 people', description: 'A small team or regular collaborators.', icon: Users },
  { value: '6_20', title: '6–20 people', description: 'A growing studio or agency.', icon: Users },
  { value: '21_plus', title: '21+ people', description: 'A larger organization.', icon: Building2 },
]

const CHANNEL_OPTIONS: Array<Option<OnboardingChannel>> = [
  { value: 'email', title: 'Email', image: '/integrations/email.svg' },
  { value: 'slack', title: 'Slack', image: '/integrations/slack.svg' },
  { value: 'google_chat', title: 'Google Chat', image: '/integrations/google-chat.svg' },
  { value: 'linear', title: 'Linear', image: '/integrations/linear.svg' },
  { value: 'github', title: 'GitHub', image: '/integrations/github.svg' },
  { value: 'notion', title: 'Notion', image: '/integrations/notion.svg' },
  { value: 'jira', title: 'Jira', image: '/integrations/jira.svg' },
]

const STEPS = [
  { id: 'role', label: 'About you', hint: 'How you work' },
  { id: 'focus', label: 'Your goal', hint: 'What you review' },
  { id: 'team', label: 'Your team', hint: 'Who reviews' },
  { id: 'channels', label: 'Delivery', hint: 'Where notes land' },
  { id: 'workspace', label: 'Workspace', hint: 'Name and finish' },
] as const

function optionTitle<T extends string>(options: Array<Option<T>>, value: T | null): string {
  return options.find((option) => option.value === value)?.title ?? 'Not set'
}

function OnboardingPage() {
  const navigate = useNavigate()
  const workspaceInputId = useId()

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [step, setStep] = useState(0)
  const [role, setRole] = useState<OnboardingRole | null>(null)
  const [focus, setFocus] = useState<OnboardingFocus | null>(null)
  const [teamSize, setTeamSize] = useState<OnboardingTeamSize | null>(null)
  const [channels, setChannels] = useState<OnboardingChannel[]>(['email'])
  const [workspaceName, setWorkspaceName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const finishedRef = useRef(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const me = await getMe()
        if (cancelled) return
        if (!me) {
          navigate({ to: '/login', replace: true })
          return
        }

        const plan = normalizePlan(me.workspace.plan)
        const active = me.isSelfHosted || plan === 'pro' || plan === 'enterprise'
        if (active) {
          navigate({ to: '/app', replace: true })
          return
        }
        if (me.onboardingCompleted) {
          navigate({ to: '/app/settings', search: { tab: 'billing' }, replace: true })
          return
        }

        const saved = await getOnboarding()
        if (cancelled) return
        const answers = saved.onboarding
        setRole(answers.role)
        setFocus(answers.focus)
        setTeamSize(answers.teamSize)
        setChannels(answers.channels.length > 0 ? answers.channels : ['email'])
        setWorkspaceName(saved.workspaceName || me.workspace.name)

        if (!answers.role) setStep(0)
        else if (!answers.focus) setStep(1)
        else if (!answers.teamSize) setStep(2)
        else if (answers.channels.length === 0) setStep(3)
        else setStep(4)

        setStatus('ready')
      } catch (err) {
        if (cancelled) return
        setLoadError(errorMessage(err, 'We could not load onboarding. Try again.'))
        setStatus('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [navigate])

  const isLast = step === STEPS.length - 1
  const cleanWorkspaceName = workspaceName.trim()
  const hasStarted = Boolean(role || focus || teamSize) || step > 0

  useEffect(() => {
    if (status !== 'ready' || !hasStarted) return
    function handlePageHide() {
      if (finishedRef.current) return
      try {
        const payload = new Blob([JSON.stringify({ reason: 'pagehide' })], { type: 'application/json' })
        navigator.sendBeacon('/api/onboarding/abandon', payload)
      } catch {
        // Best effort; the hourly scheduled job is the safety net.
      }
    }
    window.addEventListener('pagehide', handlePageHide)
    return () => window.removeEventListener('pagehide', handlePageHide)
  }, [status, hasStarted])

  const canContinue =
    step === 0
      ? Boolean(role)
      : step === 1
        ? Boolean(focus)
        : step === 2
          ? Boolean(teamSize)
          : step === 3
            ? channels.length > 0
            : cleanWorkspaceName.length >= 2 && cleanWorkspaceName.length <= 80

  function scrollTop() {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function goToStep(next: number) {
    if (saving) return
    setError(null)
    setStep(next)
    scrollTop()
  }

  function toggleChannel(value: OnboardingChannel) {
    setChannels((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    )
    if (error) setError(null)
  }

  async function handleContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canContinue || saving) return
    setSaving(true)
    setError(null)
    try {
      if (step === 0 && role) {
        await saveOnboarding({ role })
        goToStep(1)
      } else if (step === 1 && focus) {
        await saveOnboarding({ focus })
        goToStep(2)
      } else if (step === 2 && teamSize) {
        await saveOnboarding({ teamSize })
        goToStep(3)
      } else if (step === 3) {
        await saveOnboarding({ channels })
        goToStep(4)
      } else if (role && focus && teamSize) {
        await saveOnboarding({
          role,
          focus,
          teamSize,
          channels,
          workspaceName: cleanWorkspaceName,
          completed: true,
        })
        finishedRef.current = true
        navigate({
          to: '/app/settings',
          search: { tab: 'billing', welcome: '1' },
          replace: true,
        })
      }
    } catch (err) {
      setError(errorMessage(err, 'We could not save your answers. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="ob-boot" role="status" aria-live="polite">
        <div className="ob-boot-inner">
          <Logo asLink={false} size={34} />
          <Spinner size={18} />
          <p>Preparing your workspace...</p>
        </div>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="ob-boot">
        <div className="ob-boot-inner" role="alert">
          <TriangleAlert size={22} aria-hidden="true" />
          <h1>We could not open setup</h1>
          <p>{loadError}</p>
          <button type="button" className="ob-btn ob-btn-primary" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="ob-page">
      <aside className="ob-side" aria-label="Onboarding progress">
        <div className="ob-brand">
          <Logo />
        </div>

        <div className="ob-side-copy">
          <h1>Let&apos;s tailor your workspace.</h1>
          <p>A few quick questions so Pinloom fits how you review sites. You can change these later.</p>
        </div>

        <ol className="ob-rail">
          {STEPS.map((item, index) => {
            const state = index < step ? 'done' : index === step ? 'current' : 'upcoming'
            const content = (
              <>
                <span className="ob-rail-marker" aria-hidden="true">
                  {index < step ? <Check size={14} /> : index + 1}
                </span>
                <span className="ob-rail-text">
                  <strong>{item.label}</strong>
                  <span>{item.hint}</span>
                </span>
              </>
            )
            return (
              <li key={item.id} className={cx('ob-rail-item', `is-${state}`)}>
                {index < step ? (
                  <button
                    type="button"
                    className="ob-rail-button"
                    onClick={() => goToStep(index)}
                    aria-label={`Go back to ${item.label}`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className="ob-rail-button" aria-current={state === 'current' ? 'step' : undefined}>
                    {content}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </aside>

      <main className="ob-main">
        <div className="ob-mobile-head">
          <Logo />
          <span className="ob-mobile-count">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>
        <div className="ob-progress-mobile" aria-hidden="true">
          <span style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>

        <form className="ob-form" onSubmit={(event) => void handleContinue(event)} noValidate>

          {step === 0 ? (
            <>
              <h2 className="ob-title">What best describes how you work?</h2>
              <p className="ob-sub">This helps us shape your workspace defaults.</p>
              <fieldset className="ob-fieldset">
                <legend className="d-sr-only">How you work</legend>
                <div className="ob-options ob-options-2">
                  {ROLE_OPTIONS.map((option) => {
                    const Icon = option.icon!
                    return (
                      <label key={option.value} className={cx('ob-option', role === option.value && 'is-selected')}>
                        <input
                          type="radio"
                          name="onboarding-role"
                          value={option.value}
                          checked={role === option.value}
                          onChange={() => {
                            setRole(option.value)
                            if (error) setError(null)
                          }}
                          className="ob-control"
                        />
                        <span className="ob-option-icon" aria-hidden="true">
                          <Icon size={20} />
                        </span>
                        <span className="ob-option-body">
                          <strong>{option.title}</strong>
                          {option.description ? <span>{option.description}</span> : null}
                        </span>
                        <span className="ob-option-check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <h2 className="ob-title">What will you use Pinloom for first?</h2>
              <p className="ob-sub">Pick the one that fits best right now.</p>
              <fieldset className="ob-fieldset">
                <legend className="d-sr-only">Primary goal</legend>
                <div className="ob-options ob-options-2">
                  {FOCUS_OPTIONS.map((option) => {
                    const Icon = option.icon!
                    return (
                      <label key={option.value} className={cx('ob-option', focus === option.value && 'is-selected')}>
                        <input
                          type="radio"
                          name="onboarding-focus"
                          value={option.value}
                          checked={focus === option.value}
                          onChange={() => {
                            setFocus(option.value)
                            if (error) setError(null)
                          }}
                          className="ob-control"
                        />
                        <span className="ob-option-icon" aria-hidden="true">
                          <Icon size={20} />
                        </span>
                        <span className="ob-option-body">
                          <strong>{option.title}</strong>
                          {option.description ? <span>{option.description}</span> : null}
                        </span>
                        <span className="ob-option-check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <h2 className="ob-title">Who will review feedback with you?</h2>
              <p className="ob-sub">You can invite teammates later from Settings.</p>
              <fieldset className="ob-fieldset">
                <legend className="d-sr-only">Team size</legend>
                <div className="ob-options ob-options-2">
                  {TEAM_OPTIONS.map((option) => {
                    const Icon = option.icon!
                    return (
                      <label key={option.value} className={cx('ob-option', teamSize === option.value && 'is-selected')}>
                        <input
                          type="radio"
                          name="onboarding-team"
                          value={option.value}
                          checked={teamSize === option.value}
                          onChange={() => {
                            setTeamSize(option.value)
                            if (error) setError(null)
                          }}
                          className="ob-control"
                        />
                        <span className="ob-option-icon" aria-hidden="true">
                          <Icon size={20} />
                        </span>
                        <span className="ob-option-body">
                          <strong>{option.title}</strong>
                          {option.description ? <span>{option.description}</span> : null}
                        </span>
                        <span className="ob-option-check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <h2 className="ob-title">Where should new feedback land?</h2>
              <p className="ob-sub">Select any that apply. You can connect them later in Settings.</p>
              <fieldset className="ob-fieldset">
                <legend className="d-sr-only">Delivery channels</legend>
                <div className="ob-options ob-options-channels">
                  {CHANNEL_OPTIONS.map((option) => {
                    const selected = channels.includes(option.value)
                    return (
                      <label key={option.value} className={cx('ob-channel', selected && 'is-selected')}>
                        <input
                          type="checkbox"
                          name="onboarding-channels"
                          value={option.value}
                          checked={selected}
                          onChange={() => toggleChannel(option.value)}
                          className="ob-control"
                        />
                        <span className="ob-channel-icon" aria-hidden="true">
                          <img src={option.image} alt="" width={22} height={22} />
                        </span>
                        <span>{option.title}</span>
                        <span className="ob-option-check" aria-hidden="true">
                          <Check size={14} />
                        </span>
                      </label>
                    )
                  })}
                </div>
              </fieldset>
            </>
          ) : null}

          {step === 4 ? (
            <>
              <h2 className="ob-title">Name your workspace</h2>
              <p className="ob-sub">This appears in your dashboard and team invites.</p>
              <div className="ob-workspace-field">
                <label htmlFor={workspaceInputId} className="ob-label">
                  Workspace name
                </label>
                <input
                  id={workspaceInputId}
                  className="ob-input"
                  type="text"
                  value={workspaceName}
                  onChange={(event) => {
                    setWorkspaceName(event.target.value)
                    if (error) setError(null)
                  }}
                  maxLength={80}
                  autoComplete="organization"
                  placeholder="My studio"
                  disabled={saving}
                />
              </div>

              <dl className="ob-summary" aria-label="Your setup summary">
                <div>
                  <dt>Role</dt>
                  <dd>{optionTitle(ROLE_OPTIONS, role)}</dd>
                </div>
                <div>
                  <dt>Goal</dt>
                  <dd>{optionTitle(FOCUS_OPTIONS, focus)}</dd>
                </div>
                <div>
                  <dt>Team</dt>
                  <dd>{optionTitle(TEAM_OPTIONS, teamSize)}</dd>
                </div>
                <div>
                  <dt>Delivery</dt>
                  <dd>
                    {channels.length > 0
                      ? CHANNEL_OPTIONS.filter((option) => channels.includes(option.value))
                          .map((option) => option.title)
                          .join(', ')
                      : 'Not set'}
                  </dd>
                </div>
              </dl>
            </>
          ) : null}

          {error ? (
            <div className="ob-error" role="alert">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          {step === 3 && channels.length === 0 ? (
            <p className="ob-hint">Choose at least one delivery channel to continue.</p>
          ) : null}

          <div className="ob-actions">
            {step > 0 ? (
              <button
                type="button"
                className="ob-btn ob-btn-ghost"
                onClick={() => goToStep(step - 1)}
                disabled={saving}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back
              </button>
            ) : (
              <span />
            )}
            <button type="submit" className="ob-btn ob-btn-primary" disabled={!canContinue || saving}>
              {saving ? <Spinner size={15} /> : null}
              <span>{saving ? 'Saving...' : isLast ? 'Finish setup' : 'Continue'}</span>
              {!saving ? <ArrowRight size={16} aria-hidden="true" /> : null}
            </button>
          </div>
        </form>
      </main>
    </div>
  )
}
