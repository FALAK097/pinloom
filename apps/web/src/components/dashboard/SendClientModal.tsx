import { ArrowUpRight, Check, Link2, LockKeyhole, Mail, MessageCircle, Send } from 'lucide-react'
import { useEffect, useId, useState } from 'react'

import type { BillingInterval } from '../../lib/dashboard-client'
import { PRO_PRICE, formatPrice, readBillingInterval, writeBillingInterval } from '../../lib/pricing'
import { cx } from './format'
import { QrCode } from './QrCode'
import { ActionButton, CopyButton, InlineNotice, Modal, Spinner } from './ui'

type SendClientModalProps = {
  open: boolean
  onClose: () => void
  projectName: string
  reviewUrl: string
  initialClientName?: string | null
  isActive: boolean
  onCheckout: (interval: BillingInterval) => void
  checkoutBusy: boolean
  checkoutError: string | null
}

function cleanName(value: string): string {
  return value.trim()
}

const REVIEW_TEMPLATES = [
  {
    id: 'first',
    label: 'First review',
    build: (projectName: string) =>
      `Please review ${projectName} on desktop and mobile. Click anything that looks off and leave a note - no account or login needed.`,
  },
  {
    id: 'design',
    label: 'Design QA',
    build: (projectName: string) =>
      `Please check ${projectName} against the latest design. Flag spacing, typography, color, or layout issues on any page.`,
  },
  {
    id: 'copy',
    label: 'Copy proof',
    build: (projectName: string) =>
      `Please proof the copy on ${projectName}. Flag wording, typos, or anything that sounds off by clicking the text.`,
  },
  {
    id: 'launch',
    label: 'Pre-launch',
    build: (projectName: string) =>
      `Final check before launch on ${projectName}. Look for broken links, mobile issues, missing images, and anything that feels unfinished.`,
  },
] as const

export function SendClientModal({
  open,
  onClose,
  projectName,
  reviewUrl,
  initialClientName,
  isActive,
  onCheckout,
  checkoutBusy,
  checkoutError,
}: SendClientModalProps) {
  const nameId = useId()
  const emailId = useId()
  const messageId = useId()
  const [clientName, setClientName] = useState(initialClientName ?? '')
  const [clientEmail, setClientEmail] = useState('')
  const [brief, setBrief] = useState('')
  const [templateId, setTemplateId] = useState<string>('first')
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('lifetime')

  useEffect(() => {
    if (!open) return
    setClientName(initialClientName ?? '')
    setTemplateId('first')
    setBrief(
      `Please review ${projectName} on desktop and mobile. Click anything that looks off and leave a note - no account or login needed.`,
    )
    setBillingInterval(readBillingInterval())
  }, [open, initialClientName, projectName])

  function chooseBillingInterval(next: BillingInterval) {
    setBillingInterval(next)
    writeBillingInterval(next)
  }

  const greetingName = cleanName(clientName) || 'there'
  const subject = `Quick review of ${projectName}?`
  const body = `Hi ${greetingName},\n\n${brief.trim()}\n\n${reviewUrl}\n\nThanks!`
  const whatsappText = `${body}`
  const trimmedEmail = clientEmail.trim()
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)
  const emailInvalid = trimmedEmail.length > 0 && !emailValid
  const mailtoHref = `mailto:${emailValid ? trimmedEmail : ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(whatsappText)}`

  return (
    <Modal
      open={open}
      onClose={onClose}
      width={580}
      title={isActive ? 'Send to client' : 'Send your review link'}
      description={
        isActive
          ? 'One private link. Your client clicks an element and leaves a note - no account or extension.'
          : 'Your project and preview link are ready. Unlock Pinloom Pro to share it with your client.'
      }
      footer={
        isActive ? (
          <>
            <ActionButton variant="secondary" onClick={onClose}>
              Done
            </ActionButton>
            <a className="d-btn d-btn-primary" href={mailtoHref}>
              <Mail size={15} aria-hidden="true" />
              Open email draft
            </a>
          </>
        ) : (
          <>
            <ActionButton variant="secondary" onClick={onClose} disabled={checkoutBusy}>
              Keep exploring
            </ActionButton>
            <ActionButton
              variant="primary"
              loading={checkoutBusy}
              onClick={() => onCheckout(billingInterval)}
            >
              {checkoutBusy
                ? 'Opening checkout...'
                : billingInterval === 'monthly'
                  ? `Unlock & send - ${formatPrice(PRO_PRICE.monthly)}/mo`
                  : `Unlock & send - ${formatPrice(PRO_PRICE.oneTime)}`}
            </ActionButton>
          </>
        )
      }
    >
      {isActive ? (
        <div className="d-send-form">
          <div className="d-send-grid">
            <div className="d-field">
              <label className="d-label" htmlFor={nameId}>
                Client name <span className="d-optional">Optional</span>
              </label>
              <input
                id={nameId}
                className="d-input"
                type="text"
                value={clientName}
                onChange={(event) => setClientName(event.target.value)}
                placeholder="Maya"
                maxLength={80}
                autoComplete="off"
                data-autofocus
              />
            </div>
            <div className="d-field">
              <label className="d-label" htmlFor={emailId}>
                Client email <span className="d-optional">Optional</span>
              </label>
              <input
                id={emailId}
                className="d-input"
                type="email"
                value={clientEmail}
                onChange={(event) => setClientEmail(event.target.value)}
                placeholder="maya@acme.com"
                maxLength={254}
                autoComplete="email"
                aria-invalid={emailInvalid ? true : undefined}
              />
              {emailInvalid ? (
                <p className="d-field-error" role="alert">
                  Enter a valid email or leave this blank.
                </p>
              ) : null}
            </div>
          </div>

          <div className="d-field">
            <label className="d-label" htmlFor={messageId}>
              Review brief
            </label>
            <div className="d-send-templates" role="group" aria-label="Review brief templates">
              {REVIEW_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  className={cx('d-send-template', templateId === template.id && 'is-active')}
                  aria-pressed={templateId === template.id}
                  onClick={() => {
                    setTemplateId(template.id)
                    setBrief(template.build(projectName))
                  }}
                >
                  {template.label}
                </button>
              ))}
            </div>
            <textarea
              id={messageId}
              className="d-input d-textarea"
              rows={3}
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              maxLength={600}
            />
            <p className="d-field-hint">Included in the email, WhatsApp message and copy-to-clipboard text.</p>
          </div>

          <div className="d-send-link-preview">
            <span className="d-send-link-icon" aria-hidden="true">
              <Link2 size={15} />
            </span>
            <div className="d-send-link-text">
              <span>Private review link</span>
              <code>{reviewUrl}</code>
            </div>
            <a href={reviewUrl} target="_blank" rel="noreferrer" className="d-btn d-btn-ghost d-btn-sm">
              <ArrowUpRight size={14} aria-hidden="true" />
              Open as client
            </a>
          </div>

          <div className="d-send-qr">
            <QrCode value={reviewUrl} size={88} label="QR code to open the review link on your phone" />
            <div>
              <strong>Review on your phone</strong>
              <p>Scan this QR code to open the live review link on mobile.</p>
            </div>
          </div>

          <div className="d-send-actions">
            <a href={mailtoHref} className="d-send-action">
              <span className="d-send-action-icon d-send-action-icon-coral" aria-hidden="true">
                <Mail size={16} />
              </span>
              <span>
                <strong>Email</strong>
                <span>{clientEmail.trim() ? `Draft to ${clientEmail.trim()}` : 'Open a prefilled draft'}</span>
              </span>
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="d-send-action">
              <span className="d-send-action-icon d-send-action-icon-mint" aria-hidden="true">
                <MessageCircle size={16} />
              </span>
              <span>
                <strong>WhatsApp</strong>
                <span>Share with your client</span>
              </span>
            </a>
            <CopyButton
              value={`${subject}\n\n${body}`}
              label="Copy message"
              copiedLabel="Message copied"
              variant="secondary"
              size="md"
              className="d-send-copy-btn"
            />
            <CopyButton
              value={reviewUrl}
              label="Copy link"
              copiedLabel="Link copied"
              variant="secondary"
              size="md"
              className="d-send-copy-btn"
            />
          </div>
        </div>
      ) : (
        <div className="d-send-paywall">
          <div className="d-send-paywall-head">
            <span className="d-send-paywall-icon" aria-hidden="true">
              <LockKeyhole size={18} />
            </span>
            <div>
              <p className="d-send-paywall-price">
                <strong>{formatPrice(billingInterval === 'monthly' ? PRO_PRICE.monthly : PRO_PRICE.oneTime)}</strong>{' '}
                {billingInterval === 'monthly'
                  ? '/ month · full Cloud Pro features'
                  : 'one-time · lifetime Cloud Pro access'}
              </p>
              <p className="d-send-paywall-sub">One-time or monthly. Backed by a 7-day full refund policy.</p>
            </div>
          </div>

          <div className="d-send-plan-picker" role="group" aria-label="Pro billing interval">
            <button
              type="button"
              aria-pressed={billingInterval === 'lifetime'}
              className={cx('d-send-plan-option', billingInterval === 'lifetime' && 'is-active')}
              onClick={() => chooseBillingInterval('lifetime')}
            >
              <span>
                <strong>{formatPrice(PRO_PRICE.oneTime)}</strong>
              </span>
              <small>one-time · lifetime access</small>
            </button>
            <button
              type="button"
              aria-pressed={billingInterval === 'monthly'}
              className={cx('d-send-plan-option', billingInterval === 'monthly' && 'is-active')}
              onClick={() => chooseBillingInterval('monthly')}
            >
              <span>
                <strong>{formatPrice(PRO_PRICE.monthly)}</strong>
              </span>
              <small>/ month · cancel anytime</small>
            </button>
          </div>

          <ul className="d-send-perks">
            {[
              'Unlimited projects, notes and client reviewers',
              'Automatic screenshots, email, Slack and Google Chat delivery',
              'Team members, fix packets and MCP + REST access for agents',
            ].map((perk) => (
              <li key={perk}>
                <Check size={15} aria-hidden="true" />
                <span>{perk}</span>
              </li>
            ))}
          </ul>

          <div className="d-send-paywall-link">
            <Send size={14} aria-hidden="true" />
            <span>Your link is ready and waiting. Unlock to share it with your client.</span>
          </div>

          {checkoutError ? (
            <InlineNotice tone="error" title="Checkout did not start">
              {checkoutError}
            </InlineNotice>
          ) : checkoutBusy ? (
            <p className="d-send-paywall-loading" role="status">
              <Spinner size={15} />
              Opening secure checkout...
            </p>
          ) : null}
        </div>
      )}
    </Modal>
  )
}
