export const NOTE_TYPES = ['change', 'copy', 'bug', 'question'] as const

export type NoteType = (typeof NOTE_TYPES)[number]

export const TYPE_LABEL: Record<NoteType, string> = {
  change: 'Change',
  copy: 'Copy',
  bug: 'Bug',
  question: 'Question',
}

export type SelectorQuality = 'stable' | 'semantic' | 'path' | 'fragile'

export interface TargetRect {
  x: number
  y: number
  width: number
  height: number
}

export interface TargetSnapshot {
  selector: string
  selectorQuality: SelectorQuality
  targetText: string
  targetHtml: string
  tag: string
  rect: TargetRect
}

export interface NoteMessage {
  authorKind: string
  authorName: string
  body: string
  createdAt: string
}

export interface PublicNote {
  id: string
  ordinal: number
  type: NoteType
  text: string
  status: 'OPEN' | 'RESOLVED'
  selector: string
  url?: string
  viewport?: { width?: number; height?: number } | null
  createdAt: string
  messages: NoteMessage[]
}

export interface ReviewInfo {
  projectName: string
  clientName: string
  brandColor: string
  badgeVisible: boolean
  features?: { screenshots?: boolean }
}

export interface ReviewData {
  review: ReviewInfo
  notes: PublicNote[]
}

export interface DraftNote extends TargetSnapshot {
  id: string
  type: NoteType
  text: string
  createdAt: string
  screenshotKey?: string
}

export interface SendPayload {
  token: string
  roundKey: string
  reviewer: { name?: string; email?: string }
  url: string
  viewport: { width: number; height: number }
  userAgent: string
  notes: Array<{
    type: NoteType
    text: string
    selector: string
    selectorQuality: SelectorQuality
    targetText: string
    targetHtml: string
    targetRect: TargetRect
    context: { tag: string; rect: TargetRect }
    screenshotKey?: string
  }>
}

export interface SendResult {
  ok: boolean
  status: number
  noteIds?: string[]
  roundId?: string
  error?: 'limit' | 'invalid' | 'server' | 'network'
}

export interface PinloomOptions {
  /** Review token. Falls back to the URL param, sessionStorage and window.PINLOOM_REVIEW_TOKEN. */
  token?: string
  /** API origin. Defaults to the origin that served widget.js, then production. */
  apiBase?: string
  /** Project public key from the script tag. Accepted for API symmetry; review auth uses token. */
  key?: string
}

export interface PinloomApi {
  init: (options?: PinloomOptions) => Promise<void>
  destroy: () => void
  version: string
}
