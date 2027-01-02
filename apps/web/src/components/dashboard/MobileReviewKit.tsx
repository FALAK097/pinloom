import { Monitor, Smartphone } from 'lucide-react'

import { CopyButton } from './ui'
import { QrCode } from './QrCode'

export function MobileReviewKit({
  projectName,
  reviewUrl,
  statusUrl,
}: {
  projectName: string
  reviewUrl: string
  statusUrl?: string | null
}) {
  if (!reviewUrl) return null
  const brief = `Mobile check for ${projectName}: open ${reviewUrl} on your phone and review at 390px width. Check tap targets, horizontal scroll, overlapping text, and screenshots. If a screenshot fails on mobile, the note is still saved. Status page: ${statusUrl || 'same review link'}`
  return (
    <section className="d-mobile-kit" aria-labelledby="mobile-kit-title">
      <div className="d-mobile-kit-qr">
        <QrCode value={reviewUrl} label={`QR code to open ${projectName} review on your phone`} size={132} />
      </div>
      <div className="d-mobile-kit-body">
        <div className="d-mobile-kit-head">
          <span className="d-mobile-kit-icon" aria-hidden="true">
            <Smartphone size={16} />
          </span>
          <div>
            <h2 id="mobile-kit-title">Mobile review kit</h2>
            <p>Scan the QR code on your phone, or use the viewport badges in every note.</p>
          </div>
        </div>
        <div className="d-mobile-kit-badges" aria-label="Review viewport widths">
          <span><Smartphone size={13} aria-hidden="true" /> 390 phone</span>
          <span><Monitor size={13} aria-hidden="true" /> 768 tablet</span>
          <span><Monitor size={13} aria-hidden="true" /> 1440 desktop</span>
        </div>
        <div className="d-mobile-kit-actions">
          <CopyButton
            value={brief}
            label="Copy mobile check"
            copiedLabel="Mobile check copied"
            variant="secondary"
            size="sm"
          />
          {statusUrl ? (
            <CopyButton
              value={statusUrl}
              label="Copy status link"
              copiedLabel="Status link copied"
              variant="ghost"
              size="sm"
            />
          ) : null}
        </div>
        <p className="d-hint">Screenshot fallback: if capture is unavailable on a phone, the note still saves without a screenshot.</p>
      </div>
    </section>
  )
}
