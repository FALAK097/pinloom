import { useEffect, useId, useState, type FormEvent } from 'react'

import { errorMessage, updateProfile } from '../../lib/dashboard-client'
import { useDashboard } from '../dashboard/DashboardShell'
import { Spinner } from '../dashboard/ui'

export function ProfilePanel() {
  const { me, refreshMe, notify } = useDashboard()
  const nameId = useId()
  const [name, setName] = useState(me.user.name)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(me.user.name)
  }, [me.user.name])

  const clean = name.trim()
  const dirty = clean !== me.user.name
  const invalid = clean.length < 2 || clean.length > 80

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving || !dirty) return
    if (clean.length < 2) {
      setError('Use at least 2 characters for your display name.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await updateProfile({ name: clean })
      await refreshMe()
      notify('Profile saved.', 'success')
    } catch (err) {
      setError(errorMessage(err, 'We could not save your profile. Try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="d-settings-panel">
      <form className="d-settings-form" onSubmit={handleSubmit} noValidate>
        <div className="d-settings-field">
          <label className="d-settings-label" htmlFor={nameId}>
            Display name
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
            autoComplete="name"
            disabled={saving}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={error ? `${nameId}-error` : `${nameId}-hint`}
          />
          <p id={`${nameId}-hint`} className="d-settings-hint">
            Shown on your notes and replies.
          </p>
          {error ? (
            <p id={`${nameId}-error`} className="d-inline-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        <div>
          <button
            type="submit"
            className="d-btn d-btn-primary d-btn-sm d-settings-save"
            disabled={saving || !dirty || invalid}
          >
            {saving ? <Spinner size={14} /> : null}
            <span>{saving ? 'Saving...' : 'Save profile'}</span>
          </button>
        </div>
      </form>

      <section className="d-settings-section" aria-labelledby="profile-email-title">
        <h3 id="profile-email-title">Email address</h3>
        <p className="d-settings-value">{me.user.email}</p>
        <p className="d-settings-hint">Managed by your sign-in provider.</p>
      </section>
    </div>
  )
}
