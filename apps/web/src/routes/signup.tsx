import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, CheckCircle2, TriangleAlert } from 'lucide-react'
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
  normalizePlan,
  oauthErrorMessage,
  resendOtp,
  signup,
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

export const Route = createFileRoute('/signup')({
  validateSearch: (search: Record<string, unknown>): AuthSearch => validateAuthSearch(search),
  head: () =>
    buildHead({
      title: 'Create an account | Pinloom',
      description: 'Create your Pinloom account and set up your workspace for visual client feedback.',
      path: '/signup',
      robots: 'noindex, follow',
    }),
  component: SignupPage,
})

function SignupPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  const nameId = useId()
  const emailId = useId()
  const passwordId = useId()
  const codeId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [name, setName] = useState('')
  const [email, setEmail] = useState(search.email ?? '')
  const [password, setPassword] = useState('')
  const [step, setStep] = useState<'form' | 'verify'>('form')
  const [otpCode, setOtpCode] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(() => oauthErrorMessage(search.oauth_error))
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
      setStep('verify')
      setNotice(`We sent a 6-digit verification code to ${email.trim()}.`)
      setCooldown(45)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFormError('That email already has a Pinloom account. Sign in instead, or use another email.')
      } else {
        setFormError(errorMessage(error, 'We could not create your account. Try again.'))
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    if (!/^\d{6}$/.test(otpCode)) {
      setFormError('Enter the 6-digit verification code from your email.')
      return
    }
    setFormError(null)
    setSubmitting(true)

    let verifiedResult: { inviteApplied?: boolean; isSelfHosted?: boolean }
    try {
      verifiedResult = await verifyOtp({
        email: email.trim(),
        code: otpCode,
        purpose: 'signup_verify',
        ...(inviteToken ? { inviteToken } : {}),
      })
    } catch (error) {
      setFormError(errorMessage(error, 'That verification code is incorrect or expired.'))
      return
    } finally {
      setSubmitting(false)
    }

    if (search.next) {
      window.location.assign(search.next)
      return
    }
    if (verifiedResult.inviteApplied || verifiedResult.isSelfHosted || inviteToken) {
      navigate({ to: '/app', replace: true })
      return
    }

    navigate({ to: '/onboarding', replace: true })
  }

  async function handleResend() {
    if (cooldown > 0) return
    setFormError(null)
    try {
      await resendOtp({ email: email.trim(), purpose: 'signup_verify' })
      setNotice(`We sent a new 6-digit verification code to ${email.trim()}.`)
      setCooldown(45)
    } catch (error) {
      setFormError(errorMessage(error, 'Please wait a moment before requesting a new code.'))
    }
  }

  const switchSearch = {
    ...(inviteToken ? { invite: inviteToken } : {}),
    ...(search.email ? { email: search.email } : {}),
    ...(search.next ? { next: search.next } : {}),
  }

  if (step === 'verify') {
    return (
      <AuthShell
        title="Verify your email"
        subtitle={`Enter the 6-digit code we emailed to ${email.trim()} to activate your account.`}
        footer={
          <p>
            Need to change your email?{' '}
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => {
                setStep('form')
                setOtpCode('')
                setFormError(null)
                setNotice(null)
              }}
            >
              Go back
            </button>
          </p>
        }
      >
        <form className="auth-form" onSubmit={handleVerify} noValidate>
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
            <p className="auth-hint">Code expires in 10 minutes. Check spam or promotions if you don’t see it.</p>
          </div>

          <button type="submit" className="d-btn d-btn-primary auth-submit" disabled={submitting}>
            <span>
              {submitting
                ? 'Verifying...'
                : inviteToken
                  ? 'Verify and join workspace'
                  : 'Verify email'}
            </span>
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
      title={inviteToken ? 'Join your team' : 'Create your Pinloom account'}
      subtitle={
        inviteToken
          ? 'Verify your invited email and you will land in your team workspace right after.'
          : 'Set up your workspace in a couple of minutes.'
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
          plan={search.plan}
          interval={search.interval}
          next={search.next}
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
              We’ll email a 6-digit code to verify your address.
            </p>
          )}
        </div>

        <button
          type="submit"
          className="d-btn d-btn-primary auth-submit"
          disabled={submitting}
          aria-busy={submitting || undefined}
        >
          <span>{submitting ? 'Sending verification code...' : 'Continue with email'}</span>
          {!submitting ? <ArrowRight size={17} aria-hidden="true" /> : null}
        </button>

        <p className="auth-terms">
          Want to self-host for free?{' '}
          <Link to="/self-host" className="auth-link">
            Read the MIT guide
          </Link>
          . By continuing you agree to the <Link to="/terms">terms</Link> and{' '}
          <Link to="/privacy">privacy policy</Link>.
        </p>
      </form>
    </AuthShell>
  )
}
