import { describe, expect, it } from 'vitest'

import { parseCsvRows, parseImportNotes } from '../migration.server'
import { parseOAuthScopes } from '../oauth.server'

describe('parseImportNotes', () => {
  it('parses CSV with headers, quoted commas, selectors, types, and timestamps', () => {
    const csv = `text,type,selector,url,author,created_at
"Fix the hero heading, please",bug,h1.hero,https://example.com, Maya ,2026-12-01`
    const rows = parseCsvRows(csv)
    expect(rows).toHaveLength(2)
    const notes = parseImportNotes('csv', csv)
    expect(notes).toEqual([
      {
        text: 'Fix the hero heading, please',
        type: 'bug',
        selector: 'h1.hero',
        url: 'https://example.com',
        author: 'Maya',
        createdAt: Date.parse('2026-12-01'),
      },
    ])
  })

  it('parses Markdown bullet and numbered lists with optional type prefixes', () => {
    const md = `## Imported\n- [bug] Fix hero\n2. [question] Why is this here?\n- Tighten spacing`
    expect(parseImportNotes('markdown', md).map((note) => ({ text: note.text, type: note.type }))).toEqual([
      { text: 'Fix hero', type: 'bug' },
      { text: 'Why is this here?', type: 'question' },
      { text: 'Tighten spacing', type: 'change' },
    ])
  })

  it('returns nothing when the CSV has no text column', () => {
    expect(parseImportNotes('csv', 'title,notes\nA,B')).toEqual([])
  })
})

describe('parseOAuthScopes', () => {
  it('keeps only supported scopes and removes duplicates', () => {
    expect(parseOAuthScopes('read notes:write read unknown offline_access')).toEqual(['read', 'notes:write'])
    expect(parseOAuthScopes('')).toEqual([])
  })
})
