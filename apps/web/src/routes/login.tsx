import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { AuthBoot, AuthShell, PasswordInput } from '../components/dashboard/AuthShell'
import { cx, validateEmail } from '../components/dashboard/format'
import { ApiError, errorMessage, getMe, login } from '../lib/dashboard-client'
import { site } from '../lib/site'

type AuthSearch = { plan?: 'studio' | 'agency'; interval?: 'monthly' | 'annual' }

function validateAuthSearch(search: Record<string, unknown>): AuthSearch {
  const plan = search.plan === 'studio' || search.plan === 'agency' ? search.plan : undefined
  const interval =
    search.interval === 'monthly' || search.interval === 'annual' ? search.interval : undefined
  return { plan, interval }
}

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): AuthSearch => validateAuthSearch(search),
  head: () => ({
    meta: [{ title: 'Sign in | Pinloom Studio' }],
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

  const [checking, setChecking] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
      navigate({ to: '/app', replace: true })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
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
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to read client notes, reply, and send fix packets."
      footer={
        <p>
          New to Pinloom?{' '}
          <Link to="/signup" search={switchSearch} className="auth-link">
            Create a studio account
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
