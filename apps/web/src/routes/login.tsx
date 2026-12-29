import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import {
  AuthDivider,
  AuthShell,
  GoogleAuthButton,
  PasswordInput,
  oauthErrorMessage,
} from '../components/dashboard/AuthShell'
import { cx, validateEmail } from '../components/dashboard/format'
import { ApiError, errorMessage, getMe, login } from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'
import { site } from '../lib/site'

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

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): AuthSearch => validateAuthSearch(search),
  head: () =>
    buildHead({
      title: 'Sign in | Pinloom',
      description:
        'Sign in to your Pinloom workspace to review pinned website feedback, reply to clients, resolve notes, and copy structured AI fix packets.',
      path: '/login',
      robots: 'noindex, follow',
    }),
  component: LoginPage,
})

function LoginPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  const emailId = useId()
  const passwordId = useId()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [email, setEmail] = useState(search.email ?? '')
  const [password, setPassword] = useState('')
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
        // Unauthenticated visitors stay on the sign-in form.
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

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextEmailError = validateEmail(email)
    const nextPasswordError = password ? null : 'Enter your password.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setFormError(null)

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
      await login({ email: email.trim(), password })
      if (inviteToken) {
        navigate({ to: '/invite/$token', params: { token: inviteToken }, replace: true })
      } else {
        navigate({ to: '/app', replace: true })
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && error.code === 'google_only') {
        setFormError(error.message)
      } else if (error instanceof ApiError && error.status === 401) {
        setFormError("That email and password don't match. Check both and try again.")
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(error.message || 'Too many attempts. Wait a minute and try again.')
      } else {
        setFormError(errorMessage(error, 'We could not sign you in. Try again.'))
      }
      setSubmitting(false)
    }
  }

  const switchSearch = {
    ...(search.plan ? { plan: search.plan } : {}),
    ...(search.interval ? { interval: search.interval } : {}),
    ...(inviteToken ? { invite: inviteToken } : {}),
    ...(search.email ? { email: search.email } : {}),
  }

  return (
    <AuthShell
      title={inviteToken ? 'Sign in to join your team' : 'Welcome back'}
      subtitle={
        inviteToken
          ? 'Sign in with the account that matches your invite email. You will accept the invite in one click.'
          : 'Sign in to read client notes, reply, and send fix packets.'
      }
      footer={
        <p>
          New to Pinloom?{' '}
          <Link to="/signup" search={switchSearch} className="auth-link">
            Create an account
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
          mode="login"
          invite={inviteToken}
          plan={search.plan}
          interval={search.interval}
          disabled={submitting}
        />
        <AuthDivider label="or sign in with email" />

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
            data-autofocus
            required
          />
          {emailError ? (
            <p id={`${emailId}-error`} className="auth-error" role="alert">
              {emailError}
            </p>
          ) : null}
        </div>

        <div className={cx('auth-field', passwordError && 'has-error')}>
          <div className="auth-label-row">
            <label className="auth-label" htmlFor={passwordId}>
              Password
            </label>
            <a className="auth-label-link" href={`mailto:${site.email}?subject=Pinloom%20password%20help`}>
              Forgot password?
            </a>
          </div>
          <PasswordInput
            id={passwordId}
            value={password}
            onChange={(value) => {
              setPassword(value)
              if (passwordError) setPasswordError(null)
              if (formError) setFormError(null)
            }}
            placeholder="Your password"
            autoComplete="current-password"
            invalid={Boolean(passwordError)}
            describedBy={passwordError ? `${passwordId}-error` : undefined}
            disabled={submitting}
            inputRef={passwordRef}
          />
          {passwordError ? (
            <p id={`${passwordId}-error`} className="auth-error" role="alert">
              {passwordError}
            </p>
          ) : null}
        </div>

        <button type="submit" className="d-btn d-btn-primary auth-submit" disabled={submitting} aria-busy={submitting || undefined}>
          <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
          {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>
      </form>
    </AuthShell>
  )
}
