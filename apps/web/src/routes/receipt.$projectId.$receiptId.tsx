import { Link, createFileRoute } from '@tanstack/react-router'
import { Printer } from 'lucide-react'
import { useEffect, useState } from 'react'

type ReceiptNote = {
  id: string
  ordinal: number
  type: string
  text: string
  status: 'OPEN' | 'RESOLVED'
  selector: string | null
  url: string | null
  clientVerification: 'fixed' | 'still_broken' | null
}

type ReceiptData = {
  receipt: {
    id: string
    decision: string
    reviewer_name: string | null
    reviewer_email: string | null
    comment: string | null
    created_at: number
    open_note_count: number
    total_note_count: number
    resolved_note_count: number
    verified_fixed_count: number
    device: string | null
    target_url: string | null
    round_version: number | null
  }
  project: { id: string; name: string; site_url: string }
  notes: ReceiptNote[]
  markdown: string
}

function formatDateTime(value: number): string {
  if (!Number.isFinite(value)) return ''
  try {
    return new Date(value).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

export const Route = createFileRoute('/receipt/$projectId/$receiptId')({
  head: () => ({
    meta: [
      { title: 'Client sign-off receipt | Pinloom' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: ReceiptPage,
})

function ReceiptPage() {
  const { projectId, receiptId } = Route.useParams()
  const [state, setState] = useState<'loading' | 'ready' | 'unauthorized' | 'error'>('loading')
  const [data, setData] = useState<ReceiptData | null>(null)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    fetch(`/api/app/projects/${encodeURIComponent(projectId)}/receipts/${encodeURIComponent(receiptId)}`, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    })
      .then(async (response) => {
        if (cancelled) return
        if (response.status === 401) {
          setState('unauthorized')
          return
        }
        if (!response.ok) {
          setState('error')
          return
        }
        const payload = (await response.json()) as ReceiptData
        if (cancelled) return
        setData(payload)
        setState('ready')
      })
      .catch(() => {
        if (!cancelled) setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [projectId, receiptId])

  if (state === 'loading') {
    return (
      <main className="d-receipt-page">
        <p>Loading receipt...</p>
      </main>
    )
  }
  if (state === 'unauthorized') {
    return (
      <main className="d-receipt-page">
        <div className="d-receipt-card">
          <h1>Sign in to view this receipt</h1>
          <p>Client sign-off receipts are private to the studio workspace.</p>
          <Link to="/login" className="d-btn d-btn-primary">
            Sign in
          </Link>
        </div>
      </main>
    )
  }
  if (state === 'error' || !data) {
    return (
      <main className="d-receipt-page">
        <div className="d-receipt-card">
          <h1>Receipt unavailable</h1>
          <p>This receipt could not be found or loaded.</p>
        </div>
      </main>
    )
  }

  const { receipt, project, notes } = data
  const approved = receipt.decision === 'approved'
  const exportHref = `/api/app/projects/${encodeURIComponent(projectId)}/receipts/${encodeURIComponent(receiptId)}?format=md`

  return (
    <main className="d-receipt-page">
      <div className="d-receipt-actions">
        <Link to="/app/projects/$projectId" params={{ projectId }} className="d-textlink">
          ← Back to project
        </Link>
        <div className="d-receipt-action-buttons">
          <a className="d-btn d-btn-secondary d-btn-sm" href={exportHref} download>
            Download Markdown
          </a>
          <button type="button" className="d-btn d-btn-primary d-btn-sm" onClick={() => window.print()}>
            <Printer size={14} aria-hidden="true" />
            Print / Save PDF
          </button>
        </div>
      </div>

      <article className="d-receipt-card">
        <header className="d-receipt-head">
          <span className="d-receipt-brand">pinloom.</span>
          <p className="d-receipt-eyebrow">Client sign-off receipt</p>
          <h1>{project.name}</h1>
          <p className="d-receipt-sub">
            {approved ? 'Approved' : 'Changes requested'} by {receipt.reviewer_name || 'Client'}
            {receipt.reviewer_email ? ` (${receipt.reviewer_email})` : ''}
            {' · '}
            {formatDateTime(receipt.created_at)}
            {receipt.round_version ? ` · Round v${receipt.round_version}` : ''}
          </p>
        </header>

        <dl className="d-receipt-facts">
          <div><dt>Decision</dt><dd>{approved ? 'Approved' : 'Changes requested'}</dd></div>
          <div><dt>Target page</dt><dd>{receipt.target_url || project.site_url}</dd></div>
          <div><dt>Notes at sign-off</dt><dd>{receipt.total_note_count} total · {receipt.resolved_note_count} resolved · {receipt.open_note_count} open</dd></div>
          <div><dt>Verified fixed</dt><dd>{receipt.verified_fixed_count}</dd></div>
          {receipt.device ? <div><dt>Device</dt><dd>{receipt.device}</dd></div> : null}
          <div><dt>Receipt ID</dt><dd><code>{receipt.id}</code></dd></div>
        </dl>

        {receipt.comment ? (
          <section className="d-receipt-section">
            <h2>Client comment</h2>
            <blockquote className="d-receipt-quote">{receipt.comment}</blockquote>
          </section>
        ) : null}

        <section className="d-receipt-section">
          <h2>Notes snapshot ({notes.length})</h2>
          {notes.length === 0 ? (
            <p>No notes were captured in this snapshot.</p>
          ) : (
            <table className="d-receipt-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Note</th>
                  <th>Page</th>
                </tr>
              </thead>
              <tbody>
                {notes.map((note) => (
                  <tr key={note.id}>
                    <td>{note.ordinal}</td>
                    <td>{note.type}</td>
                    <td>
                      {note.status === 'RESOLVED' ? 'Resolved' : 'Open'}
                      {note.clientVerification === 'fixed'
                        ? ' · Verified'
                        : note.clientVerification === 'still_broken'
                          ? ' · Still broken'
                          : ''}
                    </td>
                    <td>
                      {note.text}
                      {note.selector ? <code className="d-receipt-selector">{note.selector}</code> : null}
                    </td>
                    <td>{note.url || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <footer className="d-receipt-foot">
          Generated by Pinloom · {formatDateTime(receipt.created_at)}
        </footer>
      </article>
    </main>
  )
}
