import { afterEach, describe, expect, it } from 'vitest'

import { noteDueReminderEmail, noteMentionEmail, studioDigestEmail } from '../email-templates.server'
import { extractMentionTokens, notifyInternalMentions } from '../mentions.server'
import { processDueReminders, processStudioDigests } from '../reminders.server'
import { env } from './mock-cf-workers'

const originalDb = env.DB as D1Database | undefined
const originalEmail = env.EMAIL

afterEach(() => {
  env.DB = originalDb
  env.EMAIL = originalEmail
})

const APP_URL = 'https://pinloom.morrowoodstudio.dev'

describe('extractMentionTokens', () => {
  it('extracts, lowercases, dedupes and caps mention tokens', () => {
    expect(extractMentionTokens('Hey @Maya.Chen, ask @maya.chen and @a about it. @theo')).toEqual([
      'maya.chen',
      'theo',
    ])
    expect(extractMentionTokens('@one @two @three @four @five @six @seven @eight @nine @ten @eleven @twelve')).toHaveLength(10)
    expect(extractMentionTokens('email maya@example.com')).toEqual(['example.com'])
    expect(extractMentionTokens('')).toEqual([])
  })
})

describe('new email templates', () => {
  it('renders branded mention, due reminder and studio digest emails with escaped content', () => {
    const mention = noteMentionEmail({
      name: 'Maya Chen',
      actorName: '<b>Sam</b>',
      projectName: '<script>alert(1)</script>',
      noteText: 'Hero <img src=x>',
      messageBody: '<b>@maya</b> can you check this?',
      appUrl: APP_URL,
    })
    expect(mention.subject).toBe('<b>Sam</b> mentioned you on <script>alert(1)</script>')
    expect(mention.html).toContain('#E54D2E')
    expect(mention.html).not.toContain('<script>alert(1)</script>')
    expect(mention.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
    expect(mention.html).toContain('&lt;b&gt;@maya&lt;/b&gt;')
    expect(mention.text).toContain('@maya')
    expect(mention.html).toContain(`${APP_URL}/app`)

    const due = noteDueReminderEmail({
      name: 'Maya Chen',
      projectName: 'Kova Site',
      noteOrdinal: 3,
      noteText: 'Fix <nav> overlap',
      dueAt: Date.UTC(2027, 0, 10),
      appUrl: APP_URL,
      projectId: 'prj_1',
    })
    expect(due.subject).toContain('note #3')
    expect(due.html).toContain('Fix &lt;nav&gt; overlap')
    expect(due.html).toContain(`${APP_URL}/app/projects/prj_1`)
    expect(due.text).toContain('Fix <nav> overlap')

    const digest = studioDigestEmail({
      name: 'Maya Chen',
      workspaceName: 'Kova Studio',
      appUrl: APP_URL,
      projects: [
        { name: 'Kova <Site>', openNotes: 2, totalNotes: 4, pendingVerification: 1, stillBroken: 1 },
        { name: 'Other', openNotes: 0, totalNotes: 1, pendingVerification: 0, stillBroken: 0 },
      ],
      totalOpen: 2,
      totalWaiting: 1,
      unsubscribeUrl: `${APP_URL}/api/emails/unsubscribe?token=abc`,
    })
    expect(digest.subject).toContain('Kova Studio')
    expect(digest.subject).toContain('2 open notes')
    expect(digest.html).toContain('Kova &lt;Site&gt;')
    expect(digest.html).toContain('awaiting verification')
    expect(digest.html).toContain('Unsubscribe')
    expect(digest.text).toContain('Unsubscribe:')
  })
})

describe('notifyInternalMentions', () => {
  it('matches workspace members, excludes the actor, records mentions and sends emails', async () => {
    const inserts: unknown[][] = []
    const emails: Array<{ to: string; subject: string }> = []
    const logKeys = new Set<string>()

    env.EMAIL = {
      async send(message: { to?: unknown; subject: string }) {
        emails.push({ to: String(message.to ?? ''), subject: message.subject })
        return { messageId: `cf_${emails.length}` }
      },
    }
    env.DB = {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            if (sql.includes('FROM notes n')) return { text: 'Hero overlaps on mobile' }
            if (sql.includes('SELECT id, status FROM email_logs')) {
              const key = String(params[0])
              return logKeys.has(key) ? { id: key, status: 'SENT' } : null
            }
            return null
          },
          async all() {
            if (sql.includes('FROM workspace_members')) {
              return {
                results: [
                  { id: 'u_sam', email: 'sam@example.com', name: 'Sam Actor' },
                  { id: 'u_maya', email: 'maya@example.com', name: 'Maya Chen' },
                  { id: 'u_theo', email: 'theo@kova.studio', name: 'Theo Park' },
                ],
              }
            }
            return { results: [] }
          },
          async run() {
            if (sql.includes('INSERT OR IGNORE INTO note_mentions')) {
              inserts.push(params)
              return { meta: { changes: 1 } }
            }
            if (sql.includes('INSERT INTO email_logs')) {
              const key = params[5]
              const status = params[6]
              if (typeof key === 'string' && status === 'SENT') logKeys.add(key)
              return { meta: { changes: 1 } }
            }
            return { meta: { changes: 0 } }
          },
        })
        return make()
      },
    } as unknown as D1Database

    const result = await notifyInternalMentions({
      workspaceId: 'ws_1',
      noteId: 'note_1',
      messageId: 'msg_1',
      body: 'Hey @maya, @sam and @theo please look',
      actorUserId: 'u_sam',
      actorName: 'Sam Actor',
      projectId: 'prj_1',
      projectName: 'Kova Site',
      now: 1_700_000_000_000,
    })

    expect(result.mentionedUserIds).toEqual(['u_maya', 'u_theo'])
    expect(inserts).toHaveLength(2)
    expect(inserts[0]?.[3]).toBe('msg_1')
    expect(inserts[0]?.[4]).toBe('u_maya')
    expect(emails.map((email) => email.to)).toEqual(['maya@example.com', 'theo@kova.studio'])
    expect(emails[0]?.subject).toContain('Sam Actor mentioned you on Kova Site')
    expect(logKeys.has('mention:msg_1:u_maya')).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// Reminder / digest cron tests
// ---------------------------------------------------------------------------

const NOW = 1_700_000_000_000
const DAY = 24 * 60 * 60 * 1000

function makeReminderApi(state: {
  workspaces: Record<string, Record<string, unknown>>
  notes: Array<{ id: string; ordinal: number; text: string; due_at: number; project_id: string; project_name: string; workspace_id: string; due_reminded_at?: number | null }>
  recipients: Record<string, Array<{ id: string; email: string; name: string }>>
  projects: Record<string, Array<Record<string, unknown>>>
  sent: Array<{ to: string; subject: string }>
  logKeys: Map<string, string>
  remindedNotes: Map<string, number>
  digestMarks: Map<string, number>
}) {
  return {
    APP_URL: APP_URL,
    SELF_HOSTED: 'false',
    EMAIL_FROM: 'pinloom@morrowoodstudio.dev',
    EMAIL_FROM_NAME: 'Pinloom',
    UNSUBSCRIBE_SECRET: 'secret',
    EMAIL: {
      async send(message: { to?: unknown; subject: string }) {
        state.sent.push({ to: String(message.to ?? ''), subject: message.subject })
        return { messageId: `cf_${state.sent.length}` }
      },
    },
    DB: {
      prepare: (sql: string) => {
        const make = (params: unknown[] = []) => ({
          bind: (...next: unknown[]) => make(next),
          async first() {
            if (sql.includes('SELECT id, status FROM email_logs')) {
              const key = String(params[0])
              const status = state.logKeys.get(key)
              return status ? { id: key, status } : null
            }
            if (sql.includes('SELECT * FROM workspaces WHERE id = ?')) {
              const workspace = state.workspaces[String(params[0])]
              return workspace ? { ...workspace } : null
            }
            return null
          },
          async all() {
            if (sql.includes('AND n.due_at <= ?')) {
              const now = Number(params[0])
              const limit = Number(params[1] ?? 100)
              const rows = state.notes
                .filter((note) => {
                  const reminded = state.remindedNotes.has(note.id)
                    ? state.remindedNotes.get(note.id)!
                    : note.due_reminded_at
                  return (
                    note.due_at <= now &&
                    (reminded === null || reminded === undefined || reminded < note.due_at)
                  )
                })
                .sort((a, b) => a.due_at - b.due_at)
                .slice(0, limit)
              return { results: rows }
            }
            if (sql.includes('FROM workspace_members')) {
              return { results: state.recipients[String(params[0])] ?? [] }
            }
            if (sql.includes('WHERE last_digest_at IS NULL OR last_digest_at <= ?')) {
              const cutoff = Number(params[0])
              const limit = Number(params[1] ?? 50)
              const rows = Object.values(state.workspaces)
                .filter((workspace) => {
                  const marked = state.digestMarks.has(String(workspace.id))
                    ? state.digestMarks.get(String(workspace.id))!
                    : (workspace.last_digest_at as number | null | undefined)
                  return marked === null || marked === undefined || marked <= cutoff
                })
                .slice(0, limit)
              return { results: rows.map((workspace) => ({ ...workspace })) }
            }
            if (sql.includes('FROM projects p')) {
              return { results: state.projects[String(params[0])] ?? [] }
            }
            return { results: [] }
          },
          async run() {
            if (sql.includes('UPDATE notes SET due_reminded_at = ? WHERE id = ?')) {
              state.remindedNotes.set(String(params[1]), Number(params[0]))
              return { meta: { changes: 1 } }
            }
            if (sql.includes('UPDATE workspaces SET last_digest_at = ? WHERE id = ?')) {
              state.digestMarks.set(String(params[1]), Number(params[0]))
              return { meta: { changes: 1 } }
            }
            if (sql.includes('INSERT INTO email_logs')) {
              const key = params[5]
              const status = params[6]
              if (typeof key === 'string' && typeof status === 'string') state.logKeys.set(key, status)
              return { meta: { changes: 1 } }
            }
            return { meta: { changes: 0 } }
          },
        })
        return make()
      },
    },
  }
}

describe('processDueReminders', () => {
  it('sends due reminders to active workspace admins and skips inactive workspaces', async () => {
    const state = {
      workspaces: {
        ws_active: {
          id: 'ws_active',
          name: 'Active Studio',
          plan: 'PRO',
          subscription_status: 'ACTIVE',
          current_period_end: NOW + DAY,
          cancel_at_period_end: 0,
          past_due_ends_at: null,
          created_at: NOW - DAY,
        },
        ws_inactive: {
          id: 'ws_inactive',
          name: 'Inactive Studio',
          plan: 'NONE',
          subscription_status: null,
          current_period_end: null,
          cancel_at_period_end: 0,
          past_due_ends_at: null,
          created_at: NOW - DAY,
        },
      },
      notes: [
        {
          id: 'note_active',
          ordinal: 2,
          text: 'Fix nav overlap',
          due_at: NOW - 1000,
          project_id: 'prj_1',
          project_name: 'Kova Site',
          workspace_id: 'ws_active',
        },
        {
          id: 'note_inactive',
          ordinal: 1,
          text: 'Old note',
          due_at: NOW - 2000,
          project_id: 'prj_2',
          project_name: 'Old Site',
          workspace_id: 'ws_inactive',
        },
      ],
      recipients: {
        ws_active: [{ id: 'u_owner', email: 'owner@example.com', name: 'Maya Owner' }],
        ws_inactive: [{ id: 'u_old', email: 'old@example.com', name: 'Old Owner' }],
      },
      projects: {},
      sent: [] as Array<{ to: string; subject: string }>,
      logKeys: new Map<string, string>(),
      remindedNotes: new Map<string, number>(),
      digestMarks: new Map<string, number>(),
    }
    const api = makeReminderApi(state)

    const first = await processDueReminders(api as never, NOW)
    expect(first).toEqual({ sent: 1, skipped: 1 })
    expect(state.sent).toHaveLength(1)
    expect(state.sent[0]?.to).toBe('owner@example.com')
    expect(state.sent[0]?.subject).toContain('note #2')
    expect(state.remindedNotes.get('note_active')).toBe(NOW)
    expect(state.remindedNotes.get('note_inactive')).toBe(NOW)

    const second = await processDueReminders(api as never, NOW)
    expect(second).toEqual({ sent: 0, skipped: 0 })
    expect(state.sent).toHaveLength(1)
  })
})

describe('processStudioDigests', () => {
  it('sends one digest per active workspace with open notes and marks last_digest_at', async () => {
    const state = {
      workspaces: {
        ws_active: {
          id: 'ws_active',
          name: 'Active Studio',
          plan: 'PRO',
          subscription_status: 'LIFETIME',
          current_period_end: null,
          cancel_at_period_end: 0,
          past_due_ends_at: null,
          created_at: NOW - 2 * DAY,
          last_digest_at: null,
        },
        ws_empty: {
          id: 'ws_empty',
          name: 'Empty Studio',
          plan: 'PRO',
          subscription_status: 'LIFETIME',
          current_period_end: null,
          cancel_at_period_end: 0,
          past_due_ends_at: null,
          created_at: NOW - 2 * DAY,
          last_digest_at: null,
        },
        ws_inactive: {
          id: 'ws_inactive',
          name: 'Inactive Studio',
          plan: 'NONE',
          subscription_status: null,
          current_period_end: null,
          cancel_at_period_end: 0,
          past_due_ends_at: null,
          created_at: NOW - 2 * DAY,
          last_digest_at: null,
        },
      },
      notes: [],
      recipients: {
        ws_active: [{ id: 'u_owner', email: 'owner@example.com', name: 'Maya Owner' }],
        ws_empty: [{ id: 'u_empty', email: 'empty@example.com', name: 'Empty Owner' }],
        ws_inactive: [{ id: 'u_old', email: 'old@example.com', name: 'Old Owner' }],
      },
      projects: {
        ws_active: [
          {
            id: 'prj_1',
            name: 'Kova Site',
            open_notes: 2,
            total_notes: 4,
            pending_verification: 1,
            still_broken: 1,
          },
        ],
        ws_empty: [
          {
            id: 'prj_2',
            name: 'Done Site',
            open_notes: 0,
            total_notes: 3,
            pending_verification: 0,
            still_broken: 0,
          },
        ],
        ws_inactive: [],
      },
      sent: [] as Array<{ to: string; subject: string }>,
      logKeys: new Map<string, string>(),
      remindedNotes: new Map<string, number>(),
      digestMarks: new Map<string, number>(),
    }
    const api = makeReminderApi(state)

    const first = await processStudioDigests(api as never, NOW)
    expect(first).toEqual({ sent: 1, skipped: 2 })
    expect(state.sent).toHaveLength(1)
    expect(state.sent[0]?.to).toBe('owner@example.com')
    expect(state.sent[0]?.subject).toContain('Your Pinloom digest for Active Studio')
    expect(state.digestMarks.get('ws_active')).toBe(NOW)
    expect(state.digestMarks.get('ws_empty')).toBe(NOW)
    expect(state.digestMarks.get('ws_inactive')).toBe(NOW)

    const second = await processStudioDigests(api as never, NOW + 60_000)
    expect(second).toEqual({ sent: 0, skipped: 0 })
    expect(state.sent).toHaveLength(1)
  })
})
