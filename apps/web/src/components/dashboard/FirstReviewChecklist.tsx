import { CheckCircle2, Circle, RefreshCw, Send } from 'lucide-react'

export function FirstReviewChecklist({
  hasNotes,
  installVerified,
  checkBusy,
  onCheckInstall,
  onSend,
}: {
  hasNotes: boolean
  installVerified: boolean
  checkBusy: boolean
  onCheckInstall: () => void
  onSend: () => void
}) {
  if (hasNotes) return null

  return (
    <section className="d-checklist" aria-labelledby="first-review-checklist-title">
      <div className="d-checklist-head">
        <div>
          <h2 id="first-review-checklist-title">First review checklist</h2>
          <p>Three steps from project to first client note.</p>
        </div>
      </div>
      <ol className="d-checklist-steps">
        <li className="d-checklist-step is-done">
          <CheckCircle2 size={18} aria-hidden="true" />
          <div>
            <strong>Site added</strong>
            <span>The project and its first review link are ready.</span>
          </div>
        </li>
        <li className={installVerified ? 'd-checklist-step is-done' : 'd-checklist-step'}>
          {installVerified ? <CheckCircle2 size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
          <div className="d-checklist-step-body">
            <strong>Install verified</strong>
            <span>{installVerified ? 'Pinloom detected the widget on your site.' : 'Paste the script tag, then check that Pinloom sees it.'}</span>
            {!installVerified ? (
              <button
                type="button"
                className="d-btn d-btn-secondary d-btn-sm"
                onClick={onCheckInstall}
                disabled={checkBusy}
              >
                {checkBusy ? <RefreshCw size={14} aria-hidden="true" /> : <RefreshCw size={14} aria-hidden="true" />}
                {checkBusy ? 'Checking...' : 'Check installation'}
              </button>
            ) : null}
          </div>
        </li>
        <li className={hasNotes ? 'd-checklist-step is-done' : 'd-checklist-step'}>
          {hasNotes ? <CheckCircle2 size={18} aria-hidden="true" /> : <Circle size={18} aria-hidden="true" />}
          <div className="d-checklist-step-body">
            <strong>Send the review link</strong>
            <span>{hasNotes ? 'Your client sent feedback.' : 'Share the private link with your client. No account needed.'}</span>
            {!hasNotes ? (
              <button type="button" className="d-btn d-btn-primary d-btn-sm" onClick={onSend}>
                <Send size={14} aria-hidden="true" />
                Send to client
              </button>
            ) : null}
          </div>
        </li>
      </ol>
    </section>
  )
}
