import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Sparkles, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { AuthBoot, AuthShell, PasswordInput } from '../components/dashboard/AuthShell'
import { cx, validateEmail } from '../components/dashboard/format'
import {
  ApiError,
  createCheckout,
  errorMessage,
  getMe,
  signup,
  type BillingInterval,
} from '../lib/dashboard-client'

type AuthSearch = { plan?: 'studio' | 'agency'; interval?: 'monthly' | 'annual' }

function validateAuthSearch(search: Record<string, unknown>): AuthSearch {
  const plan = search.plan === 'studio' || search.plan === 'agency' ? search.plan : undefined
  const interval =
    search.interval === 'monthly' || search.interval === 'annual' ? search.interval : undefined
  return { plan, interval }
}

export const Route = createFileRoute('/signup')({
  validateSearch: (search: Record<string, unknown>): AuthSearch => validateAuthSearch(search),
  head: () => ({
    meta: [{ title: 'Create your studio | Pinloom Studio' }],
  }),
  component: SignupPage,
})

const PLAN_SUMMARY: Record<'studio' | 'agency', { name: string; monthly: number; annualMonthly: number; annualTotal: number }> = {
  studio: { name: 'Studio', monthly: 19, annualMonthly: 15, annualTotal: 180 },
  agency: { name: 'Agency', monthly: 49, annualMonthly: 41, annualTotal: 490 },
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

  const [checking, setChecking] = useState(true)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    getMe()
      .then((me) => {
        if (cancelled) return
        if (me) {
          navigate({ to: '/app', replace: true })
          return
        }
        setChecking(false)
      })
      .catch(() => {
        if (!cancelled) setChecking(false)
      })
    return () => {
      cancelled = true
    }
  }, [navigate])

  if (checking) return <AuthBoot />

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
      await signup({ name: cleanName, email: email.trim(), password })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError('That email already has a Pinloom account. Sign in instead, or use another email.')
      } else {
        setFormError(errorMessage(error, 'We could not create your account. Try again.'))
      }
      setSubmitting(false)
      return
    }

    if (!selectedPlan) {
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
  }

  return (
    <AuthShell
      title="Create your studio"
      subtitle="Start free with one site, or pick a paid plan and check out right after signup."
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
          <span>{submitting ? 'Creating studio...' : selectedPlan ? 'Create studio and continue' : 'Create studio'}</span>
          {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>

        <p className="auth-terms">
          By creating an account you agree to the <a href="/terms">terms</a> and{' '}
          <a href="/privacy">privacy policy</a>.
        </p>
      </form>
    </AuthShell>
  )
}
