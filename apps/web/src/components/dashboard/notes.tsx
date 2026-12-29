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
  updateNote,
  type Message,
  type Note,
  type NoteType,
} from '../../lib/dashboard-client'
import {
  cx,
  formatDateTime,
  formatShortDate,
  isHttpUrl,
  normalizeNoteType,
  notePin,
  prettyUrl,
  viewportLabel,
} from './format'
import { copyText, Spinner, StatusPill } from './ui'

const NOTE_TYPE_META: Record<NoteType, { label: string; icon: LucideIcon; tone: string }> = {
  change: { label: 'Change', icon: Palette, tone: 'sky' },
  copy: { label: 'Copy', icon: Type, tone: 'lilac' },
  bug: { label: 'Bug', icon: Bug, tone: 'coral' },
  question: { label: 'Question', icon: CircleHelp, tone: 'butter' },
}

export function TypeChip({ type }: { type: string }) {
  const meta = NOTE_TYPE_META[normalizeNoteType(type)]
  const Icon = meta.icon
  return (
    <span className={`d-typechip d-typechip-${meta.tone}`}>
      <Icon size={12} strokeWidth={2.4} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}

export function NoteStatusBadge({ status }: { status: string }) {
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
// Fix packet
// ---------------------------------------------------------------------------

function fixInstruction(type: NoteType): string {
  switch (type) {
    case 'copy':
      return "Rewrite or replace the text in the pinned element to address the client's note. Keep it concise, match the voice of the page, and leave the surrounding layout untouched."
    case 'bug':
      return 'Find the cause of the problem described for the pinned element, fix it with the smallest safe change, and note how to verify the fix.'
    case 'question':
      return "Answer the client's question about the pinned element. If the answer implies a small code or copy change, make it and explain what changed."
    default:
      return 'Apply the change the client described to the pinned element. Keep the surrounding layout, spacing, typography, and design tokens intact.'
  }
}

function buildNoteSection(note: Note, heading: string, sectionPrefix: string): string[] {
  const type = normalizeNoteType(note.type)
  const lines: string[] = []

  lines.push(heading)
  lines.push('')
  lines.push(`- Type: ${NOTE_TYPE_META[type].label}`)
  lines.push(`- Status: ${note.status === 'RESOLVED' ? 'Resolved' : 'Open'}`)
  if (note.url) lines.push(`- Page: ${note.url}`)
  if (note.selector) lines.push(`- Selector: \`${note.selector}\``)
  if (note.targetText) lines.push(`- Element text: ${note.targetText.replace(/\s+/g, ' ').trim()}`)
  lines.push(`- Viewport: ${viewportLabel(note.viewport)}`)
  lines.push(`- Captured: ${formatDateTime(note.createdAt)}`)
  if (note.clientName) lines.push(`- Client: ${note.clientName}`)
  if (note.reviewLinkLabel) lines.push(`- Review link: ${note.reviewLinkLabel}`)
  lines.push('')
  lines.push(`${sectionPrefix} Client note`)
  lines.push(note.text.trim() || '(No note text)')

  if (note.targetHtml) {
    lines.push('')
    lines.push(`${sectionPrefix} Element HTML`)
    lines.push('```html')
    lines.push(note.targetHtml.trim())
    lines.push('```')
  }

  const conversation = note.messages.filter((message) => message.authorKind !== 'system' && message.body.trim())
  if (conversation.length > 0) {
    lines.push('')
    lines.push(`${sectionPrefix} Conversation`)
    for (const message of conversation) {
      const author =
        message.authorKind === 'studio'
          ? message.authorName || 'Studio'
          : message.authorName || note.clientName || 'Client'
      const who = message.authorKind === 'studio' ? `${author} (studio)` : `${author} (client)`
      lines.push(`- ${who}, ${formatDateTime(message.createdAt)}: ${message.body.replace(/\s+/g, ' ').trim()}`)
    }
  }

  if (note.selector) {
    lines.push('')
    lines.push(`${sectionPrefix} Where to look`)
    lines.push(`Find the element with \`document.querySelector(${JSON.stringify(note.selector)})\` on the page above.`)
  }

  return lines
}

export function buildFixPacket(note: Note): string {
  const type = normalizeNoteType(note.type)
  const lines = buildNoteSection(
    note,
    `# Fix packet: ${note.projectName ?? 'Client site'} (pin ${notePin(note)})`,
    '##',
  )
  lines.push('')
  lines.push('## What to do')
  lines.push(fixInstruction(type))
  lines.push('')
  lines.push('Reply with a short summary of what changed, the files you touched, and anything that needs a human check.')

  return lines.join('\n')
}

/** One markdown fix packet for several notes, ready to paste into an AI agent. */
export function buildProjectFixPacket(notes: Note[], projectName?: string): string {
  if (notes.length === 0) return ''
  const name = projectName || notes[0]?.projectName || 'Client site'
  const lines: string[] = []

  lines.push(`# Fix packet: ${name}`)
  lines.push('')
  lines.push(`- Notes in this packet: ${notes.length}`)
  lines.push(`- Generated: ${formatDateTime(Date.now())}`)
  lines.push('')
  lines.push('Fix every note below. Keep everything else on the page unchanged.')

  notes.forEach((note, index) => {
    const type = normalizeNoteType(note.type)
    lines.push('', '---', '')
    lines.push(
      ...buildNoteSection(
        note,
        `## Note ${index + 1}: ${NOTE_TYPE_META[type].label} (pin ${notePin(note)})`,
        '###',
      ),
    )
    lines.push('')
    lines.push('### What to do')
    lines.push(fixInstruction(type))
  })

  lines.push('')
  lines.push('Reply with a short summary of what changed, the files you touched, and anything that needs a human check.')
  return lines.join('\n')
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
        </span>

        <span className="d-note-text">{note.text || 'No note text'}</span>

        <span className="d-note-meta">
          <span className="d-meta-item d-meta-selector" title={selector || undefined}>
            <Code2 size={13} aria-hidden="true" />
            <code>{selector || 'No selector'}</code>
          </span>
          {showProject && note.url ? (
            <span className="d-meta-item d-meta-page d-meta-hide-sm" title={note.url}>
              <Globe size={13} aria-hidden="true" />
              <span>{prettyUrl(note.url)}</span>
            </span>
          ) : null}
          {viewport !== 'Unknown' ? (
            <span className="d-meta-item d-meta-hide-sm">
              <Monitor size={13} aria-hidden="true" />
              <span>{viewport}</span>
            </span>
          ) : null}
          {note.screenshotUrl ? (
            <span className="d-meta-item d-meta-shot">
              <ImageIcon size={13} aria-hidden="true" />
              <span>Screenshot</span>
            </span>
          ) : null}
          <span className="d-meta-item">
            <MessageCircle size={13} aria-hidden="true" />
            <span>{replies === 0 ? 'No replies' : `${replies} ${replies === 1 ? 'reply' : 'replies'}`}</span>
          </span>
          <span className="d-meta-item d-meta-date">
            <time dateTime={String(note.createdAt ?? '')}>{formatShortDate(note.createdAt, 'Just now')}</time>
          </span>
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
  const [sending, setSending] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)
  const [statusBusy, setStatusBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const copyTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current)
    }
  }, [])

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
      const message = await addNoteMessage(note.id, body)
      onUpdate({ ...note, messages: [...note.messages, message] })
      setReply('')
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
          </dl>

          {note.targetHtml || note.userAgent || note.selectorQuality ? (
            <details className="d-details">
              <summary>
                <span>Element HTML and browser details</span>
                <span className="d-details-hint">Open</span>
              </summary>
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
                return (
                  <li key={message.id} className={cx('d-msg', isStudio ? 'd-msg-studio' : 'd-msg-client')}>
                    <span className={cx('d-msg-avatar', isStudio ? 'd-msg-avatar-studio' : 'd-msg-avatar-client')} aria-hidden="true">
                      {isStudio ? <MessageCircle size={13} /> : <User size={13} />}
                    </span>
                    <div className="d-msg-main">
                      <p className="d-msg-head">
                        <strong>{message.authorName || (isStudio ? 'Studio' : note.clientName || 'Client')}</strong>
                        <span aria-hidden="true">·</span>
                        <span>{isStudio ? 'Studio' : 'Client'}</span>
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
            <label htmlFor={replyId} className="d-label">
              Reply to client
            </label>
            <textarea
              id={replyId}
              className="d-textarea"
              rows={3}
              placeholder="Answer the note or ask a quick follow-up..."
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              onKeyDown={onReplyKeyDown}
              disabled={sending}
            />
            {replyError ? (
              <p className="d-inline-error" role="alert">
                {replyError}
              </p>
            ) : null}
            <div className="d-reply-foot">
              <span className="d-hint">Shown in your client's review panel.</span>
              <button type="submit" className="d-btn d-btn-primary d-btn-sm" disabled={!canReply}>
                {sending ? <Spinner size={14} /> : <Send size={14} aria-hidden="true" />}
                <span>{sending ? 'Sending...' : 'Send reply'}</span>
              </button>
            </div>
          </form>
        </section>
      </div>

      <footer className="d-detail-foot">
        <button
          type="button"
          className="d-btn d-btn-secondary d-btn-sm"
          onClick={toggleStatus}
          disabled={statusBusy}
        >
          {statusBusy ? <Spinner size={14} /> : resolved ? <RotateCcw size={15} aria-hidden="true" /> : <Check size={15} aria-hidden="true" />}
          <span>{resolved ? 'Reopen note' : 'Mark resolved'}</span>
        </button>
        <button
          type="button"
          className={cx('d-btn d-btn-dark d-btn-sm', copyState === 'copied' && 'is-copied')}
          onClick={copyPacket}
        >
          {copyState === 'copied' ? <Check size={15} aria-hidden="true" /> : <ClipboardCopy size={15} aria-hidden="true" />}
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
  onCloseRef.current = onClose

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
