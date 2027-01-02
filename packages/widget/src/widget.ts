import { button, clear, h, icon, mascotSvg, safeColor, setText } from './dom'
import type { Child } from './dom'
import { CSS } from './styles'
import { buildSelector, pickTarget, snapshotTarget } from './selector'
import { fetchReview, newRoundKey, pageUrl, requestScreenshot, sendNotes, sortNotesNewestFirst, writeReviewerName } from './api'
import type { DraftNote, NoteType, PublicNote, ReviewInfo, SendPayload, TargetSnapshot } from './types'
import { NOTE_TYPES, TYPE_LABEL } from './types'

type Mode = 'closed' | 'panel' | 'inspect' | 'composer' | 'tray'

export interface WidgetInit {
  apiBase: string
  token: string
  password?: string
  review: ReviewInfo
  notes: PublicNote[]
  reviewerName: string
}

interface Ui {
  root: HTMLDivElement
  launcher: HTMLButtonElement
  launcherCount: HTMLSpanElement
  backdrop: HTMLDivElement
  layer: HTMLDivElement
  box: HTMLDivElement
  tag: HTMLDivElement
  hint: HTMLDivElement
  hintClose: HTMLButtonElement
  draftbar: HTMLDivElement
  draftbarText: HTMLSpanElement
  draftbarBtn: HTMLButtonElement
  panel: HTMLElement
  panelProject: HTMLSpanElement
  panelTitle: HTMLHeadingElement
  panelDone: HTMLButtonElement
  banner: HTMLDivElement
  noteCount: HTMLSpanElement
  notesList: HTMLDivElement
  empty: HTMLDivElement
  draftsBtn: HTMLButtonElement
  addBtn: HTMLButtonElement
  tray: HTMLElement
  trayTitle: HTMLHeadingElement
  traySub: HTMLParagraphElement
  trayList: HTMLDivElement
  nameWrap: HTMLDivElement
  nameInput: HTMLInputElement
  trayError: HTMLDivElement
  addMoreBtn: HTMLButtonElement
  sendBtn: HTMLButtonElement
  backBtn: HTMLButtonElement
  composer: HTMLElement
  composerSel: HTMLElement
  composerTypes: HTMLButtonElement[]
  textarea: HTMLTextAreaElement
  shotWrap: HTMLLabelElement
  shotInput: HTMLInputElement
  pinBtn: HTMLButtonElement
  cancelBtn: HTMLButtonElement
  composerClose: HTMLButtonElement
  live: HTMLDivElement
}

const MAX_DRAFTS = 50

function plural(n: number, word: string): string {
  return n + ' ' + word + (n === 1 ? '' : 's')
}

export const HOST_STYLE = [
  'all: initial !important',
  'display: block !important',
  'position: fixed !important',
  'inset: 0 !important',
  'width: 100% !important',
  'height: 100% !important',
  'max-width: none !important',
  'max-height: none !important',
  'margin: 0 !important',
  'padding: 0 !important',
  'border: 0 !important',
  'background: transparent !important',
  'overflow: visible !important',
  'pointer-events: none !important',
  'visibility: visible !important',
  'opacity: 1 !important',
  'transform: none !important',
  'filter: none !important',
  'z-index: 2147483647 !important',
].join(';')

export class Widget {
  private readonly host: HTMLElement
  private readonly shadow: ShadowRoot
  private readonly apiBase: string
  private readonly token: string
  private readonly password: string
  private readonly ui: Ui
  private review: ReviewInfo
  private notes: PublicNote[]
  private reviewerName: string

  private mode: Mode = 'closed'
  private drafts: DraftNote[] = []
  private optimistic: PublicNote[] = []
  private roundKey = ''
  private selected: TargetSnapshot | null = null
  private composerType: NoteType = 'change'
  private screenshotsEnabled = false
  private attachScreenshot = true
  private capturing = false
  private sending = false
  private banner = 0
  private trayError = ''
  private destroyed = false

  private globalOn = false
  private inspectOn = false
  private inspectCleanup: Array<() => void> = []
  private hoverEl: Element | null = null
  private raf = 0
  private liveTimer = 0

  constructor(init: WidgetInit) {
    this.apiBase = init.apiBase
    this.token = init.token
    this.password = init.password || ''
    this.review = init.review
    this.notes = init.notes
    this.reviewerName = init.reviewerName
    this.screenshotsEnabled = init.review.features?.screenshots === true

    this.ui = this.buildUi()

    const host = document.createElement('pinloom-widget')
    host.setAttribute('data-pinloom-widget', '')
    host.style.cssText = HOST_STYLE
    const shadow = host.attachShadow({ mode: 'open' })
    const style = document.createElement('style')
    style.textContent = CSS
    shadow.append(style, this.ui.root)

    this.host = host
    this.shadow = shadow

    document.documentElement.appendChild(host)
    this.bind()
    this.applyReview()
    this.sync()
  }

  // ---------------------------------------------------------------------------
  // DOM
  // ---------------------------------------------------------------------------

  private buildUi(): Ui {
    const launcherCount = h('span', { cls: 'pl-count', attrs: { 'aria-hidden': 'true', hidden: true } })
    const launcher = button('pl-launcher', { 'aria-haspopup': 'dialog', 'aria-expanded': 'false', 'aria-label': 'Leave feedback' }, [
      h('span', { cls: 'pl-launcher-ico' }, [mascotSvg(28)]),
      h('span', { cls: 'pl-launcher-label', text: 'Leave feedback' }),
      launcherCount,
    ])

    const backdrop = h('div', { cls: 'pl-backdrop', attrs: { hidden: true } })

    const box = h('div', { cls: 'pl-box' })
    const tag = h('div', { cls: 'pl-tag' })
    const layer = h('div', { cls: 'pl-layer', attrs: { 'aria-hidden': 'true', hidden: true } }, [box, tag])

    const hintClose = button('pl-hintx', { 'aria-label': 'Cancel comment mode' }, [icon('x', 14)])
    const hint = h('div', { cls: 'pl-hint', attrs: { hidden: true } }, [
      h('span', { cls: 'pl-pulse', attrs: { 'aria-hidden': 'true' } }),
      h('span', { cls: 'pl-hint-desk', text: 'Click an element to comment' }),
      h('span', { cls: 'pl-hint-touch', text: 'Tap an element to comment' }),
      h('span', { cls: 'pl-kbd pl-hint-kbd', text: 'Esc' }),
      hintClose,
    ])

    const draftbarText = h('span', { cls: 'pl-draftbar-text' })
    const draftbarBtn = button('pl-btn pl-btn-dark pl-btn-xs', null, [h('span', { text: 'Review & send' }), icon('arrowRight', 13)])
    const draftbar = h('div', { cls: 'pl-draftbar', attrs: { hidden: true } }, [draftbarText, draftbarBtn])

    // Panel
    const panelDone = button('pl-btn pl-btn-sm', null, ['Done'])
    const panelProject = h('span', { cls: 'pl-project' })
    const panelTitle = h('h2', { cls: 'pl-title', attrs: { id: 'pl-panel-title' } })
    const panelHead = h('header', { cls: 'pl-head' }, [
      h('div', { cls: 'pl-top' }, [
        h('span', { cls: 'pl-brand' }, [h('span', { cls: 'pl-brandmark' }, [mascotSvg(24)]), 'Pinloom']),
        panelDone,
      ]),
      panelProject,
      panelTitle,
      h('p', { cls: 'pl-sub', text: 'Click anything on the page and tell us what to change.' }),
    ])
    const banner = h('div')
    const noteCount = h('span', { cls: 'pl-mini' })
    const notesList = h('div', { cls: 'pl-notes' })
    const empty = h('div', { cls: 'pl-empty' }, [
      h('strong', { text: 'No notes yet' }),
      h('span', { text: 'Use Add feedback and click any element on this page to pin your first note.' }),
    ])
    const panelBody = h('div', { cls: 'pl-body' }, [
      banner,
      h('div', { cls: 'pl-sectionrow' }, [h('h3', { cls: 'pl-kicker', text: 'Your notes' }), noteCount]),
      notesList,
      empty,
    ])
    const draftsBtn = button('pl-btn pl-btn-ghost pl-full', null)
    const addBtn = button('pl-btn pl-btn-primary pl-full', null, [h('span', { text: 'Add feedback' }), icon('plus', 17)])
    const panel = h(
      'section',
      { cls: 'pl-panel', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pl-panel-title', tabindex: '-1', hidden: true } },
      [panelHead, panelBody, h('footer', { cls: 'pl-foot' }, [draftsBtn, addBtn])],
    )

    // Tray
    const trayTitle = h('h2', { cls: 'pl-sheet-title', attrs: { id: 'pl-tray-title' } })
    const traySub = h('p', { cls: 'pl-sheet-sub' })
    const backBtn = button('pl-iconbtn', { 'aria-label': 'Back to notes' }, [icon('arrowLeft', 16)])
    const trayList = h('div', { cls: 'pl-drafts' })
    const nameInput = h('input', {
      cls: 'pl-input',
      attrs: {
        type: 'text',
        maxlength: '80',
        placeholder: 'Your name (optional)',
        'aria-label': 'Your name (optional)',
        autocomplete: 'name',
        spellcheck: 'false',
      },
    })
    const nameWrap = h('div', { cls: 'pl-namewrap' }, [nameInput])
    const trayError = h('div', { cls: 'pl-error', attrs: { role: 'alert', hidden: true } })
    const addMoreBtn = button('pl-btn pl-btn-ghost', null, [icon('plus', 15), h('span', { text: 'Add another' })])
    const sendBtn = button('pl-btn pl-btn-primary pl-grow', null)
    const tray = h(
      'section',
      { cls: 'pl-sheet pl-tray', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pl-tray-title', tabindex: '-1', hidden: true } },
      [
        h('header', { cls: 'pl-sheet-head' }, [h('div', null, [trayTitle, traySub]), backBtn]),
        h('div', { cls: 'pl-sheet-body' }, [trayList, nameWrap, trayError]),
        h('footer', { cls: 'pl-sheet-foot' }, [addMoreBtn, sendBtn]),
      ],
    )

    // Composer
    const composerSel = h('code', { cls: 'pl-sel pl-composer-sel' })
    const composerClose = button('pl-iconbtn', { 'aria-label': 'Cancel note' }, [icon('x', 16)])
    const typeRow = h('div', { cls: 'pl-types', attrs: { role: 'group', 'aria-label': 'Feedback type' } })
    const composerTypes: HTMLButtonElement[] = NOTE_TYPES.map((type) => {
      const btn = button('pl-chip pl-t-' + type, { 'aria-pressed': 'false', 'data-type': type }, [
        h('i', { cls: 'pl-dot', attrs: { 'aria-hidden': 'true' } }),
        h('span', { text: TYPE_LABEL[type] }),
      ])
      typeRow.append(btn)
      return btn
    })
    const textarea = h('textarea', {
      cls: 'pl-textarea',
      attrs: { placeholder: 'What should change?', rows: '3', maxlength: '2000', 'aria-label': 'What should change?' },
    })
    const shotInput = h('input', { attrs: { type: 'checkbox', checked: true, 'aria-label': 'Attach a screenshot to this note' } })
    const shotWrap = h('label', { cls: 'pl-shot', attrs: { hidden: true } }, [shotInput, h('span', { text: 'Screenshot' })])
    const cancelBtn = button('pl-btn pl-btn-ghost', null, ['Cancel'])
    const pinBtn = button('pl-btn pl-btn-primary pl-grow', { disabled: true }, [icon('crosshair', 16), h('span', { text: 'Pin note' })])
    const composer = h(
      'section',
      { cls: 'pl-sheet pl-composer', attrs: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'pl-composer-title', tabindex: '-1', hidden: true } },
      [
        h('header', { cls: 'pl-sheet-head' }, [
          h('div', null, [h('h2', { cls: 'pl-sheet-title', attrs: { id: 'pl-composer-title' }, text: 'Pin a note' }), composerSel]),
          composerClose,
        ]),
        h('div', { cls: 'pl-sheet-body' }, [typeRow, textarea, shotWrap]),
        h('footer', { cls: 'pl-sheet-foot' }, [cancelBtn, pinBtn]),
      ],
    )

    const live = h('div', { cls: 'pl-sr', attrs: { role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' } })

    const root = h('div', { cls: 'pl' }, [backdrop, layer, launcher, panel, tray, composer, hint, draftbar, live])

    return {
      root,
      launcher,
      launcherCount,
      backdrop,
      layer,
      box,
      tag,
      hint,
      hintClose,
      draftbar,
      draftbarText,
      draftbarBtn,
      panel,
      panelProject,
      panelTitle,
      panelDone,
      banner,
      noteCount,
      notesList,
      empty,
      draftsBtn,
      addBtn,
      tray,
      trayTitle,
      traySub,
      trayList,
      nameWrap,
      nameInput,
      trayError,
      addMoreBtn,
      sendBtn,
      backBtn,
      composer,
      composerSel,
      composerTypes,
      textarea,
      shotWrap,
      shotInput,
      pinBtn,
      cancelBtn,
      composerClose,
      live,
    }
  }

  private bind(): void {
    const ui = this.ui

    ui.launcher.addEventListener('click', () => this.openPanel())
    ui.panelDone.addEventListener('click', () => this.hide())
    ui.backdrop.addEventListener('click', () => this.onBackdrop())
    ui.addBtn.addEventListener('click', () => this.startInspect())
    ui.draftsBtn.addEventListener('click', () => this.openTray())
    ui.hintClose.addEventListener('click', () => this.exitInspectToPanel())
    ui.draftbarBtn.addEventListener('click', () => this.openTray())

    ui.backBtn.addEventListener('click', () => this.backToPanel())
    ui.addMoreBtn.addEventListener('click', () => this.startInspect())
    ui.sendBtn.addEventListener('click', () => {
      if (this.drafts.length === 0) this.startInspect()
      else void this.send()
    })
    ui.nameInput.addEventListener('input', () => {
      this.reviewerName = ui.nameInput.value.slice(0, 80)
      writeReviewerName(this.reviewerName)
    })

    ui.cancelBtn.addEventListener('click', () => this.cancelComposer())
    ui.composerClose.addEventListener('click', () => this.cancelComposer())
    ui.pinBtn.addEventListener('click', () => void this.pinNote())
    ui.shotInput.addEventListener('change', () => {
      this.attachScreenshot = ui.shotInput.checked
    })
    ui.textarea.addEventListener('input', () => {
      ui.pinBtn.disabled = !ui.textarea.value.trim()
    })
    ui.textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        this.pinNote()
      }
    })
    for (const btn of ui.composerTypes) {
      btn.addEventListener('click', () => {
        const type = btn.getAttribute('data-type')
        if (type && (NOTE_TYPES as readonly string[]).indexOf(type) !== -1) {
          this.composerType = type as NoteType
          this.renderTypes()
        }
      })
    }
  }

  // ---------------------------------------------------------------------------
  // State transitions
  // ---------------------------------------------------------------------------

  private sync(): void {
    const ui = this.ui
    const mode = this.mode
    ui.launcher.hidden = mode !== 'closed'
    ui.backdrop.hidden = !(mode === 'panel' || mode === 'tray' || mode === 'composer')
    ui.panel.hidden = mode !== 'panel'
    ui.tray.hidden = mode !== 'tray'
    ui.composer.hidden = mode !== 'composer'
    ui.hint.hidden = mode !== 'inspect'
    ui.draftbar.hidden = !(mode === 'inspect' && this.drafts.length > 0)
    ui.launcher.setAttribute('aria-expanded', mode === 'panel' ? 'true' : 'false')
    if (mode !== 'inspect') ui.layer.hidden = true
    this.setGlobal(mode !== 'closed')
    this.enableInspect(mode === 'inspect')
  }

  private openPanel(): void {
    this.banner = 0
    this.trayError = ''
    this.mode = 'panel'
    this.renderPanel()
    this.sync()
    this.focusEl(this.ui.panel)
  }

  private hide(): void {
    this.banner = 0
    this.trayError = ''
    this.mode = 'closed'
    this.sync()
    this.focusEl(this.ui.launcher)
  }

  private onBackdrop(): void {
    if (this.sending) return
    if (this.mode === 'composer') this.cancelComposer()
    else if (this.mode === 'tray') this.backToPanel()
    else if (this.mode === 'panel') this.hide()
  }

  private startInspect(): void {
    if (this.sending) return
    this.banner = 0
    this.trayError = ''
    this.selected = null
    this.mode = 'inspect'
    this.hideLayer()
    this.sync()
    this.blurActive()
    this.syncDraftbar()
  }

  private exitInspectToPanel(): void {
    this.banner = 0
    this.mode = 'panel'
    this.renderPanel()
    this.sync()
    this.focusEl(this.ui.panel)
  }

  private openComposer(snap: TargetSnapshot): void {
    this.selected = snap
    this.composerType = 'change'
    this.mode = 'composer'
    this.hoverEl = null
    this.ui.textarea.value = ''
    this.ui.pinBtn.disabled = true
    this.capturing = false
    this.ui.shotWrap.hidden = !this.screenshotsEnabled
    this.ui.shotInput.checked = this.attachScreenshot
    this.updatePinLabel()
    this.renderTypes()
    setText(this.ui.composerSel, snap.selector)
    this.ui.composerSel.setAttribute('title', snap.selector)
    this.sync()
    this.focusEl(this.ui.textarea)
  }

  private cancelComposer(): void {
    if (this.sending) return
    this.selected = null
    this.ui.textarea.value = ''
    this.startInspect()
  }

  private updatePinLabel(): void {
    const span = this.ui.pinBtn.querySelector('span')
    if (span) setText(span, this.capturing ? 'Capturing...' : 'Pin note')
  }

  private async pinNote(): Promise<void> {
    if (this.mode !== 'composer' || !this.selected || this.capturing) return
    const text = this.ui.textarea.value.trim().slice(0, 2000)
    if (!text) return
    if (this.drafts.length >= MAX_DRAFTS) {
      this.openTray()
      this.trayError = 'You can send up to ' + MAX_DRAFTS + ' notes at a time. Send these first, then add more.'
      this.renderTray()
      this.announce(this.trayError)
      return
    }
    const snap = this.selected
    let screenshotKey: string | undefined
    if (this.screenshotsEnabled && this.attachScreenshot) {
      this.capturing = true
      this.ui.pinBtn.disabled = true
      this.updatePinLabel()
      const uploaded = await requestScreenshot(this.apiBase, this.token, this.password)
      if (uploaded) screenshotKey = uploaded
      this.capturing = false
      this.ui.pinBtn.disabled = !this.ui.textarea.value.trim()
      this.updatePinLabel()
      if (this.destroyed || this.mode !== 'composer' || this.selected !== snap) return
    }
    const draft: DraftNote = {
      id: 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      type: this.composerType,
      text,
      createdAt: new Date().toISOString(),
      ...snap,
      ...(screenshotKey ? { screenshotKey } : {}),
    }
    this.drafts.push(draft)
    if (!this.roundKey) this.roundKey = newRoundKey()
    this.selected = null
    this.ui.textarea.value = ''
    this.ui.pinBtn.disabled = true
    this.openTray()
    if (this.screenshotsEnabled && this.attachScreenshot && !screenshotKey) {
      this.trayError = 'Screenshot was not available for that note. The note was added without one.'
      this.renderTray()
    }
    this.announce(plural(this.drafts.length, 'draft') + ' ready to send')
  }

  private openTray(): void {
    this.trayError = ''
    this.mode = 'tray'
    this.renderTray()
    this.sync()
    this.focusEl(this.ui.tray)
  }

  private backToPanel(): void {
    if (this.sending) return
    this.trayError = ''
    this.mode = 'panel'
    this.renderPanel()
    this.sync()
    this.focusEl(this.ui.panel)
  }

  private removeDraft(id: string): void {
    if (this.sending) return
    const index = this.drafts.findIndex((d) => d.id === id)
    if (index < 0) return
    this.drafts.splice(index, 1)
    this.trayError = ''
    if (this.drafts.length === 0) this.roundKey = ''
    this.renderTray()
    this.focusEl(this.ui.tray)
    this.announce(this.drafts.length ? plural(this.drafts.length, 'draft') + ' left' : 'Draft removed')
  }

  // ---------------------------------------------------------------------------
  // Rendering
  // ---------------------------------------------------------------------------

  private renderPanel(): void {
    const ui = this.ui
    const project = this.review.projectName || 'this project'
    const projectLabel = 'Feedback for ' + project
    setText(ui.panelProject, projectLabel)
    ui.panelProject.setAttribute('title', projectLabel)
    const client = (this.review.clientName || '').trim()
    setText(ui.panelTitle, client ? 'Hi ' + client : 'Hi there')
    ui.banner.hidden = this.banner === 0

    clear(ui.banner)
    if (this.banner > 0) {
      const count = this.banner
      ui.banner.append(
        h('div', { cls: 'pl-banner' }, [
          h('span', { cls: 'pl-banner-ico' }, [icon('check', 13)]),
          h('div', null, [
            h('strong', { text: 'Sent to ' + project }),
            h('span', { text: plural(count, 'note') + ' sent. Replies from the studio will show up here.' }),
          ]),
        ]),
      )
    }

    clear(ui.notesList)
    const notes = this.notes
    const count = notes.length
    setText(ui.noteCount, count ? plural(count, 'note') : '')
    ui.empty.hidden = count > 0
    ui.notesList.hidden = count === 0
    for (const note of notes) ui.notesList.append(this.noteCard(note))

    const draftCount = this.drafts.length
    ui.draftsBtn.hidden = draftCount === 0
    clear(ui.draftsBtn)
    if (draftCount > 0) {
      ui.draftsBtn.append(h('span', { text: 'Review ' + plural(draftCount, 'draft') }), icon('arrowRight', 14))
    }
    this.updateLauncher()
  }

  private noteCard(note: PublicNote): HTMLElement {
    const resolved = note.status === 'RESOLVED'
    const card = h('article', { cls: 'pl-note' })
    card.append(
      h('div', { cls: 'pl-note-top' }, [
        h('span', { cls: 'pl-type pl-t-' + note.type }, [h('i', { cls: 'pl-dot', attrs: { 'aria-hidden': 'true' } }), h('span', { text: TYPE_LABEL[note.type] })]),
        h('span', { cls: 'pl-status ' + (resolved ? 'pl-st-res' : 'pl-st-open') }, [
          h('i', { attrs: { 'aria-hidden': 'true' } }),
          h('span', { text: resolved ? 'Resolved' : 'Open' }),
        ]),
      ]),
    )
    if (note.text) card.append(h('p', { cls: 'pl-note-text', text: note.text }))
    if (note.selector) card.append(h('code', { cls: 'pl-sel', attrs: { title: note.selector }, text: note.selector }))
    const meta = this.noteMeta(note)
    if (meta) card.append(meta)
    for (const msg of note.messages) {
      if (msg.authorKind !== 'studio' || !msg.body) continue
      card.append(
        h('div', { cls: 'pl-reply' }, [
          h('span', { cls: 'pl-reply-who', text: msg.authorName ? 'Studio - ' + msg.authorName : 'Studio' }),
          h('p', { cls: 'pl-reply-text', text: msg.body }),
        ]),
      )
    }
    return card
  }

  private noteMeta(note: PublicNote): HTMLElement | null {
    const children: Child[] = []
    const vp = note.viewport
    if (vp && vp.width && vp.height) {
      children.push(h('span', { cls: 'pl-badge', text: vp.width + ' × ' + vp.height }))
    }
    if (note.url) {
      let path = ''
      try {
        path = new URL(note.url, location.href).pathname || '/'
      } catch {
        path = note.url.split(/[?#]/)[0] || ''
      }
      if (path) children.push(h('span', { cls: 'pl-path', attrs: { title: note.url }, text: path }))
    }
    return children.length ? h('div', { cls: 'pl-note-meta' }, children) : null
  }

  private renderTray(): void {
    const ui = this.ui
    const count = this.drafts.length
    ui.nameInput.value = this.reviewerName
    clear(ui.trayList)
    clear(ui.sendBtn)
    clear(ui.trayError)

    if (count === 0) {
      setText(ui.trayTitle, 'No drafts yet')
      setText(ui.traySub, 'Pin a note on the page to get started.')
      ui.trayList.append(h('div', { cls: 'pl-empty pl-empty-sm' }, [h('span', { text: 'Click any element on the page, then tell us what should change.' })]))
      ui.nameWrap.hidden = true
      ui.addMoreBtn.hidden = true
      ui.sendBtn.append(h('span', { text: 'Add feedback' }), icon('plus', 16))
      ui.sendBtn.disabled = false
      ui.trayError.hidden = true
      return
    }

    setText(ui.trayTitle, plural(count, 'note') + ' ready')
    setText(ui.traySub, 'Remove any you do not need, add your name if you like, then send.')
    ui.nameWrap.hidden = false
    ui.addMoreBtn.hidden = false
    ui.addMoreBtn.disabled = this.sending

    for (const draft of this.drafts) {
      const removeBtn = button('pl-remove', { 'aria-label': 'Remove draft note: ' + draft.text.slice(0, 48), disabled: this.sending }, [icon('trash', 14)])
      removeBtn.addEventListener('click', () => this.removeDraft(draft.id))
      ui.trayList.append(
        h('div', { cls: 'pl-draft' }, [
          h('div', { cls: 'pl-draft-top' }, [
            h('span', { cls: 'pl-type pl-t-' + draft.type }, [
              h('i', { cls: 'pl-dot', attrs: { 'aria-hidden': 'true' } }),
              h('span', { text: TYPE_LABEL[draft.type] }),
            ]),
            draft.screenshotKey ? h('span', { cls: 'pl-sel', text: 'Screenshot' }) : null,
            removeBtn,
          ]),
          h('p', { cls: 'pl-draft-text', text: draft.text }),
          h('code', { cls: 'pl-sel', attrs: { title: draft.selector }, text: draft.selector }),
        ]),
      )
    }

    if (this.sending) {
      ui.sendBtn.append(h('span', { text: 'Sending...' }))
      ui.sendBtn.disabled = true
    } else {
      ui.sendBtn.append(icon('send', 15), h('span', { text: 'Send ' + plural(count, 'note') }))
      ui.sendBtn.disabled = false
    }

    if (this.trayError) {
      ui.trayError.hidden = false
      ui.trayError.append(icon('alert', 15), h('span', { text: this.trayError }))
    } else {
      ui.trayError.hidden = true
    }
  }

  private renderTypes(): void {
    for (const btn of this.ui.composerTypes) {
      const on = btn.getAttribute('data-type') === this.composerType
      btn.setAttribute('aria-pressed', on ? 'true' : 'false')
      btn.classList.toggle('is-on', on)
    }
  }

  private syncDraftbar(): void {
    const count = this.drafts.length
    setText(this.ui.draftbarText, plural(count, 'draft'))
    this.ui.draftbar.hidden = !(this.mode === 'inspect' && count > 0)
  }

  private updateLauncher(): void {
    const ui = this.ui
    const count = this.notes.length
    ui.launcherCount.hidden = count === 0
    setText(ui.launcherCount, count > 99 ? '99+' : String(count))
    ui.launcher.setAttribute('aria-label', count ? 'Leave feedback, ' + plural(count, 'note') + ' so far' : 'Leave feedback')
  }

  private applyReview(): void {
    const color = safeColor(this.review.brandColor)
    this.ui.root.style.setProperty('--accent', color || '#E54D2E')
    this.updateLauncher()
  }

  private announce(message: string): void {
    if (!message) return
    if (this.liveTimer) window.clearTimeout(this.liveTimer)
    this.ui.live.textContent = ''
    this.liveTimer = window.setTimeout(() => {
      this.liveTimer = 0
      if (!this.destroyed) this.ui.live.textContent = message
    }, 40)
  }

  // ---------------------------------------------------------------------------
  // Send + refresh
  // ---------------------------------------------------------------------------

  private async send(): Promise<void> {
    if (this.sending || this.drafts.length === 0) return
    this.sending = true
    this.trayError = ''
    if (!this.roundKey) this.roundKey = newRoundKey()
    this.renderTray()

    const name = this.reviewerName.trim().slice(0, 80)
    const payload: SendPayload = {
      token: this.token,
      roundKey: this.roundKey,
      reviewer: name ? { name } : {},
      url: pageUrl(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
      userAgent: (navigator.userAgent || '').slice(0, 300),
      notes: this.drafts.map((d) => ({
        type: d.type,
        text: d.text,
        selector: d.selector,
        selectorQuality: d.selectorQuality,
        targetText: d.targetText,
        targetHtml: d.targetHtml,
        targetRect: d.rect,
        context: { tag: d.tag, rect: d.rect },
        ...(d.screenshotKey ? { screenshotKey: d.screenshotKey } : {}),
      })),
    }

    const result = await sendNotes(this.apiBase, payload, this.password)
    this.sending = false
    if (this.destroyed) return

    if (result.ok) {
      const count = this.drafts.length
      const baseOrdinal = this.notes.reduce((max, n) => Math.max(max, n.ordinal || 0), 0)
      const now = new Date().toISOString()
      const local: PublicNote[] = this.drafts.map((d, i) => ({
        id: (result.noteIds && result.noteIds[i]) || 'local-' + d.id,
        ordinal: baseOrdinal + i + 1,
        type: d.type,
        text: d.text,
        status: 'OPEN',
        selector: d.selector,
        url: payload.url,
        viewport: payload.viewport,
        createdAt: now,
        messages: [],
      }))
      this.optimistic = local
      this.notes = sortNotesNewestFirst(local.concat(this.notes))
      this.drafts = []
      this.roundKey = ''
      this.banner = count
      this.mode = 'panel'
      this.renderPanel()
      this.sync()
      this.focusEl(this.ui.panel)
      this.announce('Sent to ' + this.review.projectName)
      void this.refresh()
      return
    }

    this.trayError =
      result.error === 'limit'
        ? 'This project reached its note limit for this month. Your drafts are safe here. Ask the studio to raise the limit, then try again.'
        : result.error === 'invalid'
          ? 'This review link is no longer active. Your drafts are still here.'
          : 'Could not send right now. Your drafts are saved. Check your connection and try again.'
    if (this.mode === 'tray') {
      this.renderTray()
      this.focusEl(this.ui.tray)
    }
    this.announce(this.trayError)
  }

  private async refresh(): Promise<void> {
    const result = await fetchReview(this.apiBase, this.token, this.password)
    if (result.status !== 'ok' || this.destroyed) return
    const data = result.data
    const seen = new Set<string>()
    for (const n of data.notes) seen.add(n.id)
    this.optimistic = this.optimistic.filter((n) => !seen.has(n.id))
    this.review = data.review
    this.notes = sortNotesNewestFirst(this.optimistic.concat(data.notes))
    this.applyReview()
    if (this.mode === 'panel') this.renderPanel()
  }

  // ---------------------------------------------------------------------------
  // Inspect mode
  // ---------------------------------------------------------------------------

  private setGlobal(on: boolean): void {
    if (on === this.globalOn) return
    this.globalOn = on
    if (on) window.addEventListener('keydown', this.onKeyDown, true)
    else window.removeEventListener('keydown', this.onKeyDown, true)
  }

  private enableInspect(on: boolean): void {
    if (on === this.inspectOn) return
    this.inspectOn = on
    if (on) {
      const listen = (type: string, fn: EventListener, opts: AddEventListenerOptions): void => {
        window.addEventListener(type, fn, opts)
        this.inspectCleanup.push(() => window.removeEventListener(type, fn, opts))
      }
      listen('pointermove', this.onInspectMove as EventListener, { passive: true })
      listen('click', this.onInspectClick as EventListener, { capture: true })
      listen('auxclick', this.onInspectBlock as EventListener, { capture: true })
      listen('submit', this.onInspectBlock as EventListener, { capture: true })
      listen('scroll', this.onInspectScroll as EventListener, { capture: true, passive: true })
      listen('resize', this.onInspectScroll as EventListener, { passive: true })
      listen('blur', this.onInspectScroll as EventListener, { passive: true })
      const leave = (): void => this.clearHover()
      document.documentElement.addEventListener('mouseleave', leave)
      this.inspectCleanup.push(() => document.documentElement.removeEventListener('mouseleave', leave))
    } else {
      for (const off of this.inspectCleanup) {
        try {
          off()
        } catch {
          /* ignore */
        }
      }
      this.inspectCleanup = []
      this.clearHover()
    }
  }

  private isOurs(e: Event): boolean {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    return path.indexOf(this.host) !== -1 || path.indexOf(this.ui.root) !== -1
  }

  private eventElement(e: Event): Element | null {
    const path = typeof e.composedPath === 'function' ? e.composedPath() : []
    for (let i = 0; i < path.length; i++) {
      const node = path[i] as Node
      if (node && node.nodeType === 1) {
        const el = node as Element
        if (el === this.host || el === this.ui.root || this.ui.root.contains(el)) return null
        return el
      }
    }
    const target = e.target as Node | null
    return target && target.nodeType === 1 ? (target as Element) : null
  }

  private onInspectMove = (e: PointerEvent): void => {
    if (this.mode !== 'inspect') return
    if (e.pointerType === 'touch') return
    const el = this.eventElement(e)
    const target = el ? pickTarget(el) : null
    if (!target) {
      this.clearHover()
      return
    }
    if (target !== this.hoverEl) {
      this.hoverEl = target
      const selector = buildSelector(target).selector
      setText(this.ui.tag, selector)
      this.ui.tag.setAttribute('title', selector)
    }
    if (!this.raf) this.raf = window.requestAnimationFrame(this.drawHover)
  }

  private drawHover = (): void => {
    this.raf = 0
    const el = this.hoverEl
    if (this.mode !== 'inspect' || !el || !el.isConnected) {
      this.hideLayer()
      return
    }
    const rect = el.getBoundingClientRect()
    if (rect.width < 1 && rect.height < 1) {
      this.hideLayer()
      return
    }
    const ui = this.ui
    const x = rect.left
    const y = rect.top
    const w = Math.max(1, rect.width)
    const hgt = Math.max(1, rect.height)
    ui.layer.hidden = false
    ui.box.style.width = w + 'px'
    ui.box.style.height = hgt + 'px'
    ui.box.style.transform = 'translate(' + x + 'px,' + y + 'px)'
    const tagW = ui.tag.offsetWidth
    const tagH = ui.tag.offsetHeight
    const maxX = Math.max(6, window.innerWidth - tagW - 6)
    const tx = Math.min(Math.max(6, x), maxX)
    let ty = y - tagH - 7
    if (ty < 6) ty = y + hgt + 7
    if (ty + tagH > window.innerHeight - 6) ty = Math.max(6, y + 7)
    ui.tag.style.transform = 'translate(' + tx + 'px,' + ty + 'px)'
  }

  private hideLayer(): void {
    this.ui.layer.hidden = true
  }

  private clearHover(): void {
    this.hoverEl = null
    if (this.raf) {
      window.cancelAnimationFrame(this.raf)
      this.raf = 0
    }
    this.hideLayer()
  }

  private onInspectClick = (e: MouseEvent): void => {
    if (this.mode !== 'inspect') return
    if (this.isOurs(e)) return
    e.preventDefault()
    e.stopPropagation()
    e.stopImmediatePropagation()
    const el = this.eventElement(e)
    const target = pickTarget(el)
    if (!target) return
    let snap: TargetSnapshot
    try {
      snap = snapshotTarget(target)
    } catch {
      return
    }
    this.openComposer(snap)
  }

  private onInspectBlock = (e: Event): void => {
    if (this.mode !== 'inspect' || this.isOurs(e)) return
    e.preventDefault()
    e.stopPropagation()
    e.stopImmediatePropagation()
  }

  private onInspectScroll = (): void => {
    if (this.mode === 'inspect') this.clearHover()
  }

  // ---------------------------------------------------------------------------
  // Keyboard + focus
  // ---------------------------------------------------------------------------

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'Escape' || e.key === 'Esc') {
      if (this.mode === 'closed') return
      if (this.mode === 'tray' && this.sending) {
        e.preventDefault()
        return
      }
      e.preventDefault()
      e.stopPropagation()
      if (this.mode === 'inspect') this.exitInspectToPanel()
      else if (this.mode === 'composer') this.cancelComposer()
      else if (this.mode === 'tray') this.backToPanel()
      else this.hide()
    } else if (e.key === 'Tab') {
      this.trapTab(e)
    }
  }

  private trapTab(e: KeyboardEvent): void {
    let container: HTMLElement | null = null
    if (this.mode === 'panel') container = this.ui.panel
    else if (this.mode === 'tray') container = this.ui.tray
    else if (this.mode === 'composer') container = this.ui.composer
    if (!container) return
    const nodes = container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    )
    const list: HTMLElement[] = []
    for (const node of Array.from(nodes)) {
      if (!node.hidden && node.getClientRects().length > 0) list.push(node)
    }
    if (list.length === 0) {
      e.preventDefault()
      this.focusEl(container)
      return
    }
    const first = list[0]
    const last = list[list.length - 1]
    const active = this.shadow.activeElement as HTMLElement | null
    if (e.shiftKey) {
      if (!active || active === first || active === container || !container.contains(active)) {
        e.preventDefault()
        this.focusEl(last)
      }
    } else if (!active || active === last || active === container || !container.contains(active)) {
      e.preventDefault()
      this.focusEl(first)
    }
  }

  private focusEl(el: HTMLElement): void {
    try {
      el.focus({ preventScroll: true })
    } catch {
      try {
        el.focus()
      } catch {
        /* ignore */
      }
    }
  }

  private blurActive(): void {
    try {
      const active = this.shadow.activeElement as HTMLElement | null
      if (active && typeof active.blur === 'function') active.blur()
    } catch {
      /* ignore */
    }
  }

  // ---------------------------------------------------------------------------
  // Teardown
  // ---------------------------------------------------------------------------

  destroy(): void {
    if (this.destroyed) return
    this.destroyed = true
    if (this.liveTimer) window.clearTimeout(this.liveTimer)
    this.setGlobal(false)
    this.enableInspect(false)
    try {
      this.host.remove()
    } catch {
      /* ignore */
    }
  }
}
