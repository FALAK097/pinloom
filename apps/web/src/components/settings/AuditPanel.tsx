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

export function AuditPanel() {
  const [events, setEvents] = useState<AuditEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      setEvents(await listAuditEvents())
    } catch (err) {
      setError(errorMessage(err, 'We could not load the audit log. Try again.'))
    } finally {
      setLoading(false)
    }
  }, [])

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
            : `Latest ${events.length} ${events.length === 1 ? 'event' : 'events'}.`}
        </p>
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
        </div>
      )}
    </div>
  )
}
