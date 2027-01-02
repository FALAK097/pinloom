import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { CreditCard, KeyRound, ShieldCheck, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Logo } from '../components/Brand'
import { Spinner } from '../components/dashboard/ui'
import {
  AgentStep,
  CompleteScreen,
  PlanStep,
  QuestionsStep,
  VerifyingScreen,
  WorkspaceStep,
  type QuestionAnswers,
} from '../components/onboarding/OnboardingSteps'
import {
  completeOnboarding,
  createCheckout,
  errorMessage,
  getMe,
  getOnboarding,
  isMeActive,
  saveOnboarding,
  syncBilling,
  type Access,
  type BillingInterval,
  type Me,
  type OnboardingData,
  type SaveOnboardingInput,
} from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'

type OnboardingSearch = { checkout?: 'success' | 'cancelled' }

function validateOnboardingSearch(search: Record<string, unknown>): OnboardingSearch {
  const checkout = search.checkout
  if (checkout === 'success' || checkout === 'cancelled') return { checkout }
  return {}
}

export const Route = createFileRoute('/onboarding')({
  validateSearch: validateOnboardingSearch,
  head: () =>
    buildHead({
      title: 'Set up your studio | Pinloom',
      description:
        'Set up your Pinloom studio, connect your agent with a provisional API key, and choose a plan.',
      path: '/onboarding',
      robots: 'noindex, nofollow',
    }),
  component: OnboardingPage,
})

const SIDE_POINTS = [
  {
    icon: KeyRound,
    title: 'Connect your agent',
    body: 'Create a provisional API key now. It activates when payment is confirmed.',
  },
  {
    icon: CreditCard,
    title: 'One price, every feature',
    body: '$19 once or $5/month. Same features on both plans.',
  },
  {
    icon: ShieldCheck,
    title: '7-day full refund',
    body: 'Full refund within 7 days of payment through Dodo Payments.',
  },
]

type Stage = 'questions' | 'workspace' | 'agent' | 'plan' | 'verifying' | 'complete'

type Completion = {
  projectId?: string
  workspaceName?: string
}

function OnboardingPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()

  const [booted, setBooted] = useState(false)
  const [bootError, setBootError] = useState<string | null>(null)
  const [me, setMe] = useState<Me | null>(null)
  const [onboarding, setOnboarding] = useState<OnboardingData | null>(null)
  const [workspaceName, setWorkspaceName] = useState('')
  const [access, setAccess] = useState<Access | null>(null)
  const [stage, setStage] = useState<Stage | null>(null)

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [checkoutBusy, setCheckoutBusy] = useState<BillingInterval | null>(null)
  const [agentKeyCreated, setAgentKeyCreated] = useState(false)
  const [completion, setCompletion] = useState<Completion | null>(null)

  const [verifyAttempt, setVerifyAttempt] = useState(0)
  const [verifyBusy, setVerifyBusy] = useState(false)
  const [verifyTimedOut, setVerifyTimedOut] = useState(false)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  const savingRef = useRef(false)
  const checkoutRef = useRef(false)
  const finishingRef = useRef(false)

  async function finishActive(nextMe: Me, fallbackWorkspaceName?: string) {
    if (finishingRef.current) return
    finishingRef.current = true
    const nextWorkspace = fallbackWorkspaceName || nextMe.workspace.name
    try {
      const result = await completeOnboarding()
      setOnboarding(result.onboarding)
      setCompletion({
        ...(result.projectId ? { projectId: result.projectId } : {}),
        workspaceName: result.workspaceName || nextWorkspace,
      })
      if (result.workspaceName) setWorkspaceName(result.workspaceName)
    } catch {
      // The workspace is already active; do not trap the user on completion setup.
      setCompletion({ workspaceName: nextWorkspace })
    } finally {
      setStage('complete')
      setBooted(true)
    }
  }

  useEffect(() => {
    let cancelled = false
    setBootError(null)
    Promise.all([getMe(), getOnboarding()])
      .then(async ([freshMe, onboardingRes]) => {
        if (cancelled) return
        if (!freshMe) {
          navigate({ to: '/login', replace: true })
          return
        }

        const nextAccess = onboardingRes.access ?? freshMe.access
        const mergedMe: Me = {
          ...freshMe,
          access: nextAccess,
          limits: { ...freshMe.limits, active: freshMe.limits.active || nextAccess.active },
        }
        const active = freshMe.isSelfHosted || isMeActive(mergedMe)

        setMe(mergedMe)
        setOnboarding(onboardingRes.onboarding)
        setWorkspaceName(onboardingRes.workspaceName || freshMe.workspace.name || 'My studio')
        setAccess(nextAccess)
        setAgentKeyCreated(onboardingRes.hasAgentKey)

        if (active) {
          if (freshMe.isSelfHosted) {
            if (!freshMe.onboardingCompleted && !onboardingRes.onboarding.completedAt) {
              try {
                await completeOnboarding()
              } catch {
                // Self-hosted workspaces are already fully unlocked.
              }
            }
            if (!cancelled) navigate({ to: '/app', replace: true })
            return
          }
          const finishedSetup = onboardingRes.onboarding.step === 'done'
          if (finishedSetup) {
            navigate({ to: '/app', replace: true })
            return
          }
          if (cancelled) return
          await finishActive(
            mergedMe,
            onboardingRes.workspaceName || freshMe.workspace.name,
          )
          return
        }

        if (search.checkout === 'success') {
          setStage('verifying')
        } else if (search.checkout === 'cancelled') {
          setStage('plan')
        } else {
          const savedStep = onboardingRes.onboarding.step
          if (savedStep === 'questions' || savedStep === 'workspace' || savedStep === 'agent') {
            setStage(savedStep)
          } else {
            setStage('plan')
          }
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
  }, [navigate, search.checkout])

  // Wait for payment confirmation after checkout. Never unlock from the URL alone.
  useEffect(() => {
    if (stage !== 'verifying' || !booted) return
    let cancelled = false
    let timer: number | null = null
    let tick = 0
    const startedAt = Date.now()

    setVerifyBusy(true)
    setVerifyTimedOut(false)
    setVerifyError(null)

    async function runTick() {
      if (cancelled) return
      const shouldSync = tick <= 1
      tick += 1
      setVerifyBusy(true)
      try {
        if (shouldSync) {
          try {
            await syncBilling()
          } catch {
            // Fall through to /api/auth/me; webhooks may already have updated access.
          }
        }
        if (cancelled) return
        const fresh = await getMe()
        if (cancelled) return
        if (!fresh) {
          navigate({ to: '/login', replace: true })
          return
        }
        if (fresh.isSelfHosted || isMeActive(fresh)) {
          setMe(fresh)
          setAccess(fresh.access)
          await finishActive(fresh, workspaceName)
          return
        }
        setVerifyError(null)
      } catch (err) {
        if (!cancelled) {
          setVerifyError(errorMessage(err, 'We could not check your payment. Try again in a moment.'))
        }
      } finally {
        if (!cancelled) setVerifyBusy(false)
      }

      if (cancelled) return
      if (Date.now() - startedAt >= 60_000) {
        setVerifyTimedOut(true)
        return
      }
      timer = window.setTimeout(() => void runTick(), 5000)
    }

    void runTick()
    return () => {
      cancelled = true
      if (timer !== null) window.clearTimeout(timer)
    }
    // verifyAttempt restarts the polling window on a manual check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, booted, verifyAttempt])

  async function advance(patch: SaveOnboardingInput, next: Stage) {
    if (savingRef.current) return
    savingRef.current = true
    setBusy(true)
    setError(null)
    try {
      const result = await saveOnboarding(patch)
      setOnboarding(result.onboarding)
      if (result.workspaceName) setWorkspaceName(result.workspaceName)
      if (result.access) setAccess(result.access)
      if (result.hasAgentKey) setAgentKeyCreated(true)
      setStage(next)
    } catch (err) {
      setError(errorMessage(err, 'We could not save your progress. Try again.'))
    } finally {
      savingRef.current = false
      setBusy(false)
    }
  }

  function handleQuestionsContinue(answers: QuestionAnswers) {
    void advance(
      {
        step: 'workspace',
        role: answers.role,
        focus: answers.focus,
        referralSource: answers.referralSource,
        referralDetail: answers.referralDetail,
      },
      'workspace',
    )
  }

  function handleQuestionsSkip() {
    void advance(
      {
        step: 'workspace',
        role: null,
        focus: null,
        referralSource: null,
        referralDetail: null,
      },
      'workspace',
    )
  }

  function handleWorkspaceContinue(nextWorkspaceName: string, firstSiteUrl: string | null) {
    void advance({ step: 'agent', workspaceName: nextWorkspaceName, firstSiteUrl }, 'agent')
  }

  function handleWorkspaceSkipUrl(nextWorkspaceName: string) {
    void advance({ step: 'agent', workspaceName: nextWorkspaceName, firstSiteUrl: null }, 'agent')
  }

  function handleAgentContinue() {
    void advance({ step: 'plan' }, 'plan')
  }

  async function handleChoosePlan(interval: BillingInterval) {
    if (checkoutRef.current) return
    checkoutRef.current = true
    setCheckoutBusy(interval)
    setError(null)
    try {
      const saved = await saveOnboarding({ step: 'plan', planInterval: interval })
      setOnboarding(saved.onboarding)
      if (saved.workspaceName) setWorkspaceName(saved.workspaceName)
      if (saved.access) setAccess(saved.access)
      const { checkoutUrl } = await createCheckout('pro', interval, 'onboarding')
      window.location.assign(checkoutUrl)
    } catch (err) {
      setError(errorMessage(err, 'We could not start checkout. Try again in a moment.'))
      setCheckoutBusy(null)
      checkoutRef.current = false
    }
  }

  function handleCheckAgain() {
    if (verifyBusy) return
    setVerifyAttempt((attempt) => attempt + 1)
  }

  if (bootError) {
    return (
      <div className="ob-boot">
        <div className="ob-boot-inner" role="alert">
          <TriangleAlert size={22} aria-hidden="true" />
          <h1>We could not open setup</h1>
          <p>{bootError}</p>
          <button
            type="button"
            className="ob-btn ob-btn-primary"
            onClick={() => window.location.reload()}
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  if (!booted || !me || !onboarding || !stage) {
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

  const clearError = () => setError(null)

  return (
    <div className="ob-page">
      <aside className="ob-side" aria-label="About setup">
        <div className="ob-brand">
          <Logo asLink={false} />
        </div>

        <div className="ob-side-copy">
          <h1>Set up Pinloom for your studio.</h1>
          <p>
            Answer a few optional questions, connect your agent, then choose a plan. Your workspace
            unlocks as soon as payment is confirmed.
          </p>
        </div>

        <ul className="ob-benefits">
          {SIDE_POINTS.map((item) => {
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

        {stage === 'questions' ? (
          <QuestionsStep
            initial={{
              role: onboarding.role,
              focus: onboarding.focus,
              referralSource: onboarding.referralSource,
              referralDetail: onboarding.referralDetail,
            }}
            busy={busy}
            error={error}
            onContinue={handleQuestionsContinue}
            onSkip={handleQuestionsSkip}
            onClearError={clearError}
          />
        ) : null}

        {stage === 'workspace' ? (
          <WorkspaceStep
            initialWorkspaceName={workspaceName}
            initialSiteUrl={onboarding.firstSiteUrl ?? ''}
            busy={busy}
            error={error}
            onContinue={handleWorkspaceContinue}
            onSkipUrl={handleWorkspaceSkipUrl}
            onClearError={clearError}
          />
        ) : null}

        {stage === 'agent' ? (
          <AgentStep
            busy={busy}
            error={error}
            onContinue={handleAgentContinue}
            onSkip={handleAgentContinue}
            onClearError={clearError}
            onKeyCreated={() => setAgentKeyCreated(true)}
          />
        ) : null}

        {stage === 'plan' ? (
          <PlanStep
            access={access}
            notice={search.checkout === 'cancelled' ? 'cancelled' : null}
            busyInterval={checkoutBusy}
            error={error}
            onChoose={(interval) => void handleChoosePlan(interval)}
            onClearError={clearError}
          />
        ) : null}

        {stage === 'verifying' ? (
          <VerifyingScreen
            busy={verifyBusy}
            timedOut={verifyTimedOut}
            error={verifyError}
            onCheckAgain={handleCheckAgain}
          />
        ) : null}

        {stage === 'complete' ? (
          <CompleteScreen
            projectId={completion?.projectId}
            workspaceName={completion?.workspaceName ?? workspaceName}
            showConnectAgent={!agentKeyCreated}
          />
        ) : null}
      </main>
    </div>
  )
}
