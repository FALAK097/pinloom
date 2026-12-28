import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Copy,
  FileCode2,
  Inbox,
  MousePointer2,
  RotateCcw,
  Send,
  Sparkles,
  Undo2,
  X,
} from 'lucide-react'
import {
  useEffect,
  useRef,
  useState,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from 'react'

const TARGETS = {
  'hero-eyebrow': {
    selector: 'p.ds-eyebrow',
    name: 'Eyebrow label',
    tag: '<p class="ds-eyebrow">',
  },
  'hero-title': {
    selector: 'h1.ds-title',
    name: 'Hero heading',
    tag: '<h1 class="ds-title">',
  },
  'hero-copy': {
    selector: 'p.ds-copy',
    name: 'Hero paragraph',
    tag: '<p class="ds-copy">',
  },
  'hero-cta': {
    selector: 'a.ds-cta',
    name: 'Primary button',
    tag: '<a class="ds-cta">',
  },
  'service-1': {
    selector: '.ds-service:nth-child(1)',
    name: 'Service card — Garden design',
    tag: '<article class="ds-service">',
  },
  'service-2': {
    selector: '.ds-service:nth-child(2)',
    name: 'Service card — Planting',
    tag: '<article class="ds-service">',
  },
  'service-3': {
    selector: '.ds-service:nth-child(3)',
    name: 'Service card — Garden care',
    tag: '<article class="ds-service">',
  },
  testimonial: {
    selector: 'blockquote.ds-quote',
    name: 'Client quote',
    tag: '<blockquote class="ds-quote">',
  },
} as const

type TargetId = keyof typeof TARGETS
type NoteType = 'change' | 'copy' | 'bug' | 'question'
type NoteStatus = 'draft' | 'sent' | 'resolved'

type DemoNote = {
  id: string
  targetId: TargetId
  type: NoteType
  text: string
  status: NoteStatus
}

const NOTE_TYPES: Array<{ id: NoteType; label: string }> = [
  { id: 'change', label: 'Change' },
  { id: 'copy', label: 'Copy' },
  { id: 'bug', label: 'Bug' },
  { id: 'question', label: 'Question' },
]

const TYPE_LABEL: Record<NoteType, string> = {
  change: 'Design change',
  copy: 'Copy change',
  bug: 'Bug',
  question: 'Question',
}

const STATUS_LABEL: Record<NoteStatus, string> = {
  draft: 'Draft',
  sent: 'Open',
  resolved: 'Resolved',
}

const SAMPLE_NOTES: Array<DemoNote> = [
  {
    id: 'sample-title',
    targetId: 'hero-title',
    type: 'change',
    text: 'Could the headline feel warmer? Maybe lead with the garden, not the service.',
    status: 'sent',
  },
  {
    id: 'sample-cta',
    targetId: 'hero-cta',
    type: 'copy',
    text: "Make this the same coral as the logo — and say 'Book a visit'.",
    status: 'sent',
  },
]

let noteSequence = 0

function nextNoteId() {
  noteSequence += 1
  return `note-${noteSequence}`
}

function buildPacket(sentNotes: Array<{ note: DemoNote; index: number }>) {
  const lines = [
    '# Pinloom fix packet',
    '',
    'project: Marlow & Moss',
    'page: /',
    'viewport: 1440 × 900',
    `notes: ${sentNotes.length}`,
    '',
  ]

  for (const { note, index } of sentNotes) {
    const target = TARGETS[note.targetId]
    lines.push(
      `## ${index}. ${target.name} — ${TYPE_LABEL[note.type]}`,
      `- selector: ${target.selector}`,
      `- element: ${target.tag}`,
      `- status: ${STATUS_LABEL[note.status].toLowerCase()}`,
      `- client note: "${note.text}"`,
      '',
    )
  }

  lines.push('# Ask your agent: fix these notes. Keep everything else unchanged.')
  return lines.join('\n')
}

export function InteractiveDemo() {
  const [notes, setNotes] = useState<Array<DemoNote>>([])
  const [picking, setPicking] = useState(true)
  const [composerFor, setComposerFor] = useState<TargetId | null>(null)
  const [draftType, setDraftType] = useState<NoteType>('change')
  const [draftText, setDraftText] = useState('')
  const [panelTab, setPanelTab] = useState<'inbox' | 'agent'>('inbox')
  const [delivered, setDelivered] = useState(false)
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [announcement, setAnnouncement] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const draftCount = notes.filter((note) => note.status === 'draft').length
  const sentEntries = notes
    .map((note, index) => ({ note, index: index + 1 }))
    .filter(({ note }) => note.status !== 'draft')
  const sentCount = sentEntries.length
  const packet = buildPacket(sentEntries)
  const composerTarget = composerFor ? TARGETS[composerFor] : null

  useEffect(() => {
    if (!composerFor) return
    const id = window.requestAnimationFrame(() => textareaRef.current?.focus())
    return () => window.cancelAnimationFrame(id)
  }, [composerFor])

  function handleTargetPick(targetId: TargetId, event: MouseEvent | KeyboardEvent) {
    event.preventDefault()
    event.stopPropagation()
    if (!picking) return
    setComposerFor(targetId)
    setDraftType('change')
    setDraftText('')
    setPanelTab('inbox')
  }

  function closeComposer() {
    setComposerFor(null)
    setDraftText('')
  }

  function addNote() {
    const text = draftText.trim()
    if (!composerFor || !text) return
    const note: DemoNote = {
      id: nextNoteId(),
      targetId: composerFor,
      type: draftType,
      text,
      status: 'draft',
    }
    setNotes((current) => [...current, note])
    setComposerFor(null)
    setDraftText('')
    setPanelTab('inbox')
    setAnnouncement(`Note pinned to ${TARGETS[note.targetId].name}. It is waiting in the studio inbox.`)
  }

  function sendNotes() {
    if (draftCount === 0) return
    setNotes((current) =>
      current.map((note) => (note.status === 'draft' ? { ...note, status: 'sent' } : note)),
    )
    setDelivered(true)
    setPicking(false)
    setPanelTab('inbox')
    setAnnouncement(
      `${draftCount} note${draftCount === 1 ? '' : 's'} sent to the studio inbox by email and Slack.`,
    )
  }

  function runSample() {
    setNotes(SAMPLE_NOTES.map((note) => ({ ...note })))
    setComposerFor(null)
    setDraftText('')
    setPicking(false)
    setDelivered(true)
    setCopied('idle')
    setPanelTab('inbox')
    setAnnouncement('Sample review loaded. Two client notes are ready in the studio inbox.')
  }

  function resetDemo() {
    setNotes([])
    setComposerFor(null)
    setDraftText('')
    setPicking(true)
    setDelivered(false)
    setCopied('idle')
    setPanelTab('inbox')
    setAnnouncement('Demo reset. Comment mode is on. Click any element on the site.')
  }

  function toggleStatus(noteId: string) {
    setNotes((current) =>
      current.map((note) =>
        note.id === noteId && note.status !== 'draft'
          ? { ...note, status: note.status === 'resolved' ? 'sent' : 'resolved' }
          : note,
      ),
    )
  }

  async function copyPacket() {
    try {
      await navigator.clipboard.writeText(packet)
      setCopied('copied')
      setAnnouncement('Fix packet copied to the clipboard.')
    } catch {
      setCopied('failed')
      setAnnouncement('Clipboard access was blocked. Select the packet text to copy it.')
    }
    window.setTimeout(() => setCopied('idle'), 2200)
  }

  type TargetProps = {
    id: TargetId
    as?: ElementType
    className?: string
    children: ReactNode
  }

  function Target({ id, as: Tag = 'div', className = '', children }: TargetProps) {
    const meta = TARGETS[id]
    const entries = notes
      .map((note, index) => ({ note, index: index + 1 }))
      .filter(({ note }) => note.targetId === id)
    const isActive = composerFor === id

    return (
      <Tag
        data-pin-target={id}
        data-pin-label={meta.selector}
        className={`pl-target ${className} ${picking ? 'pl-pickable' : ''} ${
          isActive ? 'pl-active' : ''
        }`}
        role={picking ? 'button' : undefined}
        tabIndex={picking ? 0 : -1}
        aria-label={picking ? `Comment on ${meta.name}` : undefined}
        onClick={picking ? (event: MouseEvent) => handleTargetPick(id, event) : undefined}
        onKeyDown={
          picking
            ? (event: KeyboardEvent) => {
                if (event.key === 'Enter' || event.key === ' ') handleTargetPick(id, event)
              }
            : undefined
        }
      >
        {children}
        {entries.map(({ note, index }) => (
          <span key={note.id} className={`pl-pin pl-pin-${note.status}`} aria-hidden="true">
            {index}
          </span>
        ))}
      </Tag>
    )
  }

  return (
    <section id="demo" className="section demo-section" aria-labelledby="demo-title">
      <div className="wrap">
        <div className="demo-head">
          <div className="demo-head-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Live, clickable demo
            </p>
            <h2 id="demo-title" className="section-title">
              Try the loop.
            </h2>
            <p className="section-lede">
              This is not a video. Click any element on the site, leave a note, send it, and watch
              what lands in the studio inbox — and in the fix packet your agent receives.
            </p>
          </div>
          <div className="demo-head-side">
            <span className="demo-hint-pill">
              <MousePointer2 size={13} aria-hidden="true" />
              No signup. Nothing leaves this page.
            </span>
          </div>
        </div>

        <div className="demo-toolbar-top">
          <span className="demo-toolbar-label">
            <i />
            Client site · marlowandmoss.com
          </span>
          <div className="demo-toolbar-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={runSample}>
              <Sparkles size={14} aria-hidden="true" />
              Run a sample review
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetDemo}>
              <RotateCcw size={14} aria-hidden="true" />
              Start over
            </button>
          </div>
        </div>

        <div className="demo-shell">
          <div className="demo-browser">
            <div className="browser-bar">
              <div className="browser-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <div className="browser-url demo-browser-url">
                <span aria-hidden="true">https://</span>marlowandmoss.com
              </div>
            </div>

            <div className="demo-viewport">
              <div className="demo-site">
                <div className="ds-nav">
                  <span className="ds-brand">
                    MARLOW <i>&amp;</i> MOSS
                  </span>
                  <div className="ds-links" aria-hidden="true">
                    <span>Gardens</span>
                    <span>Process</span>
                    <span>Journal</span>
                  </div>
                  <span className="ds-nav-cta" aria-hidden="true">
                    Plan a visit
                  </span>
                </div>

                <div className="ds-hero">
                  <div>
                    <Target id="hero-eyebrow" as="p" className="ds-eyebrow">
                      GARDEN DESIGN · EST. 2014
                    </Target>
                    <Target id="hero-title" as="h1" className="ds-title">
                      Gardens that feel like <em>somewhere.</em>
                    </Target>
                    <Target id="hero-copy" as="p" className="ds-copy">
                      Thoughtful landscapes for city homes and weekend places. We design, plant,
                      and tend the whole thing.
                    </Target>
                    <Target id="hero-cta" as="span" className="ds-cta">
                      Book a garden visit
                      <ArrowUpRight size={12} aria-hidden="true" />
                    </Target>
                  </div>

                  <div className="ds-art" aria-hidden="true">
                    <svg viewBox="0 0 320 340" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
                      <defs>
                        <linearGradient id="pl-sky" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="#d7e3d0" />
                          <stop offset="1" stopColor="#e9dfca" />
                        </linearGradient>
                      </defs>
                      <rect width="320" height="340" fill="url(#pl-sky)" />
                      <circle cx="238" cy="88" r="45" fill="#f4d98e" />
                      <path d="M0 252 C70 206 105 234 160 208 C220 180 268 200 320 188 L320 340 L0 340 Z" fill="#7d9a78" />
                      <path d="M0 290 C78 254 146 286 204 260 C254 238 292 246 320 240 L320 340 L0 340 Z" fill="#4f7558" />
                      <path d="M0 322 C88 296 190 322 320 288 L320 340 L0 340 Z" fill="#244635" />
                      <path d="M42 260 C44 206 44 156 40 112" stroke="#234333" strokeWidth="5" strokeLinecap="round" fill="none" />
                      <path d="M40 144 C18 126 14 106 16 90 C36 98 48 112 40 144 Z" fill="#315b41" />
                      <path d="M42 168 C66 142 82 126 88 102 C60 110 44 128 42 168 Z" fill="#3f6c4b" />
                      <path d="M41 202 C18 186 6 166 6 148 C28 156 44 174 41 202 Z" fill="#2c543c" />
                      <path d="M273 278 C268 232 262 198 250 166" stroke="#224031" strokeWidth="4" strokeLinecap="round" fill="none" />
                      <path d="M258 190 C280 170 286 150 284 130 C264 142 254 160 258 190 Z" fill="#355f45" />
                      <path d="M266 226 C242 208 232 188 234 170 C254 180 268 198 266 226 Z" fill="#3e6a4b" />
                      <path d="M146 280 C146 250 148 222 156 194" stroke="#203b2d" strokeWidth="3" strokeLinecap="round" fill="none" />
                      <circle cx="157" cy="184" r="18" fill="#d98461" />
                      <circle cx="139" cy="204" r="12" fill="#e7a47e" />
                      <circle cx="174" cy="204" r="13" fill="#cf7553" />
                      <circle cx="158" cy="210" r="10" fill="#f0bd8c" />
                      <path d="M196 300 L238 300 L228 322 L206 322 Z" fill="#b45e43" />
                      <path d="M202 286 C202 268 206 254 217 246 C228 254 232 268 232 286 Z" fill="#d97958" />
                      <path d="M217 286 L217 264" stroke="#6a3528" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </div>
                </div>

                <div className="ds-services">
                  <Target id="service-1" as="article" className="ds-service">
                    <span className="ds-num">01 / DESIGN</span>
                    <h3>Garden design</h3>
                    <p>Planting plans, paths, lighting and everything in between.</p>
                  </Target>
                  <Target id="service-2" as="article" className="ds-service">
                    <span className="ds-num">02 / PLANTING</span>
                    <h3>Planting</h3>
                    <p>Right plant, right place, chosen for how you actually live outside.</p>
                  </Target>
                  <Target id="service-3" as="article" className="ds-service">
                    <span className="ds-num">03 / CARE</span>
                    <h3>Garden care</h3>
                    <p>Seasonal tending so the garden gets better every year.</p>
                  </Target>
                </div>

                <Target id="testimonial" as="blockquote" className="ds-quote">
                  “We asked for a garden. They gave us a room without a ceiling.”
                  <footer>— Priya &amp; Tom, Bandra</footer>
                </Target>

                {composerFor && composerTarget ? (
                  <div className="demo-composer" role="dialog" aria-label={`Note on ${composerTarget.name}`}>
                    <div className="demo-composer-head">
                      <span className="demo-composer-target" title={composerTarget.selector}>
                        <i />
                        {composerTarget.selector}
                      </span>
                      <button
                        type="button"
                        className="demo-composer-close"
                        onClick={closeComposer}
                        aria-label="Close note composer"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>

                    <div className="demo-types" role="group" aria-label="Note type">
                      {NOTE_TYPES.map((type) => (
                        <button
                          key={type.id}
                          type="button"
                          className={`demo-type-btn type-${type.id}`}
                          aria-pressed={draftType === type.id}
                          onClick={() => setDraftType(type.id)}
                        >
                          <span className="demo-type-icon" aria-hidden="true" />
                          {type.label}
                        </button>
                      ))}
                    </div>

                    <label className="sr-only" htmlFor="demo-note-text">
                      What should change?
                    </label>
                    <textarea
                      id="demo-note-text"
                      ref={textareaRef}
                      className="demo-textarea"
                      placeholder="Tell the studio what you want — in your own words."
                      value={draftText}
                      onChange={(event) => setDraftText(event.target.value)}
                      onKeyDown={(event) => {
                        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') addNote()
                        if (event.key === 'Escape') closeComposer()
                      }}
                    />

                    <div className="demo-composer-foot">
                      <span className="demo-context">
                        <b>Auto-captured with this note</b>
                        page / · 1440×900 · selector · element context
                      </span>
                      <div className="demo-composer-actions">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={closeComposer}>
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={!draftText.trim()}
                          onClick={addNote}
                        >
                          Pin note
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="demo-browser-toolbar">
              <button
                type="button"
                className="demo-mode-btn"
                aria-pressed={picking}
                onClick={() => {
                  setPicking((value) => !value)
                  if (picking) closeComposer()
                }}
              >
                <i aria-hidden="true" />
                {picking ? 'Comment mode on' : 'Comment mode off'}
              </button>
              <span className="demo-toolbar-meta">
                <b>
                  <i aria-hidden="true" />
                  {notes.length} {notes.length === 1 ? 'note' : 'notes'}
                </b>
                {draftCount > 0 ? <span>· {draftCount} draft</span> : null}
              </span>
            </div>
          </div>

          <aside className="demo-panel" aria-label="Studio inbox preview">
            <div className="demo-panel-head">
              <div>
                <span className="demo-panel-overline">Studio view</span>
                <h3>Inbox</h3>
              </div>
              <span className="demo-demo-tag">
                <i aria-hidden="true" />
                Demo data
              </span>
            </div>

            <div className="demo-tabs" role="tablist" aria-label="Studio preview">
              <button
                type="button"
                role="tab"
                id="demo-tab-inbox"
                aria-selected={panelTab === 'inbox'}
                aria-controls="demo-panel-inbox"
                className="demo-tab"
                onClick={() => setPanelTab('inbox')}
              >
                Inbox
                <span className="demo-tab-count">{notes.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                id="demo-tab-agent"
                aria-selected={panelTab === 'agent'}
                aria-controls="demo-panel-agent"
                className="demo-tab"
                onClick={() => setPanelTab('agent')}
              >
                <FileCode2 size={13} aria-hidden="true" />
                Agent handoff
              </button>
            </div>

            <div className="demo-panel-body">
              {panelTab === 'inbox' ? (
                <div
                  id="demo-panel-inbox"
                  role="tabpanel"
                  aria-labelledby="demo-tab-inbox"
                >
                  {notes.length === 0 ? (
                    <div className="inbox-empty">
                      <div className="inbox-empty-art" aria-hidden="true">
                        <Inbox size={32} strokeWidth={1.7} />
                      </div>
                      <h4>Your studio inbox is quiet.</h4>
                      <p>
                        Click any element on the site, write a note, and pin it. Drafts wait here
                        until you hit send.
                      </p>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={runSample}>
                        <Sparkles size={14} aria-hidden="true" />
                        Run a sample review
                      </button>
                      <span className="inbox-empty-hint">
                        <MousePointer2 size={12} aria-hidden="true" />
                        Comment mode is on
                      </span>
                    </div>
                  ) : (
                    <>
                      {delivered && sentCount > 0 ? (
                        <div className="delivery-receipt">
                          <span className="delivery-receipt-icon" aria-hidden="true">
                            <Check size={14} strokeWidth={2.4} />
                          </span>
                          <div>
                            <b>
                              {sentCount} {sentCount === 1 ? 'note' : 'notes'} delivered
                            </b>
                            <span>Email · Slack #client-review · Google Chat</span>
                          </div>
                        </div>
                      ) : null}

                      <div className="inbox-list">
                        {notes.map((note, index) => {
                          const target = TARGETS[note.targetId]
                          return (
                            <article
                              key={note.id}
                              className={`note-card ${
                                note.status === 'resolved' ? 'note-card-resolved' : ''
                              }`}
                            >
                              <div className="note-card-top">
                                <span className="note-target" title={target.selector}>
                                  <span
                                    className={`note-pin note-pin-${note.status}`}
                                    aria-hidden="true"
                                  >
                                    {index + 1}
                                  </span>
                                  {target.selector}
                                </span>
                                <span className={`note-status note-status-${note.status}`}>
                                  {STATUS_LABEL[note.status]}
                                </span>
                              </div>
                              <div className="note-type-line">
                                <i aria-hidden="true" />
                                {TYPE_LABEL[note.type]}
                              </div>
                              <p className="note-text">{note.text}</p>
                              <div className="note-meta">
                                <span>page /</span>
                                <span>1440×900</span>
                                <span>selector + element</span>
                              </div>
                              {note.status !== 'draft' ? (
                                <button
                                  type="button"
                                  className={`note-resolve-btn ${
                                    note.status === 'resolved' ? 'is-resolved' : ''
                                  }`}
                                  onClick={() => toggleStatus(note.id)}
                                >
                                  {note.status === 'resolved' ? (
                                    <>
                                      <Undo2 size={12} aria-hidden="true" />
                                      Reopen note
                                    </>
                                  ) : (
                                    <>
                                      <Check size={12} aria-hidden="true" />
                                      Mark resolved
                                    </>
                                  )}
                                </button>
                              ) : null}
                            </article>
                          )
                        })}
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <div
                  id="demo-panel-agent"
                  role="tabpanel"
                  aria-labelledby="demo-tab-agent"
                >
                  {sentCount === 0 ? (
                    <div className="demo-agent-empty">
                      <div className="inbox-empty-art" aria-hidden="true">
                        <FileCode2 size={30} strokeWidth={1.7} />
                      </div>
                      <h4>Send a note first.</h4>
                      <p>
                        The fix packet builds itself from the pinned element, your client’s words
                        and the page context. No extra prompting.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="packet-head">
                        <span>fix-packet.md · {sentCount} notes</span>
                        <button type="button" className="packet-copy-btn" onClick={copyPacket}>
                          {copied === 'copied' ? (
                            <Check size={12} aria-hidden="true" />
                          ) : (
                            <Copy size={12} aria-hidden="true" />
                          )}
                          {copied === 'copied'
                            ? 'Copied'
                            : copied === 'failed'
                              ? 'Select text'
                              : 'Copy packet'}
                        </button>
                      </div>
                      <pre className="packet-code" tabIndex={0} aria-label="Generated fix packet">
                        <span className="p-c"># Pinloom fix packet</span>
                        {'\n\n'}
                        <span className="p-k">project:</span> Marlow &amp; Moss{'\n'}
                        <span className="p-k">page:</span> /{'\n'}
                        <span className="p-k">viewport:</span> 1440 × 900{'\n'}
                        <span className="p-k">notes:</span> {sentCount}
                        {'\n\n'}
                        {sentEntries.map(({ note, index }) => {
                          const target = TARGETS[note.targetId]
                          return (
                            <span key={note.id}>
                              <span className="p-h">
                                ## {index}. {target.name} — {TYPE_LABEL[note.type]}
                              </span>
                              {'\n'}
                              <span className="p-k">- selector:</span> {target.selector}
                              {'\n'}
                              <span className="p-k">- element:</span> {target.tag}
                              {'\n'}
                              <span className="p-k">- status:</span>{' '}
                              {STATUS_LABEL[note.status].toLowerCase()}
                              {'\n'}
                              <span className="p-k">- client note:</span>{' '}
                              <span className="p-v">&quot;{note.text}&quot;</span>
                              {'\n\n'}
                            </span>
                          )
                        })}
                        <span className="p-c">
                          # Ask your agent: fix these notes. Keep everything else unchanged.
                        </span>
                      </pre>
                      <p className="packet-note">
                        Works in Claude Code, Codex, Cursor, or any MCP client. Pinloom never runs
                        your agent for you.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="demo-panel-foot">
              {draftCount > 0 ? (
                <>
                  <button
                    type="button"
                    className="btn btn-primary demo-send-btn"
                    onClick={sendNotes}
                  >
                    <Send size={15} aria-hidden="true" />
                    Send {draftCount} {draftCount === 1 ? 'note' : 'notes'} to studio
                  </button>
                  <p className="demo-foot-caption">
                    One message to email, Slack and Google Chat. Not three pings per note.
                  </p>
                </>
              ) : sentCount > 0 ? (
                <>
                  <div className="demo-toolbar-meta" style={{ justifyContent: 'center' }}>
                    <b>
                      <CheckCheck size={14} aria-hidden="true" />
                      {sentCount === 1 ? '1 note' : `${sentCount} notes`} in the loop
                    </b>
                  </div>
                  <p className="demo-foot-caption">
                    Resolve a note above, or open Agent handoff to see the fix packet.
                  </p>
                </>
              ) : (
                <p className="demo-foot-caption" style={{ marginTop: 0 }}>
                  Nothing is sent until you press send. This demo never leaves your browser.
                </p>
              )}
            </div>
          </aside>
        </div>

        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </div>
    </section>
  )
}
