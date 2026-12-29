import { Link } from '@tanstack/react-router'
import { Check, Eye, EyeOff, Lock } from 'lucide-react'
import { useState, type ReactNode, type RefObject } from 'react'

import { Logo, LogoMark } from '../Brand'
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
      <section className="auth-left" aria-label="About Pinloom">
        <div className="auth-left-grain" aria-hidden="true" />

        <div className="auth-left-top">
          <Logo tone="paper" markClassName="h-9 w-9" wordClassName="text-[1.6rem]" />
          <span className="auth-left-badge">For web studios</span>
        </div>

        <div className="auth-left-copy">
          <h1>
            Client feedback that lands on the <span className="auth-mark">exact element</span>.
          </h1>
          <p>
            Stop translating screenshots and vague emails. Your client pins a note to the spot, and
            you get a fix-ready packet for your AI agent or your queue.
          </p>
          <ul className="auth-points">
            <li>
              <span className="auth-point-icon" aria-hidden="true">
                <Check size={13} strokeWidth={3} />
              </span>
              No client accounts. Just one review link.
            </li>
            <li>
              <span className="auth-point-icon" aria-hidden="true">
                <Check size={13} strokeWidth={3} />
              </span>
              New notes by email, Slack, or Google Chat.
            </li>
            <li>
              <span className="auth-point-icon" aria-hidden="true">
                <Check size={13} strokeWidth={3} />
              </span>
              Copy a fix packet for any AI agent.
            </li>
          </ul>
        </div>

        <div className="auth-stage" aria-hidden="true">
          <div className="auth-browser">
            <div className="auth-browser-bar">
              <span className="auth-dots">
                <i />
                <i />
                <i />
              </span>
              <span className="auth-browser-url">
                <Lock size={10} />
                acme-studio.com
              </span>
            </div>
            <div className="auth-site">
              <div className="auth-site-nav">
                <span className="auth-site-logo">ACME</span>
                <span className="auth-site-links">Work &nbsp; Studio &nbsp; Contact</span>
              </div>
              <p className="auth-site-kicker">Independent interiors studio</p>
              <p className="auth-site-title">Rooms that feel like home.</p>
              <div className="auth-site-row">
                <span className="auth-site-line" />
                <span className="auth-site-line auth-site-line-short" />
              </div>
              <div className="auth-site-art">
                <span className="auth-pin-outline" />
                <span className="auth-pin-badge">3</span>
              </div>
            </div>
          </div>

          <div className="auth-float auth-float-note">
            <div className="auth-float-top">
              <span className="auth-float-pin">#3</span>
              <span className="auth-float-type">Copy</span>
            </div>
            <p>Make this headline warmer and a little shorter.</p>
            <span className="auth-float-meta">Pinned to h1.site-title</span>
          </div>

          <div className="auth-float auth-float-done">
            <Check size={13} strokeWidth={3} />
            Fix packet copied
          </div>
        </div>

        <p className="auth-left-foot">
          Open source core <span aria-hidden="true">·</span> Unlimited client reviewers on every plan
        </p>
      </section>

      <section className="auth-right">
        <div className="auth-card">
          {notice}
          <p className="auth-kicker">Pinloom Studio</p>
          <h2 className="auth-title">{title}</h2>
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
