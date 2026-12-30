import { CheckCircle2, Send, TriangleAlert, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { errorMessage, submitEnterpriseContact } from '../lib/dashboard-client'
import { site } from '../lib/site'

export function EnterpriseContactModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const titleId = useId()
  const nameId = useId()
  const emailId = useId()
  const companyId = useId()
  const sizeId = useId()
  const messageId = useId()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [teamSize, setTeamSize] = useState<'1-5' | '6-20' | '21-50' | '50+'>('6-20')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    if (name.trim().length < 2) {
      setError('Enter your name.')
      return
    }
    if (!email.includes('@')) {
      setError('Enter a valid work email address.')
      return
    }
    if (!company.trim()) {
      setError('Enter your studio or company name.')
      return
    }
    if (message.trim().length < 10) {
      setError('Tell us a bit about your team or requirements (at least 10 characters).')
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      await submitEnterpriseContact({
        name: name.trim(),
        email: email.trim(),
        company: company.trim(),
        teamSize,
        message: message.trim(),
      })
      setSent(true)
    } catch (err) {
      setError(
        errorMessage(
          err,
          `We could not send your inquiry right now. Please email ${site.email} directly.`,
        ),
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleClose() {
    setSent(false)
    setError(null)
    onClose()
  }

  return (
    <div
      className="ent-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose()
      }}
    >
      <div className="ent-modal">
        <div className="ent-modal-head">
          <div>
            <span className="section-pill">Enterprise</span>
            <h2 id={titleId}>Talk to our team</h2>
            <p>Dedicated Cloudflare hosting, custom invoicing, SLAs, or security reviews.</p>
          </div>
          <button type="button" className="ent-close" onClick={handleClose} aria-label="Close modal">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {sent ? (
          <div className="ent-success">
            <CheckCircle2 size={32} aria-hidden="true" />
            <h3>Inquiry received</h3>
            <p>
              We sent a confirmation to <strong>{email}</strong> and will reply within one business
              day. In the meantime, you can also self-host Pinloom for free under the MIT License.
            </p>
            <button type="button" className="btn btn-primary" onClick={handleClose}>
              Done
            </button>
          </div>
        ) : (
          <form className="ent-form" onSubmit={handleSubmit} noValidate>
            {error ? (
              <div className="ent-error" role="alert">
                <TriangleAlert size={15} aria-hidden="true" />
                <span>{error}</span>
              </div>
            ) : null}

            <div className="ent-grid">
              <div className="ent-field">
                <label htmlFor={nameId}>Full name</label>
                <input
                  id={nameId}
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Maya Patel"
                  required
                  disabled={submitting}
                />
              </div>
              <div className="ent-field">
                <label htmlFor={emailId}>Work email</label>
                <input
                  id={emailId}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="maya@agency.com"
                  required
                  disabled={submitting}
                />
              </div>
            </div>

            <div className="ent-grid">
              <div className="ent-field">
                <label htmlFor={companyId}>Company or studio</label>
                <input
                  id={companyId}
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Kova Studio"
                  required
                  disabled={submitting}
                />
              </div>
              <div className="ent-field">
                <label htmlFor={sizeId}>Team size</label>
                <select
                  id={sizeId}
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value as '1-5' | '6-20' | '21-50' | '50+')}
                  disabled={submitting}
                >
                  <option value="1-5">1–5 people</option>
                  <option value="6-20">6–20 people</option>
                  <option value="21-50">21–50 people</option>
                  <option value="50+">50+ people</option>
                </select>
              </div>
            </div>

            <div className="ent-field">
              <label htmlFor={messageId}>What are you looking for?</label>
              <textarea
                id={messageId}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your sites, security/data residency needs, or billing timeline."
                required
                disabled={submitting}
              />
            </div>

            <div className="ent-actions">
              <a className="ent-mailto" href={`mailto:${site.email}?subject=Pinloom%20Enterprise`}>
                Or email {site.email}
              </a>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <Send size={15} aria-hidden="true" />
                {submitting ? 'Sending...' : 'Send inquiry'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
