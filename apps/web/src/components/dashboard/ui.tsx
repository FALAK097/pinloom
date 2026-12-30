import {
  Check,
  Copy,
  LoaderCircle,
  TriangleAlert,
  X,
  type LucideIcon,
} from 'lucide-react'
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'

import type { PlanId } from '../../lib/dashboard-client'
import { cx, initials } from './format'

// ---------------------------------------------------------------------------
// Spinner and small atoms
// ---------------------------------------------------------------------------

export function Spinner({ size = 16 }: { size?: number }) {
  return <LoaderCircle size={size} className="d-spin" aria-hidden="true" />
}

export function Avatar({ name, tone = 'butter' }: { name: string; tone?: 'butter' | 'coral' | 'mint' | 'sky' }) {
  return (
    <span className={cx('d-avatar', `d-avatar-${tone}`)} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    const mql = window.matchMedia(query)
    const update = () => setMatches(mql.matches)
    update()
    mql.addEventListener('change', update)
    return () => mql.removeEventListener('change', update)
  }, [query])
  return matches
}

export type PillTone = 'neutral' | 'open' | 'resolved' | 'coral' | 'iris' | 'butter' | 'mint' | 'lilac' | 'sky' | 'ink'

export function StatusPill({
  tone = 'neutral',
  children,
  dot = false,
  className,
}: {
  tone?: PillTone
  children: ReactNode
  dot?: boolean
  className?: string
}) {
  return (
    <span className={cx('d-pill', `d-pill-${tone}`, className)}>
      {dot ? <span className="d-pill-dot" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

const PLAN_LABEL: Record<PlanId, string> = { none: 'Inactive', pro: 'Pro', enterprise: 'Enterprise' }

export function PlanTag({
  plan,
  selfHosted = false,
  className,
}: {
  plan: PlanId
  selfHosted?: boolean
  className?: string
}) {
  const label = selfHosted ? 'Self-hosted' : PLAN_LABEL[plan]
  const toneClass = selfHosted ? 'd-plan-pro' : `d-plan-${plan}`
  return (
    <span className={cx('d-plan-tag', toneClass, className)}>
      <span className="d-plan-dot" aria-hidden="true" />
      {label}
    </span>
  )
}

// ---------------------------------------------------------------------------
// Page header
// ---------------------------------------------------------------------------

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: string
  description?: string
  actions?: ReactNode
  eyebrow?: string
}) {
  return (
    <header className="d-page-head">
      <div className="d-page-head-text">
        {eyebrow ? <p className="d-eyebrow">{eyebrow}</p> : null}
        <h1 className="d-page-title">{title}</h1>
        {description ? <p className="d-page-desc">{description}</p> : null}
      </div>
      {actions ? <div className="d-page-actions">{actions}</div> : null}
    </header>
  )
}

// ---------------------------------------------------------------------------
// Notices
// ---------------------------------------------------------------------------

type NoticeTone = 'info' | 'success' | 'warning' | 'error' | 'upgrade'

export function InlineNotice({
  tone = 'info',
  title,
  children,
  action,
  icon,
  onDismiss,
  className,
}: {
  tone?: NoticeTone
  title?: ReactNode
  children?: ReactNode
  action?: ReactNode
  icon?: LucideIcon
  onDismiss?: () => void
  className?: string
}) {
  const Icon = icon ?? (tone === 'error' || tone === 'warning' || tone === 'upgrade' ? TriangleAlert : null)
  return (
    <div
      className={cx('d-notice', `d-notice-${tone}`, className)}
      role={tone === 'error' ? 'alert' : 'status'}
    >
      {Icon ? (
        <span className="d-notice-icon" aria-hidden="true">
          <Icon size={17} />
        </span>
      ) : null}
      <div className="d-notice-body">
        {title ? <p className="d-notice-title">{title}</p> : null}
        {children ? <div className="d-notice-text">{children}</div> : null}
        {action ? <div className="d-notice-action">{action}</div> : null}
      </div>
      {onDismiss ? (
        <button type="button" className="d-icon-btn d-notice-close" onClick={onDismiss} aria-label="Dismiss">
          <X size={15} aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Form field wrapper
// ---------------------------------------------------------------------------

export function Field({
  label,
  htmlFor,
  hint,
  error,
  optional,
  children,
}: {
  label: string
  htmlFor: string
  hint?: ReactNode
  error?: string | null
  optional?: boolean
  children: ReactNode
}) {
  return (
    <div className={cx('d-field', error && 'has-error')}>
      <div className="d-field-labelrow">
        <label className="d-label" htmlFor={htmlFor}>
          {label}
        </label>
        {optional ? <span className="d-optional">Optional</span> : null}
      </div>
      {children}
      {error ? (
        <p className="d-field-error" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="d-field-hint">{hint}</p>
      ) : null}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Clipboard
// ---------------------------------------------------------------------------

export async function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // fall through to the legacy path
    }
  }
  if (typeof document === 'undefined') return false
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.top = '-1000px'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

type CopyButtonProps = {
  value: string | (() => string)
  label?: string
  copiedLabel?: string
  variant?: 'primary' | 'secondary' | 'dark' | 'ghost'
  size?: 'sm' | 'md'
  className?: string
  iconOnly?: boolean
  ariaLabel?: string
  disabled?: boolean
  onCopied?: () => void
  onFailed?: () => void
}

export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  variant = 'secondary',
  size = 'sm',
  className,
  iconOnly = false,
  ariaLabel,
  disabled,
  onCopied,
  onFailed,
}: CopyButtonProps) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) window.clearTimeout(timer.current)
    }
  }, [])

  async function handleCopy() {
    const text = typeof value === 'function' ? value() : value
    const ok = await copyText(text)
    setState(ok ? 'copied' : 'failed')
    if (ok) onCopied?.()
    else onFailed?.()
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setState('idle'), 2200)
  }

  return (
    <button
      type="button"
      className={cx(
        'd-btn',
        `d-btn-${variant}`,
        `d-btn-${size}`,
        iconOnly && 'd-btn-icon',
        state === 'copied' && 'is-copied',
        className,
      )}
      onClick={handleCopy}
      disabled={disabled}
      aria-label={iconOnly ? (ariaLabel ?? label) : undefined}
      title={iconOnly ? (ariaLabel ?? label) : undefined}
    >
      {state === 'copied' ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
      {iconOnly ? null : <span>{state === 'copied' ? copiedLabel : state === 'failed' ? 'Press Ctrl+C' : label}</span>}
    </button>
  )
}

// Generic button with loading state, used for async actions.
type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'dark' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
  loading?: boolean
  icon?: LucideIcon
  'data-autofocus'?: boolean
}

export function ActionButton({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  children,
  className,
  disabled,
  type = 'button',
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type={type}
      className={cx('d-btn', `d-btn-${variant}`, `d-btn-${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={15} /> : Icon ? <Icon size={15} aria-hidden="true" /> : null}
      {children}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Modal
// ---------------------------------------------------------------------------

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

type ModalProps = {
  open: boolean
  onClose: () => void
  title: ReactNode
  description?: ReactNode
  children?: ReactNode
  footer?: ReactNode
  width?: number
  labelledBy?: string
}

export function Modal({ open, onClose, title, description, children, footer, width = 520 }: ModalProps) {
  const titleId = useId()
  const descId = useId()
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const root = panelRef.current
      if (!root) return
      const nodes = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (node) => node.offsetParent !== null || node === document.activeElement,
      )
      if (nodes.length === 0) {
        event.preventDefault()
        root.focus()
        return
      }
      const first = nodes[0]!
      const last = nodes[nodes.length - 1]!
      if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    const focusTimer = window.setTimeout(() => {
      const root = panelRef.current
      if (!root) return
      const preferred =
        root.querySelector<HTMLElement>('[data-autofocus]') ??
        root.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, select') ??
        root.querySelector<HTMLElement>(FOCUSABLE) ??
        root
      preferred.focus()
    }, 40)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
      previousActive?.focus?.()
    }
  }, [open])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="d-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCloseRef.current()
      }}
    >
      <div
        ref={panelRef}
        className="d-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        style={{ maxWidth: width }}
      >
        <div className="d-modal-head">
          <div>
            <h2 id={titleId} className="d-modal-title">
              {title}
            </h2>
            {description ? (
              <p id={descId} className="d-modal-desc">
                {description}
              </p>
            ) : null}
          </div>
          <button type="button" className="d-icon-btn" onClick={() => onCloseRef.current()} aria-label="Close dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="d-modal-body">{children}</div>
        {footer ? <div className="d-modal-foot">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'danger',
  loading = false,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  tone?: 'danger' | 'primary'
  loading?: boolean
  error?: string | null
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={() => {
        if (!loading) onClose()
      }}
      title={title}
      width={460}
      footer={
        <>
          <ActionButton variant="secondary" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </ActionButton>
          <ActionButton
            variant={tone === 'danger' ? 'danger' : 'primary'}
            onClick={onConfirm}
            loading={loading}
            data-autofocus
          >
            {confirmLabel}
          </ActionButton>
        </>
      }
    >
      <div className="d-confirm-copy">{description}</div>
      {error ? (
        <InlineNotice tone="error" className="mt-4">
          {error}
        </InlineNotice>
      ) : null}
    </Modal>
  )
}
