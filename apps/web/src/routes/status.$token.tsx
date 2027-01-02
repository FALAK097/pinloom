import { createFileRoute } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'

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
  url?: string | null
  viewport?: { width?: number; height?: number } | null
  createdAt: number
  verification: { state: 'fixed' | 'still_broken' | null; verifiedAt: number | null }
  messages: PublicMessage[]
}

type Signoff = {
  id: string
  decision: 'approved' | 'changes_requested'
  reviewerName: string | null
  comment: string | null
  targetUrl: string | null
  openNoteCount: number
  totalNoteCount: number
  resolvedNoteCount: number
  verifiedFixedCount: number
  device: string | null
  createdAt: number
}

type ReviewPayload = {
  review: {
    projectName: string
    clientName: string
    brandColor: string
    badgeVisible: boolean
    signoff?: Signoff | null
  }
  notes: PublicNote[]
}

const REVIEW_PASSWORD_KEY = 'pinloom_review_password'
const REVIEW_PASSWORD_HEADER = 'X-Pinloom-Review-Password'

function reviewHeaders(password?: string, extra?: Record<string, string>): Record<string, string> {
  return {
    ...extra,
    ...(password ? { [REVIEW_PASSWORD_HEADER]: password } : {}),
  }
}

function readStoredReviewPassword(): string {
  try {
    if (typeof window === 'undefined') return ''
    return window.sessionStorage.getItem(REVIEW_PASSWORD_KEY) ?? ''
  } catch {
    return ''
  }
}

async function postReviewAction(
  url: string,
  body: Record<string, unknown>,
  password: string,
): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: reviewHeaders(password, {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }),
    body: JSON.stringify(body),
  })
}

async function readErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const payload = (await response.json()) as { message?: unknown }
    if (typeof payload?.message === 'string' && payload.message.trim()) return payload.message.trim()
  } catch {
    // use fallback
  }
  return fallback
}

async function responseHasPasswordRequired(response: Response): Promise<boolean> {
  try {
    const payload = (await response.clone().json()) as { error?: unknown }
    return payload?.error === 'password_required'
  } catch {
    return false
  }
}

type LoadState = 'loading' | 'ready' | 'password' | 'invalid' | 'error'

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

function pageGroupForNote(note: PublicNote): { key: string; label: string } {
  const raw = (note.url ?? '').trim()
  if (!raw) return { key: '__general__', label: 'General / all pages' }
  try {
    const parsed = new URL(raw, 'http://pinloom.local')
    const pathname = parsed.pathname || '/'
    const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/'
    const label = `${normalizedPath}${parsed.search}`
    return { key: label, label }
  } catch {
    return { key: raw, label: raw }
  }
}

type PageGroup = { key: string; label: string; notes: PublicNote[] }

function groupNotesByPage(notes: PublicNote[]): PageGroup[] {
  const groups = new Map<string, PageGroup>()
  for (const note of notes) {
    const { key, label } = pageGroupForNote(note)
    let group = groups.get(key)
    if (!group) {
      group = { key, label, notes: [] }
      groups.set(key, group)
    }
    group.notes.push(note)
  }
  return Array.from(groups.values()).sort((a, b) => {
    if (a.key === '__general__' && b.key !== '__general__') return 1
    if (b.key === '__general__' && a.key !== '__general__') return -1
    return a.label.localeCompare(b.label)
  })
}

function formatViewport(viewport: PublicNote['viewport']): string | null {
  if (!viewport) return null
  const width =
    typeof viewport.width === 'number' && Number.isFinite(viewport.width) && viewport.width > 0
      ? Math.round(viewport.width)
      : null
  const height =
    typeof viewport.height === 'number' && Number.isFinite(viewport.height) && viewport.height > 0
      ? Math.round(viewport.height)
      : null
  if (width !== null && height !== null) return `${width} × ${height}`
  if (width !== null) return `${width} px`
  if (height !== null) return `${height} px`
  return null
}

function StatusScreenshot({ url, password, alt }: { url: string; password: string; alt: string }) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let cancelled = false
    let blobUrl: string | null = null
    const controller = new AbortController()
    setObjectUrl(null)
    setFailed(false)

    void (async () => {
      try {
        const response = await fetch(url, {
          signal: controller.signal,
          headers: password ? { [REVIEW_PASSWORD_HEADER]: password } : {},
        })
        if (!response.ok) throw new Error(`Screenshot request failed with ${response.status}`)
        const blob = await response.blob()
        if (cancelled) return
        blobUrl = URL.createObjectURL(blob)
        setObjectUrl(blobUrl)
      } catch {
        if (cancelled || controller.signal.aborted) return
        setFailed(true)
      }
    })()

    return () => {
      cancelled = true
      controller.abort()
      if (blobUrl) URL.revokeObjectURL(blobUrl)
    }
  }, [url, password])

  if (failed) {
    return (
      <div className="status-shot status-shot-fallback" role="status">
        <span>Screenshot unavailable right now.</span>
      </div>
    )
  }

  if (!objectUrl) {
    return (
      <div className="status-shot status-shot-loading" aria-busy="true">
        <span>Loading screenshot...</span>
      </div>
    )
  }

  return (
    <a
      className="status-shot"
      href={objectUrl}
      target="_blank"
      rel="noreferrer"
      aria-label="Open full page screenshot in a new tab"
    >
      <img src={objectUrl} alt={alt} loading="lazy" />
      <span className="status-shot-cap">
        <span>Captured with this note</span>
        <span>Open full size</span>
      </span>
    </a>
  )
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

function NoteCard({
  note,
  accent,
  password,
  onVerify,
  verifying,
  verifyError,
}: {
  note: PublicNote
  accent: string
  password: string
  onVerify: (note: PublicNote, state: 'fixed' | 'still_broken') => void
  verifying: boolean
  verifyError: string | null
}) {
  const label = TYPE_LABEL[note.type] ?? note.type
  const isResolved = note.status === 'RESOLVED'
  const verification = note.verification ?? { state: null, verifiedAt: null }
  const pageGroup = pageGroupForNote(note)
  const pageUrl = (note.url ?? '').trim()
  const viewportLabel = formatViewport(note.viewport)

  return (
    <article className="status-note">
      <div className="status-note-top">
        <span className="status-pin" style={{ backgroundColor: accent }}>
          #{note.ordinal}
        </span>
        <span className={`status-type note-type-${note.type}`}>{label}</span>
        {pageUrl ? (
          <span className="status-meta-badge status-page-badge" title={pageUrl}>
            {pageGroup.label}
          </span>
        ) : null}
        {viewportLabel ? (
          <span className="status-meta-badge status-viewport-badge" aria-label={`Captured at ${viewportLabel}`}>
            {viewportLabel}
          </span>
        ) : null}
        <span className={`status-chip ${isResolved ? 'is-resolved' : 'is-open'}`}>
          {isResolved ? 'Resolved' : 'Open'}
        </span>
      </div>

      <p className="status-note-text">{note.text}</p>

      {isResolved ? (
        <div className="status-verify">
          {verification.state === 'fixed' ? (
            <p className="status-verify-result is-fixed">
              You confirmed this looks fixed
              {verification.verifiedAt ? ` · ${formatWhen(verification.verifiedAt)}` : ''}
            </p>
          ) : verification.state === 'still_broken' ? (
            <p className="status-verify-result is-broken">
              You reported this is still broken
              {verification.verifiedAt ? ` · ${formatWhen(verification.verifiedAt)}` : ''}
            </p>
          ) : (
            <>
              <p className="status-verify-prompt">Did the studio fix this?</p>
              <div className="status-verify-actions">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => onVerify(note, 'fixed')}
                  disabled={verifying}
                >
                  {verifying ? 'Saving...' : 'Looks fixed'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onVerify(note, 'still_broken')}
                  disabled={verifying}
                >
                  {verifying ? 'Saving...' : 'Still broken'}
                </button>
              </div>
            </>
          )}
          {verifyError ? (
            <p className="status-verify-error" role="alert">
              {verifyError}
            </p>
          ) : null}
        </div>
      ) : null}

      {note.selector ? (
        <div className="status-selector">
          <code>{note.selector}</code>
        </div>
      ) : null}

      {note.screenshotUrl ? (
        <StatusScreenshot
          url={note.screenshotUrl}
          password={password}
          alt={`Page screenshot for note ${note.ordinal}`}
        />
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

function NoteGroupList({
  notes,
  accent,
  password,
  onVerify,
  verifyBusyKey,
  verifyErrorNoteId,
  verifyError,
}: {
  notes: PublicNote[]
  accent: string
  password: string
  onVerify: (note: PublicNote, state: 'fixed' | 'still_broken') => void
  verifyBusyKey: string | null
  verifyErrorNoteId: string | null
  verifyError: string | null
}) {
  const groups = groupNotesByPage(notes)
  return (
    <div className="status-groups">
      {groups.map((group) => (
        <div key={group.key} className="status-group">
          <div className="status-group-head">
            <h3 className="status-group-path">{group.label}</h3>
            <span className="status-group-count">{group.notes.length}</span>
          </div>
          <div className="status-list">
            {group.notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                accent={accent}
                password={password}
                onVerify={onVerify}
                verifying={
                  verifyBusyKey === `${note.id}:fixed` || verifyBusyKey === `${note.id}:still_broken`
                }
                verifyError={verifyErrorNoteId === note.id ? verifyError : null}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function ClientStatusPage() {
  const { token } = Route.useParams()
  const [state, setState] = useState<LoadState>('loading')
  const [data, setData] = useState<ReviewPayload | null>(null)
  const [password, setPassword] = useState(readStoredReviewPassword)
  const [passwordInput, setPasswordInput] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSubmitting, setPasswordSubmitting] = useState(false)
  const [passwordRequired, setPasswordRequired] = useState(false)
  const [wrongPassword, setWrongPassword] = useState(false)
  const passwordRef = useRef(password)
  const [reviewerName, setReviewerName] = useState('')
  const [comment, setComment] = useState('')
  const [decisionBusy, setDecisionBusy] = useState<'approved' | 'changes_requested' | null>(null)
  const [decisionError, setDecisionError] = useState<string | null>(null)
  const [verifyBusyKey, setVerifyBusyKey] = useState<string | null>(null)
  const [verifyErrorNoteId, setVerifyErrorNoteId] = useState<string | null>(null)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  useEffect(() => {
    passwordRef.current = password
  }, [password])

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('pinloom_reviewer_name')
      if (saved) setReviewerName(saved)
    } catch {
      // localStorage may be unavailable
    }
  }, [])

  const rememberReviewerName = useCallback((name: string) => {
    try {
      if (name.trim()) window.localStorage.setItem('pinloom_reviewer_name', name.trim())
    } catch {
      // localStorage may be unavailable
    }
  }, [])

  const showPasswordGate = useCallback((rejected: boolean, message?: string) => {
    setData(null)
    setPasswordRequired(true)
    setWrongPassword(rejected)
    setPasswordError(message ?? (rejected ? 'That password is not correct. Try again.' : null))
    setState('password')
    if (rejected) {
      setPassword('')
      passwordRef.current = ''
      try {
        window.sessionStorage.removeItem(REVIEW_PASSWORD_KEY)
      } catch {
        // sessionStorage may be unavailable
      }
    }
  }, [])

  const load = useCallback(
    async (signal?: AbortSignal) => {
      setState('loading')
      const activePassword = passwordRef.current
      try {
        const response = await fetch(`/api/v1/review?token=${encodeURIComponent(token)}`, {
          signal,
          headers: reviewHeaders(activePassword, { Accept: 'application/json' }),
        })
        if (response.status === 404) {
          setData(null)
          setPasswordRequired(false)
          setState('invalid')
          return
        }
        if (response.status === 401) {
          showPasswordGate(activePassword.length > 0)
          return
        }
        if (!response.ok) {
          if (await responseHasPasswordRequired(response)) {
            showPasswordGate(activePassword.length > 0)
            return
          }
          setState('error')
          return
        }
        const payload = (await response.json()) as ReviewPayload
        if (!payload || typeof payload !== 'object' || !payload.review || !Array.isArray(payload.notes)) {
          setState('error')
          return
        }
        setPasswordRequired(false)
        setWrongPassword(false)
        setPasswordError(null)
        setData(payload)
        setState('ready')
      } catch {
        if (signal?.aborted) return
        setState('error')
      }
    },
    [token, showPasswordGate],
  )

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal)
    return () => controller.abort()
  }, [load])

  async function submitPassword() {
    if (passwordSubmitting) return
    const candidate = passwordInput
    if (!candidate) {
      setWrongPassword(false)
      setPasswordError('Enter the review password to continue.')
      return
    }
    setPasswordSubmitting(true)
    setPasswordError(null)
    setWrongPassword(false)
    try {
      const response = await fetch(`/api/v1/review?token=${encodeURIComponent(token)}`, {
        headers: reviewHeaders(candidate, { Accept: 'application/json' }),
      })
      if (response.status === 404) {
        setPasswordRequired(false)
        setState('invalid')
        return
      }
      if (response.status === 401) {
        setWrongPassword(true)
        setPasswordError('That password is not correct. Try again.')
        return
      }
      if (!response.ok) {
        setPasswordError(await readErrorMessage(response, 'Could not unlock this review. Try again.'))
        return
      }
      const payload = (await response.json()) as ReviewPayload
      if (!payload || typeof payload !== 'object' || !payload.review || !Array.isArray(payload.notes)) {
        setPasswordError('Could not load this review. Try again.')
        return
      }
      try {
        window.sessionStorage.setItem(REVIEW_PASSWORD_KEY, candidate)
      } catch {
        // sessionStorage may be unavailable
      }
      passwordRef.current = candidate
      setPassword(candidate)
      setPasswordInput('')
      setPasswordRequired(false)
      setWrongPassword(false)
      setPasswordError(null)
      setData(payload)
      setState('ready')
    } catch {
      setPasswordError('Could not reach Pinloom. Check your connection and try again.')
    } finally {
      setPasswordSubmitting(false)
    }
  }

  async function submitDecision(decision: 'approved' | 'changes_requested') {
    if (decisionBusy) return
    const name = reviewerName.trim()
    if (!name) {
      setDecisionError('Add your name so the studio knows who signed off.')
      return
    }
    const note = comment.trim()
    if (decision === 'changes_requested' && !note) {
      setDecisionError('Describe what still needs to change.')
      return
    }
    setDecisionBusy(decision)
    setDecisionError(null)
    try {
      const response = await postReviewAction(
        '/api/v1/review/decision',
        {
          token,
          decision,
          reviewerName: name,
          comment: note || null,
        },
        passwordRef.current,
      )
      if (response.status === 401) {
        showPasswordGate(true, 'Your review password is no longer valid. Enter it again.')
        return
      }
      if (!response.ok) {
        setDecisionError(await readErrorMessage(response, 'Could not save your sign-off. Try again.'))
        return
      }
      const payload = (await response.json()) as { signoff?: Signoff }
      if (payload?.signoff) {
        setData((current) =>
          current ? { ...current, review: { ...current.review, signoff: payload.signoff ?? null } } : current,
        )
      }
      rememberReviewerName(name)
      setComment('')
    } catch {
      setDecisionError('Could not reach Pinloom. Check your connection and try again.')
    } finally {
      setDecisionBusy(null)
    }
  }

  async function submitVerification(note: PublicNote, nextState: 'fixed' | 'still_broken') {
    if (verifyBusyKey) return
    const key = `${note.id}:${nextState}`
    setVerifyBusyKey(key)
    setVerifyErrorNoteId(null)
    setVerifyError(null)
    try {
      const response = await postReviewAction(
        '/api/v1/review/verify',
        {
          token,
          noteId: note.id,
          state: nextState,
          reviewerName: reviewerName.trim() || null,
        },
        passwordRef.current,
      )
      if (response.status === 401) {
        showPasswordGate(true, 'Your review password is no longer valid. Enter it again.')
        return
      }
      if (!response.ok) {
        setVerifyErrorNoteId(note.id)
        setVerifyError(await readErrorMessage(response, 'Could not save your check. Try again.'))
        return
      }
      const payload = (await response.json()) as {
        state?: 'fixed' | 'still_broken'
        verifiedAt?: number
        status?: 'OPEN' | 'RESOLVED'
      }
      const nextStatus = payload.status === 'OPEN' ? 'OPEN' : 'RESOLVED'
      setData((current) =>
        current
          ? {
              ...current,
              notes: current.notes.map((item) =>
                item.id === note.id
                  ? {
                      ...item,
                      status: nextStatus,
                      verification: {
                        state: payload.state === 'still_broken' ? 'still_broken' : 'fixed',
                        verifiedAt: payload.verifiedAt ?? Date.now(),
                      },
                    }
                  : item,
              ),
            }
          : current,
      )
      rememberReviewerName(reviewerName)
    } catch {
      setVerifyErrorNoteId(note.id)
      setVerifyError('Could not reach Pinloom. Check your connection and try again.')
    } finally {
      setVerifyBusyKey(null)
    }
  }

  if (state === 'loading') return <LoadingView />

  if (state === 'password' || passwordRequired) {
    return (
      <StateCard eyebrow="Password required" title="This review is password protected">
        <p>Enter the password shared with you by the studio to see this review and its notes.</p>
        <form
          className="status-password-form"
          onSubmit={(event) => {
            event.preventDefault()
            void submitPassword()
          }}
        >
          <div className="status-field">
            <label htmlFor="status-review-password">Review password</label>
            <input
              id="status-review-password"
              type="password"
              value={passwordInput}
              onChange={(event) => setPasswordInput(event.target.value)}
              autoComplete="current-password"
              disabled={passwordSubmitting}
              aria-invalid={wrongPassword ? true : undefined}
              aria-describedby={passwordError ? 'status-password-error' : undefined}
              autoFocus
            />
          </div>
          {passwordError ? (
            <p id="status-password-error" className="status-verify-error" role="alert">
              {passwordError}
            </p>
          ) : null}
          <button
            type="submit"
            className="btn btn-primary status-password-submit"
            disabled={passwordSubmitting}
          >
            {passwordSubmitting ? 'Unlocking...' : 'Unlock review'}
          </button>
        </form>
      </StateCard>
    )
  }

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
  const signoff = data.review.signoff ?? null
  const verifiedFixed = data.notes.filter((note) => note.verification?.state === 'fixed').length
  const stillBroken = data.notes.filter((note) => note.verification?.state === 'still_broken').length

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

        {total > 0 ? (
          <section className="status-signoff" aria-labelledby="signoff-title">
            <div className="status-signoff-head">
              <div>
                <p className="status-eyebrow">Sign-off</p>
                <h2 id="signoff-title">
                  {signoff
                    ? signoff.decision === 'approved'
                      ? 'You approved this round'
                      : 'You requested changes'
                    : 'Ready for your sign-off'}
                </h2>
                <p className="status-signoff-sub">
                  {signoff
                    ? `${signoff.reviewerName || 'You'} · ${formatWhen(signoff.createdAt)} · ${signoff.resolvedNoteCount} of ${signoff.totalNoteCount} notes resolved when signed${signoff.device ? ` · ${signoff.device}` : ''}`
                    : 'Approve the round when the work looks right, or request changes and the studio will see exactly what is still open.'}
                </p>
                {signoff?.comment ? <p className="status-signoff-comment">“{signoff.comment}”</p> : null}
                {signoff?.decision === 'approved' && verifiedFixed > 0 ? (
                  <p className="status-signoff-meta">{verifiedFixed} {verifiedFixed === 1 ? 'fix' : 'fixes'} confirmed by you.</p>
                ) : null}
                {stillBroken > 0 ? (
                  <p className="status-signoff-meta is-broken">
                    {stillBroken} {stillBroken === 1 ? 'note was' : 'notes were'} reported still broken.
                  </p>
                ) : null}
              </div>
            </div>

            <div className="status-signoff-form">
              <div className="status-field">
                <label htmlFor="status-reviewer-name">Your name</label>
                <input
                  id="status-reviewer-name"
                  type="text"
                  value={reviewerName}
                  onChange={(event) => setReviewerName(event.target.value)}
                  placeholder="Your name"
                  maxLength={80}
                  autoComplete="name"
                  disabled={decisionBusy !== null}
                />
              </div>
              <div className="status-field">
                <label htmlFor="status-decision-note">
                  Note for the studio {signoff ? '(optional)' : ''}
                </label>
                <textarea
                  id="status-decision-note"
                  rows={2}
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="What still needs a change? (Required when requesting changes.)"
                  maxLength={2000}
                  disabled={decisionBusy !== null}
                />
              </div>
              {decisionError ? (
                <p className="status-verify-error" role="alert">
                  {decisionError}
                </p>
              ) : null}
              <div className="status-signoff-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => void submitDecision('approved')}
                  disabled={decisionBusy !== null}
                >
                  {decisionBusy === 'approved' ? 'Saving...' : 'Approve round'}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => void submitDecision('changes_requested')}
                  disabled={decisionBusy !== null}
                >
                  {decisionBusy === 'changes_requested' ? 'Saving...' : 'Request changes'}
                </button>
              </div>
              {openNotes.length > 0 && !signoff ? (
                <p className="status-signoff-hint">
                  {openNotes.length} {openNotes.length === 1 ? 'note is' : 'notes are'} still open. You can approve
                  the round now or request changes first.
                </p>
              ) : null}
            </div>
          </section>
        ) : null}

        {total === 0 ? (
          <section className="status-empty">
            <h2>No notes yet</h2>
            <p>When you send feedback from the review link, every note shows up here with its status.</p>
          </section>
        ) : null}

        {openNotes.length > 0 ? (
          <section className="status-section">
            <SectionHeading label="Open" count={openNotes.length} />
            <NoteGroupList
              notes={openNotes}
              accent={accent}
              password={password}
              onVerify={(target, next) => void submitVerification(target, next)}
              verifyBusyKey={verifyBusyKey}
              verifyErrorNoteId={verifyErrorNoteId}
              verifyError={verifyError}
            />
          </section>
        ) : null}

        {resolvedNotes.length > 0 ? (
          <section className="status-section">
            <SectionHeading label="Resolved" count={resolvedNotes.length} />
            <NoteGroupList
              notes={resolvedNotes}
              accent={accent}
              password={password}
              onVerify={(target, next) => void submitVerification(target, next)}
              verifyBusyKey={verifyBusyKey}
              verifyErrorNoteId={verifyErrorNoteId}
              verifyError={verifyError}
            />
          </section>
        ) : null}
      </Container>
    </main>
  )
}
