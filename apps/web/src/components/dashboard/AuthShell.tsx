import { Link } from '@tanstack/react-router'
import { Check, ClipboardCopy, Eye, EyeOff } from 'lucide-react'
import { useState, type ReactNode, type RefObject } from 'react'

import { Logo, LogoMark } from '../Brand'
import { Container } from '../Container'
import { MeshGradient } from '../gradients/mesh-gradient'
import { cx } from './format'

export function oauthErrorMessage(code?: string): string | null {
  switch (code) {
    case 'not_configured':
      return 'Google sign-in is not configured on this server yet. Use your email and password below.'
    case 'cancelled':
      return 'Google sign-in was cancelled or access was denied. Try again or continue with email.'
    case 'expired':
      return 'That Google sign-in attempt expired. Please try again.'
    case 'unverified_email':
      return 'Your Google account email must be verified before signing in.'
    case 'failed':
      return 'We could not complete Google sign-in. Please try again.'
    default:
      return null
  }
}

export function GoogleAuthButton({
  mode,
  invite,
  plan,
  interval,
  disabled = false,
}: {
  mode: 'login' | 'signup'
  invite?: string
  plan?: 'pro'
  interval?: 'monthly' | 'annual'
  disabled?: boolean
}) {
  const params = new URLSearchParams()
  params.set('mode', mode)
  if (invite) params.set('invite', invite)
  if (plan) params.set('plan', plan)
  if (interval) params.set('interval', interval)
  const href = `/api/auth/google?${params.toString()}`

  return (
    <a
      href={disabled ? undefined : href}
      className={cx('auth-oauth-btn', disabled && 'is-disabled')}
      aria-disabled={disabled || undefined}
      onClick={disabled ? (event) => event.preventDefault() : undefined}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          fill="#4285F4"
        />
        <path
          d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          fill="#34A853"
        />
        <path
          d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          fill="#FBBC05"
        />
        <path
          d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          fill="#EA4335"
        />
      </svg>
      <span>Continue with Google</span>
    </a>
  )
}

export function AuthDivider({ label = 'or continue with email' }: { label?: string }) {
  return (
    <div className="auth-divider" role="separator" aria-label={label}>
      <span>{label}</span>
    </div>
  )
}

export function AuthBoot({ label = 'Checking your session...' }: { label?: string }) {
  return (
    <div className="auth-boot" role="status" aria-live="polite">
      <div className="auth-boot-inner">
        <LogoMark className="auth-boot-mark" />
        <div className="auth-boot-bar" aria-hidden="true">
          <span />
        </div>
        <p>{label}</p>
      </div>
    </div>
  )
}

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  notice,
}: {
  title: string
  subtitle: ReactNode
  children: ReactNode
  footer: ReactNode
  notice?: ReactNode
}) {
  return (
    <div className="auth-page">
      <Container className="auth-layout">
        <section className="auth-panel" aria-label="Account">
          <div className="auth-top">
            <Logo markClassName="h-8 w-8" />
            <Link to="/" className="auth-top-link">
              Back to home
            </Link>
          </div>

          <div className="auth-card">
            {notice}
            <p className="auth-kicker">Pinloom</p>
            <h1 className="auth-title">{title}</h1>
            <p className="auth-sub">{subtitle}</p>
            {children}
            <div className="auth-switch">{footer}</div>
          </div>

          <div className="auth-legal">
            <Link to="/">Back to pinloom home</Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacy">Privacy</Link>
            <span aria-hidden="true">·</span>
            <Link to="/terms">Terms</Link>
          </div>
        </section>

        <aside className="auth-side" aria-hidden="true">
          <MeshGradient
            className="auth-side-bg"
            colors={['#FAF8F6', '#FDEBE4', '#F2ECE6', '#F6D4C7']}
            background="#F7F5F3"
            speed={0.2}
            grain={0.08}
            blur={0.78}
            maxDpr={1.25}
          />
          <div className="auth-side-scrim" />

          <div className="auth-side-inner">
            <p className="section-pill auth-side-eyebrow">For web studios</p>
            <h2>Client feedback that lands on the exact element.</h2>
            <p className="auth-side-lede">
              Stop translating cropped screenshots and email threads. Clients pin a note right on
              the live page, and your team gets a fix-ready packet.
            </p>

            <ul className="auth-points">
              <li>
                <span className="auth-point-icon">
                  <Check size={13} strokeWidth={2.8} />
                </span>
                No client accounts. Just one private link.
              </li>
              <li>
                <span className="auth-point-icon">
                  <Check size={13} strokeWidth={2.8} />
                </span>
                Email, Slack, and Google Chat alerts built in.
              </li>
              <li>
                <span className="auth-point-icon">
                  <Check size={13} strokeWidth={2.8} />
                </span>
                Copy a markdown fix packet or connect MCP.
              </li>
            </ul>

            <div className="auth-mockup-stack">
              <div className="auth-mockup-note">
                <div className="auth-mockup-note-top">
                  <span className="d-pin">#14</span>
                  <span className="auth-mockup-project">Kova Studio</span>
                  <span className="d-typechip d-typechip-sky">Change</span>
                  <span className="auth-mockup-open">
                    <i />
                    Open
                  </span>
                </div>
                <p className="auth-mockup-note-text">
                  Tighten the spacing above the hero headline on desktop.
                </p>
                <div className="auth-mockup-note-meta">
                  <code>h1.hero-title</code>
                  <span>1440×900</span>
                  <span>Maya · /</span>
                </div>
              </div>

              <div className="auth-mockup-packet">
                <div className="auth-mockup-packet-head">
                  <span className="auth-mockup-packet-title">Fix packet · 1 open note</span>
                  <span className="auth-mockup-copy">
                    <ClipboardCopy size={12} />
                    Copy fix packet
                  </span>
                </div>
                <code className="auth-mockup-packet-code">
                  ## Pin #14 · h1.hero-title (1440×900)
                </code>
              </div>
            </div>

            <p className="auth-side-foot">
              MIT open source <span aria-hidden="true">·</span> 7-day refund policy <span aria-hidden="true">·</span> Self-host free
            </p>
          </div>
        </aside>
      </Container>
    </div>
  )
}

export function OtpCodeInput({
  id,
  value,
  onChange,
  disabled = false,
  invalid = false,
  describedBy,
  autoFocus = true,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
  autoFocus?: boolean
}) {
  return (
    <input
      id={id}
      className={cx('auth-input auth-otp-input', invalid && 'has-error')}
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]*"
      maxLength={6}
      placeholder="000000"
      value={value}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, '').slice(0, 6)
        onChange(digits)
      }}
      onPaste={(event) => {
        const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
        if (pasted) {
          event.preventDefault()
          onChange(pasted)
        }
      }}
      disabled={disabled}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      autoFocus={autoFocus}
      required
    />
  )
}

export function PasswordInput({
  id,
  value,
  onChange,
  placeholder = 'At least 8 characters',
  autoComplete = 'current-password',
  invalid = false,
  describedBy,
  disabled = false,
  inputRef,
  dataAutofocus = false,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  invalid?: boolean
  describedBy?: string
  disabled?: boolean
  inputRef?: RefObject<HTMLInputElement | null>
  dataAutofocus?: boolean
}) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="auth-input-wrap">
      <input
        id={id}
        ref={inputRef}
        className={cx('auth-input auth-input-pw', invalid && 'has-error')}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        minLength={8}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        data-autofocus={dataAutofocus ? true : undefined}
      />
      <button
        type="button"
        className="auth-pw-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        aria-pressed={visible}
        disabled={disabled}
      >
        {visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
      </button>
    </div>
  )
}
