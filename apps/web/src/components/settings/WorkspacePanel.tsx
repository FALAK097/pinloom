import { Link } from '@tanstack/react-router'
import { useEffect, useId, useState, type FormEvent } from 'react'

import { errorMessage, updateWorkspace } from '../../lib/dashboard-client'
import { useDashboard } from '../dashboard/DashboardShell'
import { PlanTag, Spinner } from '../dashboard/ui'

export function WorkspacePanel() {
  const { me, refreshMe, notify } = useDashboard()
  const nameId = useId()
  const [name, setName] = useState(me.workspace.name)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(me.workspace.name)
  }, [me.workspace.name])

  const currentRole = me.workspaces?.find((workspace) => workspace.id === me.workspace.id)?.role
  const canManage = !currentRole || currentRole === 'OWNER' || currentRole === 'ADMIN'
  const clean = name.trim()
  const dirty = clean !== me.workspace.name
  const invalid = clean.length < 2 || clean.length > 80

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !dirty || !canManage) return
    if (clean.length < 2) {
      setError('Use at least 2 characters for the workspace name.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateWorkspace({ name: clean })
      await refreshMe()
      notify('Workspace saved.', 'success')
    } catch (err) {
      setError(errorMessage(err, 'We could not save the workspace. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="d-settings-panel">
      <form className="d-settings-form" onSubmit={handleSubmit} noValidate>
        <div className="d-settings-field">
          <label className="d-settings-label" htmlFor={nameId}>
            Workspace name
          </label>
          <input
            id={nameId}
            className="d-input d-settings-input"
            type="text"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              if (error) setError(null)
            }}
            maxLength={80}
            disabled={saving || !canManage}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `${nameId}-error` : `${nameId}-hint`}
          />
          <p id={`${nameId}-hint`} className="d-settings-hint">
            {canManage
              ? 'Shared across projects, notes, and team invites.'
              : 'Only owners and admins can rename the workspace.'}
          </p>
          {error ? (
            <p id={`${nameId}-error`} className="d-inline-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        {canManage ? (
          <div>
            <button
              type="submit"
              className="d-btn d-btn-primary d-btn-sm d-settings-save"
              disabled={saving || !dirty || invalid}
            >
              {saving ? <Spinner size={14} /> : null}
              <span>{saving ? 'Saving...' : 'Save workspace'}</span>
            </button>
          </div>
        ) : null}
      </form>

      <section className="d-settings-section" aria-labelledby="workspace-plan-title">
        <h3 id="workspace-plan-title">Plan and usage</h3>
        <div className="d-settings-inline-row">
          <PlanTag plan={me.workspace.plan} selfHosted={me.isSelfHosted} />
          <span className="d-settings-hint">
            {me.isSelfHosted
              ? 'Every Pro feature is unlocked on this instance.'
              : me.workspace.plan === 'pro' || me.workspace.plan === 'enterprise'
                ? 'All Pro features are active.'
                : 'Activate Pro to unlock projects, notes, and integrations.'}
          </span>
          <Link to="/app/settings" search={{ tab: 'billing' }} className="d-textlink">
            View billing and usage
          </Link>
        </div>
      </section>
    </div>
  )
}
