import {
  ArrowUpRight,
  Check,
  Copy,
  FileCode2,
  Inbox,
  MousePointer2,
  RotateCcw,
  Send,
  X,
} from 'lucide-react'
import { Container } from './Container'
import {
  useEffect,
  useRef,
  useState,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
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
    name: 'Service card: Garden design',
    tag: '<article class="ds-service">',
  },
  'service-2': {
    selector: '.ds-service:nth-child(2)',
    name: 'Service card: Planting',
    tag: '<article class="ds-service">',
  },
  'service-3': {
    selector: '.ds-service:nth-child(3)',
    name: 'Service card: Garden care',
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
type NoteStatus = 'draft' | 'open' | 'resolved'
type PanelTab = 'inbox' | 'packet'
type DemoView = 'client' | 'studio'

type DemoNote = {
  id: string
  targetId: TargetId
  type: NoteType
  text: string
  status: NoteStatus
  author: string
}

type Pin = {
  id: string
  ordinal: number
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
  open: 'Open',
  resolved: 'Resolved',
}

const SAMPLE_NOTES: Array<DemoNote> = [
  {
    id: 'sample-title',
    targetId: 'hero-title',
    type: 'change',
    text: 'Could the headline feel warmer? Lead with the garden.',
    status: 'open',
    author: 'Maya',
  },
  {
    id: 'sample-cta',
    targetId: 'hero-cta',
    type: 'copy',
    text: 'Match the logo coral and say “Book a visit”.',
    status: 'open',
    author: 'Maya',
  },
]

let noteSequence = 0

function nextNoteId() {
  noteSequence += 1
  return `note-${noteSequence}`
}

function packageNoteLines(note: DemoNote, ordinal: number) {
  const target = TARGETS[note.targetId]
  return {
    heading: `## ${ordinal}. ${target.name} · ${TYPE_LABEL[note.type]}`,
    selector: target.selector,
    element: target.tag,
    status: STATUS_LABEL[note.status].toLowerCase(),
    text: note.text,
  }
}

function buildPacket(entries: Array<{ note: DemoNote; ordinal: number }>) {
  const lines = [
    '# Pinloom fix packet',
    '',
    'project: Marlow & Moss',
    'page: /',
    'viewport: 1440 x 900',
    `notes: ${entries.length}`,
    '',
  ]

  for (const { note, ordinal } of entries) {
    const parts = packageNoteLines(note, ordinal)
    lines.push(
      parts.heading,
      `- selector: ${parts.selector}`,
      `- element: ${parts.element}`,
      `- status: ${parts.status}`,
      `- client note: "${parts.text}"`,
      '',
    )
  }

  lines.push('# Ask your agent: fix these notes. Keep everything else unchanged.')
  return lines.join('\n')
}

type SiteTargetProps = {
  id: TargetId
  as?: ElementType
  className?: string
  picking: boolean
  active: boolean
  pins: Array<Pin>
  onPick: (id: TargetId, event: MouseEvent | KeyboardEvent) => void
  children: ReactNode
}

function SiteTarget({
  id,
  as: Tag = 'div',
  className = '',
  picking,
  active,
  pins,
  onPick,
  children,
}: SiteTargetProps) {
  const meta = TARGETS[id]

  return (
    <Tag
      data-pin-target={id}
      data-pin-label={meta.selector}
      className={`pl-target ${className} ${picking ? 'pl-pickable' : ''} ${active ? 'pl-active' : ''}`}
      role={picking ? 'button' : undefined}
      tabIndex={picking ? 0 : -1}
      aria-label={picking ? `Comment on ${meta.name}` : undefined}
      onClick={picking ? (event: MouseEvent) => onPick(id, event) : undefined}
      onKeyDown={
        picking
          ? (event: KeyboardEvent) => {
              if (event.key === 'Enter' || event.key === ' ') onPick(id, event)
            }
          : undefined
      }
    >
      {children}
      {pins.map((pin) => (
        <span key={pin.id} className={`pl-pin pl-pin-${pin.status}`} aria-hidden="true">
          {pin.ordinal}
        </span>
      ))}
    </Tag>
  )
}

export function InteractiveDemo() {
  const [notes, setNotes] = useState<Array<DemoNote>>(() => SAMPLE_NOTES.map((note) => ({ ...note })))
  const [picking, setPicking] = useState(true)
  const [composerFor, setComposerFor] = useState<TargetId | null>(null)
  const [draftType, setDraftType] = useState<NoteType>('change')
  const [draftText, setDraftText] = useState('')
  const [panelTab, setPanelTab] = useState<PanelTab>('inbox')
  const [view, setView] = useState<DemoView>('client')
  const [receipt, setReceipt] = useState<{ count: number; at: string } | null>(null)
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [announcement, setAnnouncement] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inboxTabRef = useRef<HTMLButtonElement>(null)
  const packetTabRef = useRef<HTMLButtonElement>(null)

  const draftEntries = notes
    .map((note, index) => ({ note, ordinal: index + 1 }))
    .filter(({ note }) => note.status === 'draft')
  const packetEntries = notes.map((note, index) => ({ note, ordinal: index + 1 }))
  const draftCount = draftEntries.length
  const packetCount = packetEntries.length
  const seedNotes = notes.filter((note) => note.author === 'Maya')
  const packet = buildPacket(packetEntries)
  const composerTarget = composerFor ? TARGETS[composerFor] : null

  const pinsByTarget = notes.reduce<Partial<Record<TargetId, Array<Pin>>>>((acc, note, index) => {
    const list = acc[note.targetId] ?? []
    list.push({ id: note.id, ordinal: index + 1, status: note.status })
    acc[note.targetId] = list
    return acc
  }, {})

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
  }

  function closeComposer() {
    setComposerFor(null)
    setDraftText('')
  }

  function togglePicking() {
    if (picking) closeComposer()
    setPicking(!picking)
    setAnnouncement(
      picking ? 'Comment mode off.' : 'Comment mode on. Click any element on the site to add a note.',
    )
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
      author: 'You',
    }
    setNotes((current) => [...current, note])
    setComposerFor(null)
    setDraftText('')
    setPanelTab('inbox')
    setView('studio')
    setAnnouncement(`Note pinned to ${TARGETS[note.targetId].name}. It is a draft in the demo inbox and already in the fix packet.`)
  }

  function sendNotes() {
    if (draftCount === 0) return
    const count = draftCount
    setNotes((current) =>
      current.map((note) => (note.status === 'draft' ? { ...note, status: 'open' } : note)),
    )
    setReceipt({
      count,
      at: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
    })
    setPanelTab('inbox')
    setView('studio')
    setAnnouncement(
      `${count} ${count === 1 ? 'note' : 'notes'} added to the demo inbox. Preview only, no email or chat message was sent.`,
    )
  }

  function resetDemo() {
    setNotes(SAMPLE_NOTES.map((note) => ({ ...note })))
    setComposerFor(null)
    setDraftText('')
    setDraftType('change')
    setPicking(true)
    setPanelTab('inbox')
    setView('client')
    setReceipt(null)
    setCopied('idle')
    setAnnouncement('Demo reset. Two sample notes are waiting in the studio inbox.')
  }

  function toggleStatus(noteId: string) {
    const ordinal = notes.findIndex((note) => note.id === noteId)
    const target = notes[ordinal]
    if (!target || target.status === 'draft') return
    const nextStatus: NoteStatus = target.status === 'resolved' ? 'open' : 'resolved'
    setNotes((current) =>
      current.map((note) =>
        note.id === noteId && note.status !== 'draft' ? { ...note, status: nextStatus } : note,
      ),
    )
    setAnnouncement(
      `Note ${ordinal + 1} ${nextStatus === 'resolved' ? 'marked resolved.' : 'reopened.'}`,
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

  function openTab(tab: PanelTab, ref?: RefObject<HTMLButtonElement | null>) {
    setPanelTab(tab)
    ref?.current?.focus()
  }

  function handleTabKeys(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') {
      return
    }
    event.preventDefault()
    const next: PanelTab =
      event.key === 'Home' ? 'inbox' : event.key === 'End' ? 'packet' : panelTab === 'inbox' ? 'packet' : 'inbox'
    openTab(next, next === 'inbox' ? inboxTabRef : packetTabRef)
  }

  return (
    <section id="demo" className="section demo-section" aria-labelledby="demo-title">
      <Container>
        <div className="demo-head">
          <div className="demo-head-copy">
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Interactive demo
            </p>
            <h2 id="demo-title" className="section-title">
              Try it yourself.
            </h2>
            <p className="section-lede">
              Click anything on the site and leave a note. Watch it land in the demo studio inbox
              and the fix packet update as you go. This is a preview: nothing is sent or emailed.
            </p>
          </div>
          <div className="demo-head-side">
            <span className="demo-hint-pill">
              <MousePointer2 size={13} aria-hidden="true" />
              Demo only. No email is sent.
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={resetDemo}>
              <RotateCcw size={14} aria-hidden="true" />
              Reset demo
            </button>
          </div>
        </div>

        <div className="demo-switch" role="group" aria-label="Demo view">
          <button
            type="button"
            aria-pressed={view === 'client'}
            aria-controls="demo-pane-client"
            onClick={() => setView('client')}
          >
            <MousePointer2 size={14} aria-hidden="true" />
            Client review
          </button>
          <button
            type="button"
            aria-pressed={view === 'studio'}
            aria-controls="demo-pane-studio"
            onClick={() => setView('studio')}
          >
            <Inbox size={14} aria-hidden="true" />
            Studio inbox
            {draftCount > 0 ? <span className="demo-switch-dot" aria-hidden="true" /> : null}
          </button>
        </div>

        <div className="demo-shell">
          <div
            className="demo-pane demo-pane-client"
            id="demo-pane-client"
            data-active={view === 'client'}
          >
            <div className="demo-pane-head">
              <span className="demo-role">
                <i aria-hidden="true" />
                Client review
              </span>
              <span className="demo-pane-sub">Marlow &amp; Moss · shared link</span>
            </div>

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
                      <SiteTarget
                        id="hero-eyebrow"
                        as="p"
                        className="ds-eyebrow"
                        picking={picking}
                        active={composerFor === 'hero-eyebrow'}
                        pins={pinsByTarget['hero-eyebrow'] ?? []}
                        onPick={handleTargetPick}
                      >
                        GARDEN DESIGN · EST. 2014
                      </SiteTarget>
                      <SiteTarget
                        id="hero-title"
                        as="h1"
                        className="ds-title"
                        picking={picking}
                        active={composerFor === 'hero-title'}
                        pins={pinsByTarget['hero-title'] ?? []}
                        onPick={handleTargetPick}
                      >
                        Gardens that feel like <em>somewhere.</em>
                      </SiteTarget>
                      <SiteTarget
                        id="hero-copy"
                        as="p"
                        className="ds-copy"
                        picking={picking}
                        active={composerFor === 'hero-copy'}
                        pins={pinsByTarget['hero-copy'] ?? []}
                        onPick={handleTargetPick}
                      >
                        Thoughtful landscapes for city homes and weekend places. We design, plant,
                        and tend the whole thing.
                      </SiteTarget>
                      <SiteTarget
                        id="hero-cta"
                        as="span"
                        className="ds-cta"
                        picking={picking}
                        active={composerFor === 'hero-cta'}
                        pins={pinsByTarget['hero-cta'] ?? []}
                        onPick={handleTargetPick}
                      >
                        Book a garden visit
                        <ArrowUpRight size={12} aria-hidden="true" />
                      </SiteTarget>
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
                    <SiteTarget
                      id="service-1"
                      as="article"
                      className="ds-service"
                      picking={picking}
                      active={composerFor === 'service-1'}
                      pins={pinsByTarget['service-1'] ?? []}
                      onPick={handleTargetPick}
                    >
                      <span className="ds-num">01 / DESIGN</span>
                      <h3>Garden design</h3>
                      <p>Planting plans, paths, lighting and everything in between.</p>
                    </SiteTarget>
                    <SiteTarget
                      id="service-2"
                      as="article"
                      className="ds-service"
                      picking={picking}
                      active={composerFor === 'service-2'}
                      pins={pinsByTarget['service-2'] ?? []}
                      onPick={handleTargetPick}
                    >
                      <span className="ds-num">02 / PLANTING</span>
                      <h3>Planting</h3>
                      <p>Right plant, right place, chosen for how you actually live outside.</p>
                    </SiteTarget>
                    <SiteTarget
                      id="service-3"
                      as="article"
                      className="ds-service"
                      picking={picking}
                      active={composerFor === 'service-3'}
                      pins={pinsByTarget['service-3'] ?? []}
                      onPick={handleTargetPick}
                    >
                      <span className="ds-num">03 / CARE</span>
                      <h3>Garden care</h3>
                      <p>Seasonal tending so the garden gets better every year.</p>
                    </SiteTarget>
                  </div>

                  <SiteTarget
                    id="testimonial"
                    as="blockquote"
                    className="ds-quote"
                    picking={picking}
                    active={composerFor === 'testimonial'}
                    pins={pinsByTarget['testimonial'] ?? []}
                    onPick={handleTargetPick}
                  >
                    “We asked for a garden. They gave us a room without a ceiling.”
                    <footer>Priya &amp; Tom, Bandra</footer>
                  </SiteTarget>
                </div>

                {composerFor && composerTarget ? (
                  <div className="demo-composer-wrap">
                    <div
                      className="demo-composer"
                      role="dialog"
                      aria-label={`New note on ${composerTarget.name}`}
                    >
                      <div className="demo-composer-head">
                        <span className="demo-composer-target" title={composerTarget.selector}>
                          <i aria-hidden="true" />
                          {composerTarget.selector}
                        </span>
                        <button
                          type="button"
                          className="demo-composer-close"
                          onClick={closeComposer}
                          aria-label="Close note"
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
                        rows={3}
                        placeholder="What should change? Say it in your own words."
                        value={draftText}
                        onChange={(event) => setDraftText(event.target.value)}
                        onKeyDown={(event) => {
                          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') addNote()
                          if (event.key === 'Escape') closeComposer()
                        }}
                      />

                      <div className="demo-composer-foot">
                        <span className="demo-context">Page, element, and screen size are saved with it.</span>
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
                  </div>
                ) : null}
              </div>

              <div className="demo-browser-foot">
                <button
                  type="button"
                  className="demo-mode-btn"
                  aria-pressed={picking}
                  onClick={togglePicking}
                >
                  <i aria-hidden="true" />
                  {picking ? 'Comment mode on' : 'Comment mode off'}
                </button>
                <span className="demo-browser-count">
                  {notes.length} {notes.length === 1 ? 'pin' : 'pins'} on this page
                </span>
              </div>
            </div>
          </div>

          <aside
            className="demo-pane demo-panel"
            id="demo-pane-studio"
            data-active={view === 'studio'}
            aria-label="Studio inbox preview"
          >
            <div className="demo-panel-head">
              <div>
                <span className="demo-role demo-role-studio">
                  <i aria-hidden="true" />
                  Studio inbox
                </span>
                <h3>Marlow &amp; Moss</h3>
              </div>
              <span className="demo-demo-tag">Live preview</span>
            </div>

            <div className="demo-tabs" role="tablist" aria-label="Studio panel">
              <button
                ref={inboxTabRef}
                type="button"
                role="tab"
                id="demo-tab-inbox"
                aria-selected={panelTab === 'inbox'}
                aria-controls="demo-panel-inbox"
                tabIndex={panelTab === 'inbox' ? 0 : -1}
                className="demo-tab"
                onClick={() => setPanelTab('inbox')}
                onKeyDown={handleTabKeys}
              >
                Inbox
                <span className="demo-tab-count">{notes.length}</span>
              </button>
              <button
                ref={packetTabRef}
                type="button"
                role="tab"
                id="demo-tab-packet"
                aria-selected={panelTab === 'packet'}
                aria-controls="demo-panel-packet"
                tabIndex={panelTab === 'packet' ? 0 : -1}
                className="demo-tab"
                onClick={() => setPanelTab('packet')}
                onKeyDown={handleTabKeys}
              >
                <FileCode2 size={13} aria-hidden="true" />
                Fix packet
              </button>
            </div>

            <div className="demo-panel-body">
              {panelTab === 'inbox' ? (
                <div
                  id="demo-panel-inbox"
                  role="tabpanel"
                  aria-labelledby="demo-tab-inbox"
                  className="demo-panel-pane"
                >
                  {receipt ? (
                    <div className="demo-receipt" role="status">
                      <div className="demo-receipt-head">
                        <span className="demo-receipt-check" aria-hidden="true">
                          <Check size={15} strokeWidth={2.6} />
                        </span>
                        <div>
                          <b>
                            {receipt.count} {receipt.count === 1 ? 'note' : 'notes'} added to the demo inbox
                          </b>
                          <span>Preview only, {receipt.at}. No email or chat message was sent.</span>
                        </div>
                      </div>
                      <p className="demo-receipt-real">In the real app, one tidy summary goes to each connected tool:</p>
                      <ul className="demo-receipt-channels" aria-label="Channels in the real app">
                        <li>
                          <img src="/integrations/email.svg" alt="" width={15} height={15} />
                          Email
                          <Check size={12} aria-hidden="true" />
                        </li>
                        <li>
                          <img src="/integrations/slack.svg" alt="" width={15} height={15} />
                          Slack
                          <Check size={12} aria-hidden="true" />
                        </li>
                        <li>
                          <img src="/integrations/google-chat.svg" alt="" width={15} height={15} />
                          Google Chat
                          <Check size={12} aria-hidden="true" />
                        </li>
                      </ul>
                    </div>
                  ) : seedNotes.length > 0 ? (
                    <div className="demo-brief">
                      <span className="demo-brief-icon" aria-hidden="true">
                        <Inbox size={14} />
                      </span>
                      <p>
                        <b>Maya left {seedNotes.length} notes</b> from the review link. Add your own
                        with comment mode.
                      </p>
                    </div>
                  ) : null}

                  <div className="dc-list">
                    {notes.map((note, index) => {
                      const ordinal = index + 1
                      const target = TARGETS[note.targetId]
                      return (
                        <article
                          key={note.id}
                          className={`dc-card dc-card-${note.status}`}
                        >
                          <div className="dc-card-top">
                            <span className="dc-target" title={target.selector}>
                              <span className={`dc-pin dc-pin-${note.status}`} aria-hidden="true">
                                {ordinal}
                              </span>
                              <code>{target.selector}</code>
                            </span>
                            <span className={`dc-status dc-status-${note.status}`}>
                              {STATUS_LABEL[note.status]}
                            </span>
                          </div>
                          <p className="dc-text">{note.text}</p>
                          <div className="dc-meta">
                            <span className={`dc-type dc-type-${note.type}`}>
                              <i aria-hidden="true" />
                              {TYPE_LABEL[note.type]}
                            </span>
                            <span>
                              {note.author} · page / · 1440 × 900
                            </span>
                          </div>
                          {note.status === 'draft' ? (
                            <p className="dc-draft-hint">Draft. Add it to the demo inbox to see how it lands.</p>
                          ) : (
                            <button
                              type="button"
                              className={`dc-resolve ${note.status === 'resolved' ? 'is-resolved' : ''}`}
                              onClick={() => toggleStatus(note.id)}
                              aria-label={
                                note.status === 'resolved'
                                  ? `Reopen note ${ordinal}`
                                  : `Mark note ${ordinal} resolved`
                              }
                            >
                              {note.status === 'resolved' ? (
                                <>
                                  <RotateCcw size={12} aria-hidden="true" />
                                  Reopen
                                </>
                              ) : (
                                <>
                                  <Check size={12} aria-hidden="true" />
                                  Mark resolved
                                </>
                              )}
                            </button>
                          )}
                        </article>
                      )
                    })}
                  </div>
                </div>
              ) : (
                <div
                  id="demo-panel-packet"
                  role="tabpanel"
                  aria-labelledby="demo-tab-packet"
                  className="demo-panel-pane"
                >
                  {packetCount === 0 ? (
                    <div className="demo-empty">
                      <div className="demo-empty-art" aria-hidden="true">
                        <FileCode2 size={26} strokeWidth={1.7} />
                      </div>
                      <h4>Add a note first.</h4>
                      <p>
                        The fix packet builds itself from every pinned element and your client’s
                        words.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="packet-head">
                        <span className="packet-file">
                          <FileCode2 size={13} aria-hidden="true" />
                          fix-packet.md
                        </span>
                        <button
                          type="button"
                          className={`packet-copy-btn ${copied === 'copied' ? 'is-copied' : ''}`}
                          onClick={copyPacket}
                        >
                          {copied === 'copied' ? (
                            <Check size={13} aria-hidden="true" />
                          ) : (
                            <Copy size={13} aria-hidden="true" />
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
                        <span className="p-k">viewport:</span> 1440 x 900{'\n'}
                        <span className="p-k">notes:</span> {packetCount}
                        {'\n\n'}
                        {packetEntries.map(({ note, ordinal }) => {
                          const parts = packageNoteLines(note, ordinal)
                          return (
                            <span key={note.id}>
                              <span className="p-h">{parts.heading}</span>
                              {'\n'}
                              <span className="p-k">- selector:</span> {parts.selector}
                              {'\n'}
                              <span className="p-k">- element:</span> {parts.element}
                              {'\n'}
                              <span className="p-k">- status:</span> {parts.status}
                              {'\n'}
                              <span className="p-k">- client note:</span>{' '}
                              <span className="p-v">&quot;{parts.text}&quot;</span>
                              {'\n\n'}
                            </span>
                          )
                        })}
                        <span className="p-c">
                          # Ask your agent: fix these notes. Keep everything else unchanged.
                        </span>
                      </pre>
                      <p className="packet-note">
                        Updates as you add notes. Paste into Claude Code, Codex, Cursor, or any
                        agent. Pinloom never runs your agent for you.
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="demo-panel-foot">
              {draftCount > 0 ? (
                <>
                  <button type="button" className="btn btn-primary demo-send-btn" onClick={sendNotes}>
                    <Send size={15} aria-hidden="true" />
                    Add {draftCount} {draftCount === 1 ? 'note' : 'notes'} to demo inbox
                  </button>
                  <p className="demo-foot-caption">
                    Preview only. No email, Slack, or Google Chat message is sent.
                  </p>
                </>
              ) : (
                <p className="demo-foot-caption">
                  {picking
                    ? 'Comment mode is on. Click any element on the site to add another note.'
                    : 'Turn on comment mode to add another note.'}
                </p>
              )}
            </div>
          </aside>
        </div>

        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>
      </Container>
    </section>
  )
}
