import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, CheckCircle2, Mail, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import {
  AuthDivider,
  AuthShell,
  GoogleAuthButton,
  OtpCodeInput,
  PasswordInput,
} from '../components/dashboard/AuthShell'
import { cx, validateEmail } from '../components/dashboard/format'
import {
  ApiError,
  errorMessage,
  getMe,
  login,
  normalizePlan,
  oauthErrorMessage,
  requestLoginOtp,
  resendOtp,
  verifyOtp,
} from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'

type AuthSearch = {
  invite?: string
  email?: string
  oauth_error?: string
  next?: string
  plan?: 'pro'
  interval?: 'lifetime' | 'monthly'
}

function safeNext(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined
  const value = raw.trim()
  if (!value || value.length > 2000) return undefined
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return undefined
  return value
}

function validateAuthSearch(search: Record<string, unknown>): AuthSearch {
  const next = safeNext(search.next)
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
  const plan = search.plan === 'pro' ? ('pro' as const) : undefined
  const interval =
    search.interval === 'lifetime' || search.interval === 'monthly' ? search.interval : undefined
  return { invite, email, oauth_error, next, plan, interval }
}

export const Route = createFileRoute('/login')({
  validateSearch: (search: Record<string, unknown>): AuthSearch => validateAuthSearch(search),
  head: () =>
    buildHead({
      title: 'Sign in | Pinloom',
      description:
        'Sign in to your Pinloom workspace with Google, password, or a one-time email code to review feedback and copy AI fix packets.',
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
  const codeId = useId()
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [mode, setMode] = useState<'password' | 'otp'>('password')
  const [email, setEmail] = useState(search.email ?? '')
  const [password, setPassword] = useState('')
  const [otpCode, setOtpCode] = useState('')
  const [otpStep, setOtpStep] = useState<null | 'signup_verify' | 'login_otp'>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(() => oauthErrorMessage(search.oauth_error))
  const [notice, setNotice] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let cancelled = false
    getMe()
      .then((me) => {
        if (cancelled || !me) return
        if (search.next) {
          window.location.assign(search.next)
          return
        }
        if (search.invite) {
          navigate({ to: '/invite/$token', params: { token: search.invite }, replace: true })
        } else {
          const plan = normalizePlan(me.workspace.plan)
          const active = me.isSelfHosted || plan === 'pro' || plan === 'enterprise'
          if (active) {
            navigate({ to: '/app', replace: true })
          } else {
            navigate({ to: '/onboarding', replace: true })
          }
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [navigate, search.invite, search.next])

  useEffect(() => {
    if (search.email) setEmail(search.email)
  }, [search.email])

  useEffect(() => {
    const next = oauthErrorMessage(search.oauth_error)
    if (next) setFormError(next)
  }, [search.oauth_error])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const inviteToken = search.invite

  function finishSignIn() {
    if (search.next) {
      window.location.assign(search.next)
      return
    }
    if (inviteToken) {
      navigate({ to: '/invite/$token', params: { token: inviteToken }, replace: true })
    } else {
      navigate({ to: '/app', replace: true })
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextEmailError = validateEmail(email)
    const nextPasswordError = password ? null : 'Enter your password.'
    setEmailError(nextEmailError)
    setPasswordError(nextPasswordError)
    setFormError(null)
    setNotice(null)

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
      finishSignIn()
    } catch (error) {
      if (error instanceof ApiError && error.code === 'email_unverified') {
        setOtpStep('signup_verify')
        setOtpCode('')
        setNotice(error.message)
        setCooldown(45)
        setFormError(null)
      } else if (error instanceof ApiError && error.status === 401 && error.code === 'google_only') {
        setFormError(error.message)
      } else if (error instanceof ApiError && error.status === 401) {
        setFormError("That email and password don't match. Check both and try again.")
      } else if (error instanceof ApiError && error.status === 429) {
        setFormError(error.message || 'Too many attempts. Wait a minute and try again.')
      } else {
        setFormError(errorMessage(error, 'We could not sign you in. Try again.'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleRequestOtp(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (submitting) return
    const nextEmailError = validateEmail(email)
    setEmailError(nextEmailError)
    setFormError(null)
    setNotice(null)
    if (nextEmailError) {
      emailRef.current?.focus()
      return
    }
    setSubmitting(true)
    try {
      const res = await requestLoginOtp(email.trim())
      setOtpStep('login_otp')
      setOtpCode('')
      setNotice(res.message || `We sent a 6-digit sign-in code to ${email.trim()}.`)
      setCooldown(45)
    } catch (error) {
      setFormError(errorMessage(error, 'We could not send a sign-in code. Try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleVerifyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting || !otpStep) return
    if (!/^\d{6}$/.test(otpCode)) {
      setFormError('Enter the 6-digit code from your email.')
      return
    }
    setFormError(null)
    setSubmitting(true)
    try {
      const result = await verifyOtp({
        email: email.trim(),
        code: otpCode,
        purpose: otpStep,
        ...(inviteToken ? { inviteToken } : {}),
      })
      if (search.next) {
        window.location.assign(search.next)
      } else if (inviteToken) {
        navigate({ to: '/invite/$token', params: { token: inviteToken }, replace: true })
      } else if (otpStep === 'signup_verify' && !result.isSelfHosted) {
        navigate({ to: '/onboarding', replace: true })
      } else {
        finishSignIn()
      }
    } catch (error) {
      setFormError(errorMessage(error, 'Invalid or expired code. Try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    if (cooldown > 0 || !otpStep) return
    setFormError(null)
    try {
      await resendOtp({ email: email.trim(), purpose: otpStep })
      setNotice(`Sent a fresh 6-digit code to ${email.trim()}.`)
      setCooldown(45)
    } catch (error) {
      setFormError(errorMessage(error, 'Please wait before requesting another code.'))
    }
  }

  const switchSearch = {
    ...(inviteToken ? { invite: inviteToken } : {}),
    ...(search.email ? { email: search.email } : {}),
    ...(search.next ? { next: search.next } : {}),
  }

  if (otpStep) {
    return (
      <AuthShell
        title={otpStep === 'signup_verify' ? 'Verify your email' : 'Check your inbox'}
        subtitle={`Enter the 6-digit code sent to ${email.trim()} to continue to Pinloom.`}
        footer={
          <p>
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => {
                setOtpStep(null)
                setOtpCode('')
                setFormError(null)
                setNotice(null)
              }}
            >
              Back to sign in options
            </button>
          </p>
        }
      >
        <form className="auth-form" onSubmit={handleVerifyCode} noValidate>
          {notice ? (
            <div className="auth-notice-ok" role="status">
              <CheckCircle2 size={16} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          ) : null}
          {formError ? (
            <div className="auth-alert" role="alert">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>{formError}</span>
            </div>
          ) : null}

          <div className="auth-field">
            <label className="auth-label" htmlFor={codeId}>
              6-digit verification code
            </label>
            <OtpCodeInput
              id={codeId}
              value={otpCode}
              onChange={(val) => {
                setOtpCode(val)
                if (formError) setFormError(null)
              }}
              disabled={submitting}
            />
          </div>

          <button type="submit" className="d-btn d-btn-primary auth-submit" disabled={submitting}>
            <span>{submitting ? 'Verifying...' : 'Verify & sign in'}</span>
            {!submitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>

          <div className="auth-otp-meta">
            <button type="button" className="auth-link-btn" onClick={() => void handleResend()} disabled={cooldown > 0}>
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
          </div>
        </form>
      </AuthShell>
    )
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
      <div className="auth-form">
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
          next={search.next}
          disabled={submitting}
        />
        <AuthDivider label="or sign in with email" />

        <div className="auth-mode-tabs" role="tablist" aria-label="Sign-in method">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'password'}
            className={cx('auth-mode-tab', mode === 'password' && 'is-active')}
            onClick={() => {
              setMode('password')
              setFormError(null)
            }}
          >
            Password
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'otp'}
            className={cx('auth-mode-tab', mode === 'otp' && 'is-active')}
            onClick={() => {
              setMode('otp')
              setFormError(null)
            }}
          >
            Email code (OTP)
          </button>
        </div>

        {mode === 'password' ? (
          <form className="auth-form" onSubmit={handlePasswordSubmit} noValidate>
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
                <Link to="/forgot-password" className="auth-label-link">
                  Forgot password?
                </Link>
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

            <button
              type="submit"
              className="d-btn d-btn-primary auth-submit"
              disabled={submitting}
              aria-busy={submitting || undefined}
            >
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
              {!submitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
            </button>
          </form>
        ) : (
          <form className="auth-form" onSubmit={handleRequestOtp} noValidate>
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
                required
              />
              {emailError ? (
                <p className="auth-error" role="alert">
                  {emailError}
                </p>
              ) : (
                <p className="auth-hint">We will send a single-use 6-digit code straight to your inbox.</p>
              )}
            </div>

            <button type="submit" className="d-btn d-btn-primary auth-submit" disabled={submitting}>
              <Mail size={16} aria-hidden="true" />
              <span>{submitting ? 'Sending code...' : 'Send sign-in code'}</span>
            </button>
          </form>
        )}
      </div>
    </AuthShell>
  )
}
