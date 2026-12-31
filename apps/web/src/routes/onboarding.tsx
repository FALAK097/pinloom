import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  Globe,
  Layers,
  MousePointerClick,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

import { Logo } from '../components/Brand'
import { Spinner } from '../components/dashboard/ui'
import {
  ApiError,
  claimSampleProject,
  createProject,
  errorMessage,
  getMe,
  normalizePlan,
  saveOnboarding,
} from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'

export const Route = createFileRoute('/onboarding')({
  head: () =>
    buildHead({
      title: 'Start your first review | Pinloom',
      description: 'Try the sample project or add your own site to start your first Pinloom review.',
      path: '/onboarding',
      robots: 'noindex, nofollow',
    }),
  component: OnboardingPage,
})

const BENEFITS = [
  {
    icon: MousePointerClick,
    title: 'Pin notes to the exact element',
    body: 'Your client clicks the thing, types the change, and you see the selector and screenshot.',
  },
  {
    icon: Layers,
    title: 'One calm inbox and a fix packet',
    body: 'Reply, resolve and hand the whole round to Claude Code, Cursor or Codex.',
  },
  {
    icon: ShieldCheck,
    title: '$19 once — only when you send',
    body: 'Test the sample for free. Pay once when you are ready to send a client review.',
  },
]

function siteNameFromUrl(raw: string): string {
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    const host = url.hostname.replace(/^www\./i, '')
    return host || 'My site'
  } catch {
    return 'My site'
  }
}

function cleanSiteUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

function OnboardingPage() {
  const navigate = useNavigate()
  const urlId = useId()
  const [booted, setBooted] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [siteUrl, setSiteUrl] = useState('')
  const [busy, setBusy] = useState<'sample' | 'site' | 'skip' | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getMe()
      .then((me) => {
        if (cancelled) return
        if (!me) {
          navigate({ to: '/login', replace: true })
          return
        }
        const plan = normalizePlan(me.workspace.plan)
        const active = me.isSelfHosted || plan === 'pro' || plan === 'enterprise'
        if (active || me.onboardingCompleted) {
          navigate({ to: '/app', replace: true })
          return
        }
        setBooted(true)
      })
      .catch((err) => {
        if (cancelled) return
        setBootError(errorMessage(err, 'We could not load onboarding. Try again.'))
      })
    return () => {
      cancelled = true
    }
  }, [navigate])

  async function startSample() {
    if (busy) return
    setBusy('sample')
    setError(null)
    try {
      await saveOnboarding({ completed: true })
      const { project } = await claimSampleProject()
      navigate({ to: '/app/projects/$projectId', params: { projectId: project.id }, replace: true })
    } catch (err) {
      setError(errorMessage(err, 'We could not open the sample project. Try again.'))
      setBusy(null)
    }
  }

  async function handleSiteSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const cleaned = cleanSiteUrl(siteUrl)
    if (!cleaned) {
      setError('Paste your site URL to continue, or try the sample project first.')
      return
    }
    setBusy('site')
    setError(null)
    try {
      await saveOnboarding({ completed: true })
      const project = await createProject({ name: siteNameFromUrl(cleaned), siteUrl: cleaned })
      navigate({ to: '/app/projects/$projectId', params: { projectId: project.id }, replace: true })
    } catch (err) {
      if (err instanceof ApiError && err.upgrade) {
        navigate({ to: '/app/projects', replace: true })
        return
      }
      setError(errorMessage(err, 'We could not create the project. Try again.'))
      setBusy(null)
    }
  }

  async function skipForNow() {
    if (busy) return
    setBusy('skip')
    setError(null)
    try {
      await saveOnboarding({ completed: true })
      navigate({ to: '/app', replace: true })
    } catch (err) {
      setError(errorMessage(err, 'We could not save your progress. Try again.'))
      setBusy(null)
    }
  }

  if (bootError) {
    return (
      <div className="ob-boot">
        <div className="ob-boot-inner" role="alert">
          <TriangleAlert size={22} aria-hidden="true" />
          <h1>We could not open setup</h1>
          <p>{bootError}</p>
          <button type="button" className="ob-btn ob-btn-primary" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!booted) {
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

  return (
    <div className="ob-page">
      <aside className="ob-side" aria-label="About Pinloom">
        <div className="ob-brand">
          <Logo asLink={false} />
        </div>

        <div className="ob-side-copy">
          <h1>See your client&apos;s feedback pinned to the page.</h1>
          <p>No client logins, no screenshot scavenger hunt. Try it in under a minute.</p>
        </div>

        <ul className="ob-benefits">
          {BENEFITS.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.title} className="ob-benefit">
                <span className="ob-benefit-icon" aria-hidden="true">
                  <Icon size={16} />
                </span>
                <span>
                  <strong>{item.title}</strong>
                  <span>{item.body}</span>
                </span>
              </li>
            )
          })}
        </ul>
      </aside>

      <main className="ob-main">
        <div className="ob-mobile-head">
          <Logo asLink={false} />
        </div>

        <div className="ob-form">
          <p className="ob-eyebrow">First review</p>
          <h2 className="ob-title">What are we reviewing?</h2>
          <p className="ob-sub">
            Pick the fastest way in. You can add more sites later, and every answer here stays optional.
          </p>

          <div className="ob-choice-grid">
            <button
              type="button"
              className="ob-choice ob-choice-primary"
              onClick={() => void startSample()}
              disabled={busy !== null}
            >
              <span className="ob-choice-icon" aria-hidden="true">
                <MousePointerClick size={22} />
              </span>
              <span className="ob-choice-body">
                <span className="ob-choice-title">
                  Try the sample project
                  <span className="ob-chip">Recommended</span>
                </span>
                <span className="ob-choice-desc">
                  A real demo site with two sample notes already waiting. Pin a note, see it in the inbox,
                  and copy a fix packet before touching your own site.
                </span>
                <span className="ob-choice-meta">
                  {busy === 'sample' ? <Spinner size={14} /> : <Sparkles size={14} aria-hidden="true" />}
                  {busy === 'sample' ? 'Opening the sample...' : 'No card needed · takes about a minute'}
                </span>
              </span>
              <ArrowRight size={18} className="ob-choice-arrow" aria-hidden="true" />
            </button>

            <form className="ob-choice ob-choice-site" onSubmit={(event) => void handleSiteSubmit(event)} noValidate>
              <span className="ob-choice-icon" aria-hidden="true">
                <Globe size={22} />
              </span>
              <div className="ob-choice-body">
                <span className="ob-choice-title">Use my own site</span>
                <span className="ob-choice-desc">
                  Paste the site you want reviewed. We&apos;ll give you one script tag, a ready review link,
                  and a check that the script is installed.
                </span>
                <div className="ob-url-row">
                  <label htmlFor={urlId} className="d-sr-only">
                    Site URL
                  </label>
                  <input
                    id={urlId}
                    className="ob-input"
                    type="url"
                    inputMode="url"
                    placeholder="https://acme.com"
                    value={siteUrl}
                    onChange={(event) => {
                      setSiteUrl(event.target.value)
                      if (error) setError(null)
                    }}
                    autoComplete="url"
                    disabled={busy !== null}
                  />
                  <button type="submit" className="ob-btn ob-btn-secondary" disabled={busy !== null || !siteUrl.trim()}>
                    {busy === 'site' ? <Spinner size={15} /> : null}
                    {busy === 'site' ? 'Creating...' : 'Continue'}
                  </button>
                </div>
              </div>
            </form>
          </div>

          {error ? (
            <div className="ob-error" role="alert">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="ob-skip">
            <button type="button" className="d-linkbtn" onClick={() => void skipForNow()} disabled={busy !== null}>
              {busy === 'skip' ? 'Opening your dashboard...' : 'Skip for now — take me to the dashboard'}
            </button>
            <span className="ob-skip-note">
              <Check size={14} aria-hidden="true" />
              $19 one-time when you send a real review link
            </span>
          </div>
        </div>
      </main>
    </div>
  )
}
