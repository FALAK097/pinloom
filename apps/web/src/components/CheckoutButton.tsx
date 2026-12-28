import { ArrowUpRight, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

import type { BillingInterval, PlanId } from '../lib/pricing'
import { site } from '../lib/site'

type CheckoutButtonProps = {
  plan: Exclude<PlanId, 'free'>
  interval: BillingInterval
  label: string
  featured?: boolean
}

type ModalState = {
  title: string
  message: string
  detail?: string
} | null

export function CheckoutButton({ plan, interval, label, featured = false }: CheckoutButtonProps) {
  const [loading, setLoading] = useState(false)
  const [modal, setModal] = useState<ModalState>(null)

  useEffect(() => {
    if (!modal) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setModal(null)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [modal])

  async function startCheckout() {
    setLoading(true)
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, interval }),
      })
      const payload = (await response.json().catch(() => null)) as
        | { checkoutUrl?: string; error?: string; message?: string }
        | null

      if (response.ok && payload?.checkoutUrl) {
        window.location.assign(payload.checkoutUrl)
        return
      }

      if (response.status === 503 || payload?.error === 'not_configured') {
        setModal({
          title: 'Founding studios are opening.',
          message:
            'Pinloom Cloud checkout is opening with our first cohort. Email us with the plan you want and we will set you up manually — or start on the free plan today.',
          detail: `Plan: ${plan === 'studio' ? 'Studio' : 'Agency'} · ${interval} · Dodo Payments`,
        })
        return
      }

      setModal({
        title: 'Checkout hit a snag.',
        message: payload?.message || 'We could not start a checkout session. Try again in a moment.',
      })
    } catch {
      setModal({
        title: 'Checkout hit a snag.',
        message: 'We could not reach the checkout service. Check your connection and try again.',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <button
        type="button"
        className={`btn price-cta ${featured ? 'btn-primary' : 'btn-secondary'}`}
        onClick={startCheckout}
        disabled={loading}
        aria-busy={loading}
      >
        {loading ? 'Opening checkout…' : label}
        {!loading ? <ArrowUpRight size={16} aria-hidden="true" /> : null}
      </button>

      {modal
        ? createPortal(
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setModal(null)
          }}
        >
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="checkout-modal-title">
            <button
              type="button"
              className="modal-close"
              onClick={() => setModal(null)}
              aria-label="Close dialog"
              autoFocus
            >
              <X size={16} aria-hidden="true" />
            </button>
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Pinloom Cloud
            </p>
            <h3 id="checkout-modal-title" className="mt-4">
              {modal.title}
            </h3>
            <p>{modal.message}</p>
            {modal.detail ? <div className="modal-code">{modal.detail}</div> : null}
            <div className="modal-actions">
              <a
                href={`mailto:${site.email}?subject=${encodeURIComponent(
                  `Pinloom ${plan === 'studio' ? 'Studio' : 'Agency'} (${interval})`,
                )}`}
                className="btn btn-primary btn-sm"
              >
                Email us to reserve a seat
              </a>
              <a href="#demo" className="btn btn-secondary btn-sm" onClick={() => setModal(null)}>
                Try the demo
              </a>
            </div>
          </div>
        </div>,
        document.body,
      )
        : null}
    </>
  )
}
