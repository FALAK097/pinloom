import { describe, expect, it } from 'vitest'

import { buildReceiptMarkdown, diffSnapshots, type SnapshotNote } from '../rounds.server'

function note(overrides: Partial<SnapshotNote> & { id: string; ordinal: number }): SnapshotNote {
  return {
    type: 'change',
    text: `Note ${overrides.ordinal}`,
    status: 'OPEN',
    selector: null,
    url: null,
    clientVerification: null,
    verifiedAt: null,
    createdAt: 1_700_000_000_000,
    ...overrides,
  }
}

describe('diffSnapshots', () => {
  it('treats a null previous snapshot as all notes added (capped at 50 detail entries)', () => {
    const current = Array.from({ length: 55 }, (_, index) => note({ id: `n${index}`, ordinal: index + 1 }))
    const diff = diffSnapshots(null, current)
    expect(diff).toMatchObject({
      added: 55,
      removed: 0,
      resolved: 0,
      reopened: 0,
      verifiedFixed: 0,
      stillBroken: 0,
      resolvedNotes: [],
      reopenedNotes: [],
    })
    expect(diff.addedNotes).toHaveLength(50)
    expect(diff.addedNotes[0]).toEqual({ id: 'n0', ordinal: 1, text: 'Note 1' })
  })

  it('tracks added, removed, resolved, reopened, verified fixed, and still broken by note id', () => {
    const previous: SnapshotNote[] = [
      note({ id: 'a', ordinal: 1 }),
      note({ id: 'b', ordinal: 2 }),
      note({ id: 'c', ordinal: 3, status: 'RESOLVED' }),
      note({ id: 'd', ordinal: 4 }),
      note({ id: 'h', ordinal: 8, clientVerification: 'still_broken' }),
    ]
    const current: SnapshotNote[] = [
      note({ id: 'a', ordinal: 1, clientVerification: 'fixed' }),
      note({ id: 'b', ordinal: 2, status: 'RESOLVED', clientVerification: 'fixed' }),
      note({ id: 'c', ordinal: 3, status: 'OPEN' }),
      note({ id: 'f', ordinal: 5, clientVerification: 'still_broken' }),
      note({ id: 'e', ordinal: 6 }),
      note({ id: 'h', ordinal: 8, clientVerification: 'still_broken' }),
    ]
    const diff = diffSnapshots(previous, current)
    expect(diff).toMatchObject({
      added: 2,
      removed: 1,
      resolved: 1,
      reopened: 1,
      verifiedFixed: 2,
      stillBroken: 1,
    })
    expect(diff.addedNotes).toEqual([
      { id: 'f', ordinal: 5, text: 'Note 5' },
      { id: 'e', ordinal: 6, text: 'Note 6' },
    ])
    expect(diff.resolvedNotes).toEqual([{ id: 'b', ordinal: 2, text: 'Note 2' }])
    expect(diff.reopenedNotes).toEqual([{ id: 'c', ordinal: 3, text: 'Note 3' }])
  })

  it('caps transition detail lists at 20 entries while keeping full counts', () => {
    const previous = Array.from({ length: 25 }, (_, index) => note({ id: `n${index}`, ordinal: index + 1 }))
    const current = previous.map((item) => ({ ...item, status: 'RESOLVED' as const }))
    const diff = diffSnapshots(previous, current)
    expect(diff.resolved).toBe(25)
    expect(diff.resolvedNotes).toHaveLength(20)
  })
})

describe('buildReceiptMarkdown', () => {
  it('renders a structured receipt with metadata, counts, comment, and escaped notes table', () => {
    const md = buildReceiptMarkdown({
      projectName: 'Kova Studio',
      projectSiteUrl: 'https://kova.co',
      workspaceName: 'Morrowood',
      receipt: {
        id: 'rcpt_1',
        decision: 'changes_requested',
        reviewerName: 'Maya',
        reviewerEmail: 'maya@example.com',
        comment: 'Fix the hero\n\nand the nav',
        createdAt: Date.parse('2027-01-02T10:00:00.000Z'),
        openNoteCount: 1,
        totalNoteCount: 2,
        resolvedNoteCount: 1,
        verifiedFixedCount: 1,
        device: 'macOS · Safari',
        targetUrl: 'https://kova.co/home',
        roundVersion: 2,
      },
      notes: [
        note({
          id: 'n1',
          ordinal: 1,
          type: 'bug',
          text: 'Hero | heading overlaps\non mobile',
          status: 'RESOLVED',
          selector: 'h1.hero',
          url: 'https://kova.co/home',
          clientVerification: 'fixed',
          verifiedAt: 123,
        }),
        note({ id: 'n2', ordinal: 2, type: 'copy', text: 'Tighten the CTA', selector: null }),
      ],
    })

    expect(md).toContain('# Client sign-off receipt – Kova Studio')
    expect(md).toContain('- **Decision:** Changes requested')
    expect(md).toContain('- **Reviewer:** Maya <maya@example.com>')
    expect(md).toContain('- **Date:** 2027-01-02T10:00:00.000Z')
    expect(md).toContain('- **Workspace:** Morrowood')
    expect(md).toContain('- **Project:** Kova Studio (https://kova.co)')
    expect(md).toContain('- **Target URL:** https://kova.co/home')
    expect(md).toContain('- **Round version:** v2')
    expect(md).toContain('- **Device:** macOS · Safari')
    expect(md).toContain('- **Notes:** 2 total · 1 open · 1 resolved · 1 verified fixed')
    expect(md).toContain('> Fix the hero')
    expect(md).toContain('> and the nav')
    expect(md).toContain(
      '| 1 | bug | RESOLVED | Verified fixed | Hero \\| heading overlaps on mobile | h1.hero | https://kova.co/home |',
    )
    expect(md).toContain('| 2 | copy | OPEN | - | Tighten the CTA | - | - |')
  })

  it('handles missing optional metadata, blank comments, and empty notes', () => {
    const md = buildReceiptMarkdown({
      projectName: '  ',
      receipt: {
        id: 'rcpt_2',
        decision: 'approved',
        createdAt: Number.NaN,
        comment: '   ',
      },
      notes: [],
    })
    expect(md).toContain('# Client sign-off receipt – Untitled project')
    expect(md).toContain('- **Decision:** Approved')
    expect(md).toContain('- **Reviewer:** Client')
    expect(md).toContain('- **Date:** Unknown')
    expect(md).toContain('_No comment provided._')
    expect(md).toContain('_No notes were captured._')
    expect(md).not.toContain('**Round version:**')
    expect(md).not.toContain('**Target URL:**')
  })
})
