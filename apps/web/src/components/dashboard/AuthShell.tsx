import { Link } from '@tanstack/react-router'
import { Check, Eye, EyeOff } from 'lucide-react'
import { useState, type ReactNode, type RefObject } from 'react'

import { Logo, LogoMark } from '../Brand'
import { Container } from '../Container'
import { cx } from './format'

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
            <a href="/privacy">Privacy</a>
            <span aria-hidden="true">·</span>
            <a href="/terms">Terms</a>
          </div>
        </section>

        <aside className="auth-side" aria-hidden="true">
          <div className="auth-side-inner">
            <p className="eyebrow auth-side-eyebrow">
              <span className="eyebrow-dot" />
              For web studios
            </p>
            <h2>Client feedback that lands on the exact element.</h2>
            <p className="auth-side-lede">
              Stop translating screenshots and vague emails. Your client pins a note to the spot,
              and you get a fix-ready packet for your AI agent or your queue.
            </p>

            <ul className="auth-points">
              <li>
                <span className="auth-point-icon">
                  <Check size={13} strokeWidth={2.8} />
                </span>
                No client accounts. Just one review link.
              </li>
              <li>
                <span className="auth-point-icon">
                  <Check size={13} strokeWidth={2.8} />
                </span>
                New notes by email, Slack, or Google Chat.
              </li>
              <li>
                <span className="auth-point-icon">
                  <Check size={13} strokeWidth={2.8} />
                </span>
                Copy a fix packet for any AI agent.
              </li>
            </ul>

            <div className="auth-note">
              <div className="auth-note-top">
                <span className="auth-note-pin">#3 · h1.site-title</span>
                <span className="auth-note-type">Copy change</span>
              </div>
              <p>“Make this headline warmer and a little shorter.”</p>
              <div className="auth-note-meta">
                <span>Maya · client</span>
                <span>page /</span>
              </div>
            </div>

            <p className="auth-side-foot">
              Open source core <span aria-hidden="true">·</span> Unlimited client reviewers on every plan
            </p>
          </div>
        </aside>
      </Container>
    </div>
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
