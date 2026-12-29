import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Sparkles, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import {
  AuthDivider,
  AuthShell,
  GoogleAuthButton,
  PasswordInput,
  oauthErrorMessage,
} from '../components/dashboard/AuthShell'
import { cx, validateEmail } from '../components/dashboard/format'
import {
  ApiError,
  createCheckout,
  errorMessage,
  getMe,
  signup,
  type BillingInterval,
} from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'

type AuthSearch = {
  plan?: 'pro'
  interval?: 'monthly' | 'annual'
  invite?: string
  email?: string
  oauth_error?: string
}

function validateAuthSearch(search: Record<string, unknown>): AuthSearch {
  const requestedPlan = typeof search.plan === 'string' ? search.plan.toLowerCase() : ''
  const plan = requestedPlan === 'pro' || requestedPlan === 'studio' || requestedPlan === 'agency' ? ('pro' as const) : undefined
  const interval =
    search.interval === 'monthly' || search.interval === 'annual' ? search.interval : undefined
  const invite =
    typeof search.invite === 'string' && search.invite.trim() && search.invite.trim().length <= 200
      ? search.invite.trim()
      : undefined
  const email =
    typeof search.email === 'string' && search.email.trim() && search.email.trim().length <= 254
      ? search.email.trim()
      : undefined
  const oauth_error =
    typeof search.oauth_error === 'string' && search.oauth_error.trim() && search.oauth_error.trim().length <= 60
      ? search.oauth_error.trim()
      : undefined
  return { plan, interval, invite, email, oauth_error }
}

export const Route = createFileRoute('/signup')({
  validateSearch: (search: Record<string, unknown>): AuthSearch => validateAuthSearch(search),
  head: () =>
    buildHead({
      title: 'Create an account | Pinloom',
      description:
        'Create a free Pinloom account for one live site, 20 notes a month, unlimited client reviewers, one integration, and AI-ready fix packets.',
      path: '/signup',
      robots: 'noindex, follow',
    }),
  component: SignupPage,
})

const PLAN_SUMMARY: Record<'pro', { name: string; monthly: number; annualMonthly: string; annualTotal: number }> = {
  pro: { name: 'Pro', monthly: 10, annualMonthly: (70 / 12).toFixed(2), annualTotal: 70 },
}

function SignupPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  const nameId = useId()
  const emailId = useId()
  const passwordId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState(search.email ?? '')
  const [password, setPassword] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(oauthErrorMessage(search.oauth_error))
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    getMe()
      .then((me) => {
        if (cancelled || !me) return
        if (search.invite) {
          navigate({ to: '/invite/$token', params: { token: search.invite }, replace: true })
        } else {
          navigate({ to: '/app', replace: true })
        }
      })
      .catch(() => {
        // Unauthenticated visitors stay on the sign-up form.
      })
    return () => {
      cancelled = true
    }
  }, [navigate, search.invite])

  useEffect(() => {
    if (search.email) setEmail(search.email)
  }, [search.email])

  useEffect(() => {
    const next = oauthErrorMessage(search.oauth_error)
    if (next) setFormError(next)
  }, [search.oauth_error])

  const inviteToken = search.invite

  const selectedPlan = search.plan
  const interval: BillingInterval = search.interval ?? 'monthly'
  const planInfo = selectedPlan ? PLAN_SUMMARY[selectedPlan] : null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const cleanName = name.trim()
    const nextNameError = cleanName.length < 2 ? 'Enter your name so clients know who is replying.' : null
    const nextEmailError = validateEmail(email)
    const nextPasswordError = password.length < 8 ? 'Use at least 8 characters for your password.' : null

    setNameError(nextNameError)
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setFormError(null)

    if (nextNameError) {
      nameRef.current?.focus()
      return
    }
    if (nextEmailError) {
      emailRef.current?.focus()
      return
    }
    if (nextPasswordError) {
      passwordRef.current?.focus()
      return
    }

    setSubmitting(true)
    try {
      await signup({ name: cleanName, email: email.trim(), password, ...(inviteToken ? { inviteToken } : {}) })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError('That email already has a Pinloom account. Sign in instead, or use another email.')
      } else {
        setFormError(errorMessage(error, 'We could not create your account. Try again.'))
      }
      setSubmitting(false)
      return
    }

    if (!selectedPlan || inviteToken) {
      navigate({ to: '/app', replace: true })
      return
    }

    try {
      const { checkoutUrl } = await createCheckout(selectedPlan, interval)
      window.location.assign(checkoutUrl)
    } catch (error) {
      const unavailable = error instanceof ApiError && (error.status === 503 || error.code === 'not_configured')
      navigate({
        to: '/app/billing',
        search: { checkout: unavailable ? 'unavailable' : 'error' },
        replace: true,
      })
    }
  }

  const switchSearch = {
    ...(selectedPlan ? { plan: selectedPlan } : {}),
    ...(search.interval ? { interval: search.interval } : {}),
    ...(inviteToken ? { invite: inviteToken } : {}),
    ...(search.email ? { email: search.email } : {}),
  }

  return (
    <AuthShell
      title={inviteToken ? 'Join your team' : 'Create an account'}
      subtitle={
        inviteToken
          ? 'Create your account with the invited email and you will land in your team workspace right after.'
          : 'Start free with one site, or pick a paid plan and check out right after signup.'
      }
      notice={
        planInfo && selectedPlan ? (
          <div className="auth-plan">
            <span className="auth-plan-icon" aria-hidden="true">
              <Sparkles size={15} />
            </span>
            <div className="auth-plan-text">
              <strong>
                {planInfo.name} plan selected
                <span className="auth-plan-price">
                  {interval === 'annual'
                    ? `$${planInfo.annualMonthly}/mo, billed $${planInfo.annualTotal} yearly`
                    : `$${planInfo.monthly}/month`}
                </span>
              </strong>
              <span>Checkout opens right after your account is created. Cancel anytime.</span>
            </div>
          </div>
        ) : undefined
      }
      footer={
        <p>
          Already have an account?{' '}
          <Link to="/login" search={switchSearch} className="auth-link">
            Sign in
          </Link>
        </p>
      }
    >
      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        {formError ? (
          <div className="auth-alert" role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <GoogleAuthButton
          mode="signup"
          invite={inviteToken}
          plan={selectedPlan}
          interval={search.interval}
          disabled={submitting}
        />
        <AuthDivider label="or sign up with email" />

        <div className={cx('auth-field', nameError && 'has-error')}>
          <label className="auth-label" htmlFor={nameId}>
            Your name
          </label>
          <input
            id={nameId}
            ref={nameRef}
            className={cx('auth-input', nameError && 'has-error')}
            type="text"
            autoComplete="name"
            placeholder="Alex Morgan"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (nameError) setNameError(null)
              if (formError) setFormError(null)
            }}
            disabled={submitting}
            maxLength={80}
            aria-invalid={nameError ? true : undefined}
            aria-describedby={nameError ? `${nameId}-error` : undefined}
            data-autofocus
            required
          />
          {nameError ? (
            <p id={`${nameId}-error`} className="auth-error" role="alert">
              {nameError}
            </p>
          ) : null}
        </div>

        <div className={cx('auth-field', emailError && 'has-error')}>
          <label className="auth-label" htmlFor={emailId}>
            Work email
          </label>
          {inviteToken ? (
            <p className="auth-hint">Use the email address your invite was sent to so you join the right workspace.</p>
          ) : null}
          <input
            id={emailId}
            ref={emailRef}
            className={cx('auth-input', emailError && 'has-error')}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="you@studio.com"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (emailError) setEmailError(null)
              if (formError) setFormError(null)
            }}
            disabled={submitting}
            aria-invalid={emailError ? true : undefined}
            aria-describedby={emailError ? `${emailId}-error` : undefined}
            required
          />
          {emailError ? (
            <p id={`${emailId}-error`} className="auth-error" role="alert">
              {emailError}
            </p>
          ) : null}
        </div>

        <div className={cx('auth-field', passwordError && 'has-error')}>
          <label className="auth-label" htmlFor={passwordId}>
            Password
          </label>
          <PasswordInput
            id={passwordId}
            value={password}
            onChange={(value) => {
              setPassword(value)
              if (passwordError) setPasswordError(null)
              if (formError) setFormError(null)
            }}
            placeholder="At least 8 characters"
            autoComplete="new-password"
            invalid={Boolean(passwordError)}
            describedBy={passwordError ? `${passwordId}-error` : `${passwordId}-hint`}
            disabled={submitting}
            inputRef={passwordRef}
          />
          {passwordError ? (
            <p id={`${passwordId}-error`} className="auth-error" role="alert">
              {passwordError}
            </p>
          ) : (
            <p id={`${passwordId}-hint`} className="auth-hint">
              Use 8 or more characters.
            </p>
          )}
        </div>

        <button
          type="submit"
          className="d-btn d-btn-primary auth-submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
        >
          <span>
            {submitting
              ? 'Creating account...'
              : inviteToken
                ? 'Create account and join'
                : selectedPlan
                  ? 'Create account and continue'
                  : 'Create account'}
          </span>
          {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>

        <p className="auth-terms">
          By creating an account you agree to the <Link to="/terms">terms</Link> and{' '}
          <Link to="/privacy">privacy policy</Link>.
        </p>
      </form>
    </AuthShell>
  )
}
