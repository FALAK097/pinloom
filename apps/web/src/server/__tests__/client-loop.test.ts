import { describe, expect, it } from 'vitest'

import { describeDevice, serializeSignoff, type RoundReceiptRow } from '../client-loop.server'

describe('describeDevice', () => {
  it('summarizes common browser and OS combinations', () => {
    expect(describeDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15')).toBe('macOS · Safari')
    expect(describeDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe('iOS · Safari')
    expect(describeDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0')).toBe('Windows · Edge')
    expect(describeDevice('Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0')).toBe('Linux · Firefox')
  })

  it('returns null for an empty user agent and falls back gracefully', () => {
    expect(describeDevice(null)).toBeNull()
    expect(describeDevice('')).toBeNull()
    expect(describeDevice('SomeMobileClient')).toBe('Mobile browser')
  })
})

describe('serializeSignoff', () => {
  it('maps receipt fields to the client payload', () => {
    const row: RoundReceiptRow = {
      id: 'rcpt_1',
      workspace_id: 'ws_1',
      project_id: 'prj_1',
      review_link_id: 'rl_1',
      round_id: 'rnd_1',
      decision: 'changes_requested',
      reviewer_name: 'Maya',
      reviewer_email: 'maya@example.com',
      comment: 'Fix the mobile nav',
      target_url: 'https://kova.co',
      open_note_count: 2,
      total_note_count: 4,
      resolved_note_count: 2,
      verified_fixed_count: 1,
      device: 'iOS · Safari',
      user_agent: 'agent',
      created_at: 123,
    }
    expect(serializeSignoff(row)).toEqual({
      id: 'rcpt_1',
      decision: 'changes_requested',
      reviewerName: 'Maya',
      reviewerEmail: 'maya@example.com',
      comment: 'Fix the mobile nav',
      targetUrl: 'https://kova.co',
      openNoteCount: 2,
      totalNoteCount: 4,
      resolvedNoteCount: 2,
      verifiedFixedCount: 1,
      device: 'iOS · Safari',
      createdAt: 123,
    })
  })
})
