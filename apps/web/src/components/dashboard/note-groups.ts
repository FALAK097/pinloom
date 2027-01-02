import type { Note } from '../../lib/dashboard-client'

export type NotePageGroup = {
  key: string
  label: string
  notes: Note[]
}

export function notePageLabel(url: string | null | undefined): string {
  if (!url) return 'General / all pages'
  try {
    const parsed = new URL(url)
    const path = `${parsed.pathname || '/'}${parsed.search || ''}`
    return path === '/' ? parsed.hostname : path
  } catch {
    return url
  }
}

export function notePageKey(url: string | null | undefined): string {
  if (!url) return 'general'
  try {
    const parsed = new URL(url)
    return `${parsed.origin}${parsed.pathname}${parsed.search}`
  } catch {
    return url
  }
}

export function groupNotesByPage(notes: Note[]): NotePageGroup[] {
  const groups = new Map<string, NotePageGroup>()
  for (const note of notes) {
    const key = notePageKey(note.url)
    const existing = groups.get(key)
    if (existing) {
      existing.notes.push(note)
    } else {
      groups.set(key, { key, label: notePageLabel(note.url), notes: [note] })
    }
  }
  return Array.from(groups.values())
}
