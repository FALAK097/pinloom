import { RefreshCw } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

import { errorMessage, listAuditEvents, type AuditEvent } from '../../lib/dashboard-client'
import { formatDateTime } from '../dashboard/format'
import { ActionButton, InlineNotice, Spinner } from '../dashboard/ui'

function actionLabel(action: string): string {
  const part = action.split('.').pop() ?? action
  const words = part.replace(/[_-]+/g, ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const CATEGORIES: Array<{ value: string; label: string }> = [
  { value: '', label: 'All activity' },
  { value: 'review', label: 'Client sign-off' },
  { value: 'note', label: 'Notes & verification' },
  { value: 'project', label: 'Projects' },
  { value: 'review_link', label: 'Review links' },
  { value: 'mcp', label: 'Agents (MCP)' },
  { value: 'oauth', label: 'OAuth' },
  { value: 'api_key', label: 'API keys' },
  { value: 'integration', label: 'Integrations' },
  { value: 'notes', label: 'Imports' },
  { value: 'workspace', label: 'Workspace & exports' },
  { value: 'team', label: 'Team' },
  { value: 'billing', label: 'Billing' },
  { value: 'email', label: 'Emails' },
]

export function AuditPanel() {
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [category, setCategory] = useState('')
  const [hasMore, setHasMore] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const page = await listAuditEvents({ category })
      setEvents(page.events)
      setHasMore(page.hasMore)
    } catch (err) {
      setError(errorMessage(err, 'We could not load the audit log. Try again.'))
    } finally {
      setLoading(false)
    }
  }, [category])

  const loadMore = useCallback(async () => {
    const last = events[events.length - 1]
    const before = typeof last?.createdAt === 'number' ? last.createdAt : Number(last?.createdAt)
    if (!before) return
    setLoading(true)
    try {
      const page = await listAuditEvents({ category, before })
      setEvents((current) => [...current, ...page.events])
      setHasMore(page.hasMore)
    } catch (err) {
      setError(errorMessage(err, 'We could not load more events.'))
    } finally {
      setLoading(false)
    }
  }, [category, events])

  useEffect(() => {
    void load()
  }, [load])

  if (loading && events.length === 0) {
    return (
      <div className="d-settings-loading" role="status">
        <Spinner size={16} />
        <span>Loading activity...</span>
      </div>
    )
  }

  if (error && events.length === 0) {
    return (
      <InlineNotice
        tone="error"
        title="Audit log did not load"
        action={
          <ActionButton variant="secondary" size="sm" icon={RefreshCw} onClick={() => void load()}>
            Try again
          </ActionButton>
        }
      >
        {error}
      </InlineNotice>
    )
  }

  return (
    <div className="d-settings-panel">
      <div className="d-settings-panel-toolbar">
        <p className="d-settings-hint">
          {events.length === 0
            ? 'Workspace changes will appear here.'
            : `Showing ${events.length} ${events.length === 1 ? 'event' : 'events'}${hasMore ? ' (more available)' : ''}.`}
        </p>
        <select
          className="d-select"
          aria-label="Filter activity"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
        <button type="button" className="d-btn d-btn-ghost d-btn-sm" onClick={() => void load()} disabled={loading}>
          <RefreshCw size={13} aria-hidden="true" />
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error ? (
        <InlineNotice tone="error" onDismiss={() => setError(null)}>
          {error}
        </InlineNotice>
      ) : null}

      {events.length === 0 ? (
        <p className="d-settings-empty">No activity yet.</p>
      ) : (
        <div className="d-settings-table-wrap">
          <table className="d-settings-table">
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">Actor</th>
                <th scope="col">Event</th>
                <th scope="col">Type</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td className="d-settings-nowrap">{formatDateTime(event.createdAt, 'Unknown')}</td>
                  <td>
                    <span className="d-settings-actor">{event.actorName || 'System'}</span>
                    {event.actorEmail ? <span className="d-settings-subtle">{event.actorEmail}</span> : null}
                  </td>
                  <td>{event.summary}</td>
                  <td className="d-settings-nowrap">
                    <span className="d-settings-type">{actionLabel(event.action)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {hasMore ? (
            <div className="d-settings-panel-toolbar">
              <button type="button" className="d-btn d-btn-secondary d-btn-sm" onClick={() => void loadMore()} disabled={loading}>
                {loading ? 'Loading...' : 'Load more'}
              </button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
