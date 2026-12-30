import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, CheckCircle2, Mail, TriangleAlert } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { AuthShell, OtpCodeInput, PasswordInput } from '../components/dashboard/AuthShell'
import { cx, validateEmail } from '../components/dashboard/format'
import { errorMessage, forgotPassword, resetPassword } from '../lib/dashboard-client'
import { buildHead } from '../lib/seo'

type ForgotSearch = {
  email?: string
  code?: string
}

export const Route = createFileRoute('/forgot-password')({
  validateSearch: (search: Record<string, unknown>): ForgotSearch => ({
    email: typeof search.email === 'string' && search.email.trim().length <= 254 ? search.email.trim() : undefined,
    code: typeof search.code === 'string' ? search.code.replace(/\D/g, '').slice(0, 6) : undefined,
  }),
  head: () =>
    buildHead({
      title: 'Reset password | Pinloom',
      description: 'Reset your Pinloom workspace password using a 6-digit verification code sent to your email.',
      path: '/forgot-password',
      robots: 'noindex, follow',
    }),
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  const navigate = useNavigate()
  const search = Route.useSearch()
  const emailId = useId()
  const codeId = useId()
  const passwordId = useId()
  const emailRef = useRef<HTMLInputElement>(null)

  const [step, setStep] = useState<'request' | 'reset'>(search.email && search.code ? 'reset' : 'request')
  const [email, setEmail] = useState(search.email ?? '')
  const [code, setCode] = useState(search.code ?? '')
  const [password, setPassword] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  async function handleRequest(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    if (submitting) return
    const nextEmailError = validateEmail(email)
    setEmailError(nextEmailError)
    setFormError(null)
    if (nextEmailError) {
      emailRef.current?.focus()
      return
    }
    setSubmitting(true)
    try {
      const res = await forgotPassword(email.trim())
      setNotice(res.message || 'If an account matches that email, we sent a 6-digit reset code.')
      setStep('reset')
      setCooldown(45)
    } catch (error) {
      setFormError(errorMessage(error, 'We could not send a reset code. Try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const nextEmailError = validateEmail(email)
    if (nextEmailError) {
      setEmailError(nextEmailError)
      return
    }
    if (!/^\d{6}$/.test(code)) {
      setFormError('Enter the 6-digit verification code from your email.')
      return
    }
    if (password.length < 8) {
      setFormError('Use at least 8 characters for your new password.')
      return
    }
    setFormError(null)
    setSubmitting(true)
    try {
      await resetPassword({ email: email.trim(), code, password })
      navigate({ to: '/app', replace: true })
    } catch (error) {
      setFormError(errorMessage(error, 'Could not reset your password. Check the code and try again.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title={step === 'request' ? 'Reset your password' : 'Enter your reset code'}
      subtitle={
        step === 'request'
          ? 'Enter your account email and we will send a 6-digit verification code.'
          : `We sent a 6-digit code to ${email}. Enter it below with your new password.`
      }
      footer={
        <p>
          Remembered your password?{' '}
          <Link to="/login" className="auth-link">
            Back to sign in
          </Link>
        </p>
      }
    >
      {step === 'request' ? (
        <form className="auth-form" onSubmit={handleRequest} noValidate>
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
              required
            />
            {emailError ? (
              <p className="auth-error" role="alert">
                {emailError}
              </p>
            ) : null}
          </div>

          <button type="submit" className="d-btn d-btn-primary auth-submit" disabled={submitting}>
            <Mail size={16} aria-hidden="true" />
            <span>{submitting ? 'Sending code...' : 'Send reset code'}</span>
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleReset} noValidate>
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
              6-digit reset code
            </label>
            <OtpCodeInput
              id={codeId}
              value={code}
              onChange={(val) => {
                setCode(val)
                if (formError) setFormError(null)
              }}
              disabled={submitting}
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor={passwordId}>
              New password
            </label>
            <PasswordInput
              id={passwordId}
              value={password}
              onChange={(val) => {
                setPassword(val)
                if (formError) setFormError(null)
              }}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              disabled={submitting}
            />
          </div>

          <button type="submit" className="d-btn d-btn-primary auth-submit" disabled={submitting}>
            <span>{submitting ? 'Updating password...' : 'Reset password & sign in'}</span>
            {!submitting ? <ArrowRight size={16} aria-hidden="true" /> : null}
          </button>

          <div className="auth-otp-meta">
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => void handleRequest()}
              disabled={cooldown > 0 || submitting}
            >
              {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
            </button>
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => {
                setStep('request')
                setFormError(null)
                setNotice(null)
              }}
            >
              Use a different email
            </button>
          </div>
        </form>
      )}
    </AuthShell>
  )
}
