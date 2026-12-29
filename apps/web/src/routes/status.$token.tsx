import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useState, type ReactNode } from 'react'

import { Logo } from '../components/Brand'
import { Container } from '../components/Container'

export const Route = createFileRoute('/status/$token')({
  head: () => ({
    meta: [
      { title: 'Review status | Pinloom' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: ClientStatusPage,
})

type PublicMessage = {
  id: string
  authorKind: 'client' | 'studio' | 'system'
  authorName: string | null
  body: string
  createdAt: number
}

type PublicNote = {
  id: string
  ordinal: number
  type: string
  text: string
  status: 'OPEN' | 'RESOLVED'
  selector: string | null
  screenshotUrl: string | null
  createdAt: number
  messages: PublicMessage[]
}

type ReviewPayload = {
  review: {
    projectName: string
    clientName: string
    brandColor: string
    badgeVisible: boolean
  }
  notes: PublicNote[]
}

type LoadState = 'loading' | 'ready' | 'invalid' | 'error'

const TYPE_LABEL: Record<string, string> = {
  change: 'Change',
  copy: 'Copy',
  bug: 'Bug',
  question: 'Question',
}

const FALLBACK_ACCENT = '#E54D2E'

function safeAccent(value: string | undefined): string {
  return value && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value) ? value : FALLBACK_ACCENT
}

function formatWhen(timestamp: number): string {
  if (!Number.isFinite(timestamp)) return ''
  try {
    return new Date(timestamp).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  } catch {
    return ''
  }
}

function StatusTop() {
  return (
    <header className="status-top">
      <Container className="status-top-inner">
        <Logo />
        <span className="status-pill">Client status</span>
      </Container>
    </header>
  )
}

function StateCard({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return (
    <main className="status-page">
      <StatusTop />
      <Container size="narrow" className="status-wrap">
        <section className="status-state-card">
          <span className="status-state-eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <div className="status-state-body">{children}</div>
        </section>
      </Container>
    </main>
  )
}

function LoadingView() {
  return (
    <main className="status-page">
      <StatusTop />
      <Container size="narrow" className="status-wrap" aria-busy="true">
        <div className="status-skel status-skel-hero" />
        <div className="status-skel" />
        <div className="status-skel" />
        <p className="status-loading-text">Loading your review...</p>
      </Container>
    </main>
  )
}

function NoteCard({ note, accent }: { note: PublicNote; accent: string }) {
  const label = TYPE_LABEL[note.type] ?? note.type
  const isResolved = note.status === 'RESOLVED'

  return (
    <article className="status-note">
      <div className="status-note-top">
        <span className="status-pin" style={{ backgroundColor: accent }}>
          #{note.ordinal}
        </span>
        <span className={`status-type note-type-${note.type}`}>{label}</span>
        <span className={`status-chip ${isResolved ? 'is-resolved' : 'is-open'}`}>
          {isResolved ? 'Resolved' : 'Open'}
        </span>
      </div>

      <p className="status-note-text">{note.text}</p>

      {note.selector ? (
        <div className="status-selector">
          <code>{note.selector}</code>
        </div>
      ) : null}

      {note.screenshotUrl ? (
        <a
          className="status-shot"
          href={note.screenshotUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Open full page screenshot in a new tab"
        >
          <img src={note.screenshotUrl} alt={`Page screenshot for note ${note.ordinal}`} loading="lazy" />
          <span className="status-shot-cap">
            <span>Captured with this note</span>
            <span>Open full size</span>
          </span>
        </a>
      ) : null}

      {note.messages.length > 0 ? (
        <div className="status-thread">
          {note.messages.map((message) => {
            if (message.authorKind === 'system') {
              return (
                <p key={message.id} className="status-msg-system">
                  {message.body}
                  {message.createdAt ? ` · ${formatWhen(message.createdAt)}` : ''}
                </p>
              )
            }
            const isStudio = message.authorKind === 'studio'
            return (
              <div key={message.id} className={`status-msg ${isStudio ? 'is-studio' : 'is-client'}`}>
                <p className="status-msg-author">
                  {isStudio ? message.authorName || 'Studio' : message.authorName || 'You'}
                </p>
                <p className="status-msg-body">{message.body}</p>
                <p className="status-msg-time">{formatWhen(message.createdAt)}</p>
              </div>
            )
          })}
        </div>
      ) : null}
    </article>
  )
}

function SectionHeading({ label, count }: { label: string; count: number }) {
  return (
    <div className="status-section-head">
      <h2>{label}</h2>
      <span>{count}</span>
    </div>
  )
}

function ClientStatusPage() {
  const { token } = Route.useParams()
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<ReviewPayload | null>(null)

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setState('loading')
      try {
        const response = await fetch(`/api/v1/review?token=${encodeURIComponent(token)}`, {
          signal,
          headers: { Accept: 'application/json' },
        })
        if (response.status === 404) {
          setData(null)
          setState('invalid')
          return
        }
        if (!response.ok) {
          setState('error')
          return
        }
        const payload = (await response.json()) as ReviewPayload
        if (!payload || typeof payload !== 'object' || !payload.review || !Array.isArray(payload.notes)) {
          setState('error')
          return
        }
        setData(payload)
        setState('ready')
      } catch {
        if (signal?.aborted) return
        setState('error')
      }
    },
    [token],
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  if (state === 'loading') return <LoadingView />

  if (state === 'invalid') {
    return (
      <StateCard eyebrow="Link unavailable" title="This review link is not available.">
        <p>
          It may have expired, been turned off by the studio, or the address is incomplete. Ask the
          studio to send a fresh link and you can pick up right where you left off.
        </p>
      </StateCard>
    )
  }

  if (state === 'error' || !data) {
    return (
      <StateCard eyebrow="Connection issue" title="We could not load this review.">
        <p>Check your connection and try again. Your notes are safe with the studio.</p>
        <button type="button" onClick={() => void load()} className="btn btn-primary status-retry">
          Try again
        </button>
      </StateCard>
    )
  }

  const accent = safeAccent(data.review.brandColor)
  const openNotes = data.notes.filter((note) => note.status !== 'RESOLVED')
  const resolvedNotes = data.notes.filter((note) => note.status === 'RESOLVED')
  const total = data.notes.length

  return (
    <main className="status-page">
      <StatusTop />
      <Container className="status-wrap">
        <section className="status-hero">
          <p className="status-eyebrow">Review status</p>
          <h1>{data.review.projectName}</h1>
          <p className="status-greeting">
            Hi {data.review.clientName}. Here is everything you sent, and where each note stands
            right now.
          </p>

          <div className="status-stats">
            <span className="status-stat is-open">
              <b>{openNotes.length}</b> open
            </span>
            <span className="status-stat is-resolved">
              <b>{resolvedNotes.length}</b> resolved
            </span>
            <span className="status-stat">
              <b>{total}</b> total
            </span>
            <button type="button" onClick={() => void load()} className="btn btn-secondary btn-sm status-refresh">
              Refresh
            </button>
          </div>
        </section>

        {total === 0 ? (
          <section className="status-empty">
            <h2>No notes yet</h2>
            <p>When you send feedback from the review link, every note shows up here with its status.</p>
          </section>
        ) : null}

        {openNotes.length > 0 ? (
          <section className="status-section">
            <SectionHeading label="Open" count={openNotes.length} />
            <div className="status-list">
              {openNotes.map((note) => (
                <NoteCard key={note.id} note={note} accent={accent} />
              ))}
            </div>
          </section>
        ) : null}

        {resolvedNotes.length > 0 ? (
          <section className="status-section">
            <SectionHeading label="Resolved" count={resolvedNotes.length} />
            <div className="status-list">
              {resolvedNotes.map((note) => (
                <NoteCard key={note.id} note={note} accent={accent} />
              ))}
            </div>
          </section>
        ) : null}
      </Container>
    </main>
  )
}
