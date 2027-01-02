import {
  Bug,
  Check,
  CircleHelp,
  ClipboardCopy,
  Code2,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  MessageCircle,
  Monitor,
  Palette,
  RotateCcw,
  Send,
  Type,
  User,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

import {
  addNoteMessage,
  errorMessage,
  listTeam,
  updateNote,
  updateNoteDueDate,
  type Message,
  type Note,
  type NoteType,
  type TeamMember,
} from '../../lib/dashboard-client'
import {
  copyText,
  cx,
  formatDateTime,
  formatShortDate,
  isHttpUrl,
  normalizeNoteType,
  notePin,
  prettyUrl,
  viewportLabel,
} from './format'
import { buildFixPacket } from './fix-packet'
import { Spinner, StatusPill } from './ui'

const NOTE_TYPE_META: Record<NoteType, { label: string; icon: LucideIcon; tone: string }> = {
  change: { label: 'Change', icon: Palette, tone: 'sky' },
  copy: { label: 'Copy', icon: Type, tone: 'lilac' },
  bug: { label: 'Bug', icon: Bug, tone: 'coral' },
  question: { label: 'Question', icon: CircleHelp, tone: 'butter' },
}

function TypeChip({ type }: { type: string }) {
  const meta = NOTE_TYPE_META[normalizeNoteType(type)]
  const Icon = meta.icon
  return (
    <span className={`d-typechip d-typechip-${meta.tone}`}>
      <Icon size={14} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}

function NoteStatusBadge({ status }: { status: string }) {
  const resolved = status === 'RESOLVED'
  return (
    <StatusPill tone={resolved ? 'resolved' : 'open'} dot>
      {resolved ? 'Resolved' : 'Open'}
    </StatusPill>
  )
}

function humanReplies(messages: Message[]): number {
  return messages.filter((message) => message.authorKind !== 'system').length
}

// ---------------------------------------------------------------------------
// Note card (list row)
// ---------------------------------------------------------------------------

export function NoteCard({
  note,
  active = false,
  onOpen,
  showProject = true,
}: {
  note: Note
  active?: boolean
  onOpen: (note: Note) => void
  showProject?: boolean
}) {
  const replies = humanReplies(note.messages)
  const viewport = viewportLabel(note.viewport)
  const selector = note.selector ?? ''
  const label = `Open note ${notePin(note)}${note.projectName ? ` from ${note.projectName}` : ''}`

  return (
    <li>
      <button
        type="button"
        className={cx('d-note-card', active && 'is-active')}
        onClick={() => onOpen(note)}
        aria-label={label}
        aria-current={active ? 'true' : undefined}
      >
        <span className="d-note-top">
          <span className="d-pin">{notePin(note)}</span>
          {showProject ? (
            <span className="d-note-project">{note.projectName ?? 'Project'}</span>
          ) : (
            <span className="d-note-project d-note-client">
              {note.clientName || note.reviewLinkLabel || 'Client review'}
            </span>
          )}
          <TypeChip type={note.type} />
          <span className="d-note-status">
            <NoteStatusBadge status={note.status} />
          </span>
          <time className="d-note-date-top" dateTime={String(note.createdAt ?? '')}>
            {formatShortDate(note.createdAt, 'Just now')}
          </time>
        </span>

        <span className="d-note-text">{note.text || 'No note text'}</span>

        {note.clientVerification ? (
          <span className={cx('d-verify-inline', note.clientVerification === 'fixed' ? 'is-fixed' : 'is-broken')}>
            {note.clientVerification === 'fixed' ? 'Client confirmed fixed' : 'Client reported still broken'}
          </span>
        ) : null}

        <span className="d-note-meta">
          <span className="d-meta-item d-meta-selector" title={selector || undefined}>
            <Code2 size={14} aria-hidden="true" />
            <code>{selector || 'No selector'}</code>
          </span>
          {showProject && note.url ? (
            <span className="d-meta-item d-meta-page d-meta-hide-sm" title={note.url}>
              <Globe size={14} aria-hidden="true" />
              <span>{prettyUrl(note.url)}</span>
            </span>
          ) : null}
          {viewport !== 'Unknown' ? (
            <span className="d-meta-item d-meta-hide-sm">
              <Monitor size={14} aria-hidden="true" />
              <span>{viewport}</span>
            </span>
          ) : null}
          {note.screenshotUrl ? (
            <span className="d-meta-item d-meta-shot">
              <ImageIcon size={14} aria-hidden="true" />
              <span>Screenshot</span>
            </span>
          ) : null}
          {replies > 0 ? (
            <span className="d-meta-item">
              <MessageCircle size={14} aria-hidden="true" />
              <span>{`${replies} ${replies === 1 ? 'reply' : 'replies'}`}</span>
            </span>
          ) : null}
        </span>
      </button>
    </li>
  )
}

export function NoteListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul className="d-note-list" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <li key={index}>
          <div className="d-note-skel">
            <div className="d-skel-row">
              <span className="d-skel d-skel-pin" />
              <span className="d-skel d-skel-line" style={{ width: '28%' }} />
              <span className="d-skel d-skel-pill" />
            </div>
            <span className="d-skel d-skel-line" style={{ width: '88%', height: 16 }} />
            <span className="d-skel d-skel-line" style={{ width: '62%', height: 16 }} />
            <div className="d-skel-row">
              <span className="d-skel d-skel-line" style={{ width: '36%', height: 10 }} />
              <span className="d-skel d-skel-line" style={{ width: '20%', height: 10 }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

// ---------------------------------------------------------------------------
// Note detail (shared by the wide two-pane inbox and the drawer)
// ---------------------------------------------------------------------------

function ContextRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="d-context-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

export function NoteDetail({
  note,
  onClose,
  onUpdate,
}: {
  note: Note
  onClose?: () => void
  onUpdate: (note: Note) => void
}) {
  const replyId = useId()
  const [reply, setReply] = useState('')
  const [internalReply, setInternalReply] = useState(false)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [sending, setSending] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [dueBusy, setDueBusy] = useState(false)
  const [dueError, setDueError] = useState<string | null>(null)
  const [dueDate, setDueDate] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const copyTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current)
    }
  }, [])

  useEffect(() => {
    const value = note.dueAt
    if (typeof value === 'number' && Number.isFinite(value)) {
      try {
        const date = new Date(value)
        const yyyy = date.getFullYear()
        const mm = String(date.getMonth() + 1).padStart(2, '0')
        const dd = String(date.getDate()).padStart(2, '0')
        setDueDate(`${yyyy}-${mm}-${dd}`)
        return
      } catch {
        // fall through
      }
    }
    setDueDate('')
  }, [note.id, note.dueAt])

  useEffect(() => {
    if (!internalReply || teamMembers.length > 0) return
    let cancelled = false
    listTeam()
      .then((data) => {
        if (!cancelled) setTeamMembers(data.members)
      })
      .catch(() => {
        // mention suggestions are optional; the note can still be saved
      })
    return () => {
      cancelled = true
    }
  }, [internalReply, teamMembers.length])

  const resolved = note.status === 'RESOLVED'
  const replies = humanReplies(note.messages)
  const viewport = viewportLabel(note.viewport)
  const pageUrl = isHttpUrl(note.url) ? note.url : null
  const canReply = reply.trim().length > 0 && !sending

  async function submitReply(event?: FormEvent) {
    event?.preventDefault()
    const body = reply.trim()
    if (!body || sending) return
    setSending(true)
    setReplyError(null)
    try {
      const message = await addNoteMessage(note.id, body, internalReply ? 'internal' : 'client')
      onUpdate({ ...note, messages: [...note.messages, message] })
      setReply('')
      setInternalReply(false)
    } catch (error) {
      setReplyError(errorMessage(error, 'Your reply did not send. Try again.'))
    } finally {
      setSending(false)
    }
  }

  function onReplyKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void submitReply()
    }
  }

  async function toggleStatus() {
    if (statusBusy) return
    const next = resolved ? 'OPEN' : 'RESOLVED'
    setStatusBusy(true)
    setActionError(null)
    try {
      const updated = await updateNote(note.id, next)
      const hasIncomingSystemMessage = updated.messages.length > note.messages.length
      const fallbackSystem: Message = {
        id: `local-system-${Date.now()}`,
        authorKind: 'system',
        authorName: 'Pinloom',
        body: next === 'RESOLVED' ? 'Marked resolved' : 'Reopened',
        visibility: 'client',
        createdAt: new Date().toISOString(),
      }
      const merged: Note = {
        ...note,
        ...updated,
        status: updated.status || next,
        messages: hasIncomingSystemMessage ? updated.messages : [...note.messages, fallbackSystem],
      }
      onUpdate(merged)
    } catch (error) {
      setActionError(errorMessage(error, 'The status did not change. Try again.'))
    } finally {
      setStatusBusy(false)
    }
  }

  async function saveDueDate(nextValue: string) {
    if (dueBusy) return
    setDueDate(nextValue)
    setDueBusy(true)
    setDueError(null)
    try {
      let dueAt: number | null = null
      if (nextValue) {
        const parsed = new Date(`${nextValue}T23:59:00`)
        if (Number.isFinite(parsed.getTime())) dueAt = parsed.getTime()
      }
      const updated = await updateNoteDueDate(note.id, dueAt)
      onUpdate({ ...note, ...updated })
    } catch (error) {
      setDueError(errorMessage(error, 'Could not update the due date. Try again.'))
    } finally {
      setDueBusy(false)
    }
  }

  function insertMention(member: TeamMember) {
    const token = member.name.trim().split(/\s+/)[0] || member.email.split('@')[0] || member.email
    const mention = `@${token}`
    setReply((current) => {
      const needsSpace = current.length > 0 && !/\s$/.test(current)
      return `${current}${needsSpace ? ' ' : ''}${mention} `
    })
  }

  async function copyPacket() {
    const ok = await copyText(buildFixPacket(note))
    setCopyState(ok ? 'copied' : 'error')
    if (copyTimer.current) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setCopyState('idle'), 2400)
  }

  return (
    <div className="d-detail">
      <header className="d-detail-head">
        <div className="d-detail-tags">
          <span className="d-pin d-pin-lg">{notePin(note)}</span>
          <TypeChip type={note.type} />
          <NoteStatusBadge status={note.status} />
        </div>
        {onClose ? (
          <button type="button" className="d-icon-btn" onClick={onClose} aria-label="Close note">
            <X size={18} aria-hidden="true" />
          </button>
        ) : null}
      </header>

      <div className="d-detail-scroll">
        <div className="d-detail-intro">
          <p className="d-detail-project">
            <span>{note.projectName ?? 'Project'}</span>
            {note.clientName ? <span className="d-detail-dot" aria-hidden="true" /> : null}
            {note.clientName ? <span>{note.clientName}</span> : null}
          </p>
          <p className="d-detail-text">{note.text || 'No note text'}</p>
        </div>

        {note.clientVerification ? (
          <div className={cx('d-verify-banner', note.clientVerification === 'fixed' ? 'is-fixed' : 'is-broken')}>
            <strong>{note.clientVerification === 'fixed' ? 'Client confirmed this looks fixed' : 'Client reported this is still broken'}</strong>
            {note.clientVerifiedAt ? (
              <span>
                {formatDateTime(note.clientVerifiedAt)}
              </span>
            ) : null}
          </div>
        ) : null}

        {actionError ? (
          <p className="d-inline-error" role="alert">
            {actionError}
          </p>
        ) : null}

        {note.screenshotUrl ? (
          <section className="d-detail-section" aria-label="Page screenshot">
            <h3 className="d-section-label">
              <ImageIcon size={15} aria-hidden="true" />
              Page screenshot
            </h3>
            <a
              className="d-shot"
              href={note.screenshotUrl}
              target="_blank"
              rel="noreferrer"
              aria-label="Open full page screenshot in a new tab"
            >
              <img src={note.screenshotUrl} alt="Screenshot of the page when the note was pinned" loading="lazy" />
              <span className="d-shot-cap">
                <span>Captured with this note</span>
                <span className="d-shot-open">
                  Open full size
                  <ExternalLink size={12} aria-hidden="true" />
                </span>
              </span>
            </a>
          </section>
        ) : null}

        <section className="d-detail-section" aria-label="Pin context">
          <h3 className="d-section-label">Pinned to</h3>
          <dl className="d-context">
            <ContextRow label="Selector">
              {note.selector ? <code className="d-code">{note.selector}</code> : <span className="d-muted">Not captured</span>}
            </ContextRow>
            <ContextRow label="Element">
              {note.targetText ? (
                <span className="d-target-text">{note.targetText}</span>
              ) : (
                <span className="d-muted">No text captured</span>
              )}
            </ContextRow>
            <ContextRow label="Page">
              {pageUrl ? (
                <a href={pageUrl} target="_blank" rel="noreferrer" className="d-link d-url" title={pageUrl}>
                  <span>{prettyUrl(pageUrl)}</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              ) : note.url ? (
                <code className="d-code">{note.url}</code>
              ) : (
                <span className="d-muted">Not captured</span>
              )}
            </ContextRow>
            <ContextRow label="Viewport">
              <span>{viewport}</span>
            </ContextRow>
            <ContextRow label="Client">
              <span>{note.clientName || note.reviewLinkLabel || 'Client reviewer'}</span>
            </ContextRow>
            <ContextRow label="Captured">
              <time dateTime={String(note.createdAt ?? '')}>{formatDateTime(note.createdAt)}</time>
            </ContextRow>
            <ContextRow label="Due date">
              <div className="d-due-row">
                <input
                  type="date"
                  className="d-input d-due-input"
                  value={dueDate}
                  onChange={(event) => void saveDueDate(event.target.value)}
                  disabled={dueBusy}
                  aria-label="Note due date"
                />
                {dueBusy ? <Spinner size={13} /> : null}
                {dueDate ? (
                  <button
                    type="button"
                    className="d-textlink d-due-clear"
                    onClick={() => void saveDueDate('')}
                    disabled={dueBusy}
                  >
                    Clear
                  </button>
                ) : null}
                {dueError ? <span className="d-inline-error">{dueError}</span> : null}
              </div>
            </ContextRow>
          </dl>

          {note.targetHtml || note.userAgent || note.selectorQuality ? (
            <details className="d-details">
              <summary>Element HTML and browser details</summary>
              <div className="d-details-body">
                {note.selectorQuality ? (
                  <p className="d-details-note">
                    Selector quality: <code>{note.selectorQuality}</code>
                  </p>
                ) : null}
                {note.targetHtml ? (
                  <div>
                    <p className="d-mini-label">Element HTML</p>
                    <pre className="d-codeblock">
                      <code>{note.targetHtml}</code>
                    </pre>
                  </div>
                ) : null}
                {note.userAgent ? (
                  <div>
                    <p className="d-mini-label">Browser</p>
                    <p className="d-ua">{note.userAgent}</p>
                  </div>
                ) : null}
              </div>
            </details>
          ) : null}
        </section>

        <section className="d-detail-section" aria-label="Conversation">
          <h3 className="d-section-label">
            Conversation
            <span className="d-section-count">{replies}</span>
          </h3>

          {note.messages.length > 0 ? (
            <ol className="d-thread">
              {note.messages.map((message) => {
                if (message.authorKind === 'system') {
                  return (
                    <li key={message.id} className="d-msg-system">
                      <span className="d-msg-system-dot" aria-hidden="true" />
                      <span>{message.body}</span>
                      <time dateTime={String(message.createdAt ?? '')}>{formatDateTime(message.createdAt)}</time>
                    </li>
                  )
                }
                const isStudio = message.authorKind === 'studio'
                const isInternal = message.visibility === 'internal'
                return (
                  <li
                    key={message.id}
                    className={cx(
                      'd-msg',
                      isStudio ? 'd-msg-studio' : 'd-msg-client',
                      isInternal && 'd-msg-internal',
                    )}
                  >
                    <span className={cx('d-msg-avatar', isStudio ? 'd-msg-avatar-studio' : 'd-msg-avatar-client')} aria-hidden="true">
                      {isStudio ? <MessageCircle size={13} /> : <User size={13} />}
                    </span>
                    <div className="d-msg-main">
                      <p className="d-msg-head">
                        <strong>{message.authorName || (isStudio ? 'Studio' : note.clientName || 'Client')}</strong>
                        <span aria-hidden="true">·</span>
                        <span>{isStudio ? 'Studio' : 'Client'}</span>
                        {isInternal ? <span className="d-msg-internal-badge">Internal</span> : null}
                        <time dateTime={String(message.createdAt ?? '')}>{formatShortDate(message.createdAt)}</time>
                      </p>
                      <div className="d-msg-bubble">{message.body}</div>
                    </div>
                  </li>
                )
              })}
            </ol>
          ) : null}

          {replies === 0 ? (
            <p className="d-thread-empty">
              No replies yet. Answer below and your client sees it on their review link.
            </p>
          ) : null}

          <form className="d-reply" onSubmit={submitReply}>
            <div className="d-reply-head">
              <label htmlFor={replyId} className="d-label">
                {internalReply ? 'Internal note' : 'Reply to client'}
              </label>
              <label className="d-reply-internal-toggle">
                <input
                  type="checkbox"
                  checked={internalReply}
                  onChange={(event) => setInternalReply(event.target.checked)}
                  disabled={sending}
                />
                <span>Keep internal</span>
              </label>
            </div>
            <textarea
              id={replyId}
              className="d-textarea"
              rows={3}
              placeholder={
                internalReply
                  ? 'Write a team-only note. Your client will not see this.'
                  : 'Answer the note or ask a quick follow-up...'
              }
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              onKeyDown={onReplyKeyDown}
              disabled={sending}
            />
            {internalReply ? (
              <div className="d-mention-row" aria-label="Mention a teammate">
                {teamMembers.slice(0, 6).map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    className="d-mention-chip"
                    onClick={() => insertMention(member)}
                    disabled={sending}
                  >
                    @{member.name.trim().split(/\s+/)[0] || member.email}
                  </button>
                ))}
                <span className="d-hint">Type @name to notify a teammate.</span>
              </div>
            ) : null}
            {replyError ? (
              <p className="d-inline-error" role="alert">
                {replyError}
              </p>
            ) : null}
            <div className="d-reply-foot">
              <span className="d-hint">
                {internalReply
                  ? 'Visible to your team and agents only.'
                  : "Shown in your client's review panel."}
              </span>
              <button type="submit" className="d-btn d-btn-primary d-btn-sm" disabled={!canReply}>
                {sending ? <Spinner size={14} /> : <Send size={14} aria-hidden="true" />}
                <span>{sending ? 'Sending...' : internalReply ? 'Save internal note' : 'Send reply'}</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      <footer className="d-detail-foot">
        <button
          type="button"
          className={cx('d-btn d-btn-sm', resolved ? 'd-btn-secondary' : 'd-btn-primary')}
          onClick={toggleStatus}
          disabled={statusBusy}
        >
          {statusBusy ? <Spinner size={14} /> : resolved ? <RotateCcw size={16} aria-hidden="true" /> : <Check size={16} aria-hidden="true" />}
          <span>{resolved ? 'Reopen note' : 'Mark resolved'}</span>
        </button>
        <button
          type="button"
          className={cx('d-btn d-btn-secondary d-btn-sm', copyState === 'copied' && 'is-copied')}
          onClick={copyPacket}
        >
          {copyState === 'copied' ? <Check size={16} aria-hidden="true" /> : <ClipboardCopy size={16} aria-hidden="true" />}
          <span>{copyState === 'copied' ? 'Fix packet copied' : copyState === 'error' ? 'Copy failed. Try again' : 'Copy fix packet'}</span>
        </button>
      </footer>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Drawer (overlay) for small and medium screens, and project pages
// ---------------------------------------------------------------------------

export function NoteDrawer({
  note,
  onClose,
  onUpdate,
}: {
  note: Note | null
  onClose: () => void
  onUpdate: (note: Note) => void
}) {
  const open = note !== null
  const panelRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const previousActive = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 30)
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
      window.clearTimeout(focusTimer)
      previousActive?.focus?.()
    }
  }, [open])

  if (!note || typeof document === 'undefined') return null

  return createPortal(
    <div className="d-drawer-root">
      <div className="d-drawer-backdrop" onClick={() => onCloseRef.current()} aria-hidden="true" />
      <aside
        ref={panelRef}
        className="d-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={`Note ${notePin(note)} from ${note.clientName || 'client'}`}
        tabIndex={-1}
      >
        <NoteDetail key={note.id} note={note} onClose={onClose} onUpdate={onUpdate} />
      </aside>
    </div>,
    document.body,
  )
}
