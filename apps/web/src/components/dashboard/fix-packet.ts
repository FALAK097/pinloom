import type { Note, NoteType } from '../../lib/dashboard-client'
import { formatDateTime, normalizeNoteType, notePin, viewportLabel } from './format'

const NOTE_TYPE_LABELS: Record<NoteType, string> = {
  change: 'Change',
  copy: 'Copy',
  bug: 'Bug',
  question: 'Question',
}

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
  lines.push(`- Type: ${NOTE_TYPE_LABELS[type]}`)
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
        `## Note ${index + 1}: ${NOTE_TYPE_LABELS[type]} (pin ${notePin(note)})`,
        '###',
      ),
    )
    lines.push('')
    lines.push('### What to do')
    lines.push(fixInstruction(type))
  })

  lines.push('')
  lines.push('---')
  lines.push('')
  lines.push('Reply with a short summary of what changed, the files you touched, and anything that needs a human check.')

  return lines.join('\n')
}
