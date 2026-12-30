import { Link } from '@tanstack/react-router'
import {
  ArrowRight,
  Mail,
  RefreshCw,
  Sparkles,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'

import {
  errorMessage,
  inviteTeamMember,
  listTeam,
  normalizePlan,
  removeTeamMember,
  revokeTeamInvite,
  updateTeamMemberRole,
  type InviteRole,
  type TeamData,
  type TeamInvite,
  type TeamMember,
} from '../../lib/dashboard-client'
import { useDashboard } from '../dashboard/DashboardShell'
import { cx, formatDate, validateEmail } from '../dashboard/format'
import {
  ActionButton,
  Avatar,
  ConfirmDialog,
  CopyButton,
  Field,
  InlineNotice,
  StatusPill,
  type PillTone,
} from '../dashboard/ui'

const ROLE_LABEL: Record<string, string> = { OWNER: 'Owner', ADMIN: 'Admin', MEMBER: 'Member' }
const ROLE_TONE: Record<string, PillTone> = { OWNER: 'iris', ADMIN: 'lilac', MEMBER: 'neutral' }
const AVATAR_TONES = ['butter', 'mint', 'sky', 'coral'] as const

function avatarTone(name: string): (typeof AVATAR_TONES)[number] {
  let total = 0
  for (let i = 0; i < name.length; i += 1) total += name.charCodeAt(i)
  return AVATAR_TONES[total % AVATAR_TONES.length]!
}

export function MembersPanel() {
  const { me, notify } = useDashboard()
  const plan = normalizePlan(me.workspace.plan)
  const isPro = me.isSelfHosted || plan === 'pro' || plan === 'enterprise'
  const emailId = useId()
  const roleId = useId()

  const [team, setTeam] = useState<TeamData | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [email, setEmail] = useState('')
  const [role, setRole] = useState<InviteRole>('MEMBER')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviting, setInviting] = useState(false)

  const [busyMemberId, setBusyMemberId] = useState<string | null>(null)
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null)
  const [memberError, setMemberError] = useState<string | null>(null)
  const [inviteActionError, setInviteActionError] = useState<string | null>(null)

  const [pendingRemove, setPendingRemove] = useState<TeamMember | null>(null)
  const [removing, setRemoving] = useState(false)
  const [removeError, setRemoveError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setLoadError(null)
    listTeam()
      .then((data) => {
        if (cancelled) return
        setTeam(data)
        setStatus('ready')
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(errorMessage(error, 'We could not load your team. Try again.'))
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const members = useMemo(() => team?.members ?? [], [team])
  const myRole = members.find((member) => member.isYou)?.role ?? team?.role ?? 'MEMBER'
  const canManage = myRole === 'OWNER' || myRole === 'ADMIN'

  const visibleInvites = useMemo(() => {
    const list = (team?.invites ?? []).filter((item) => item.status === 'pending' || item.status === 'expired')
    return [...list].sort((a, b) => (a.status === b.status ? 0 : a.status === 'pending' ? -1 : 1))
  }, [team])

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inviting) return
    const cleanEmail = email.trim()
    const nextEmailError = validateEmail(cleanEmail)
    setEmailError(nextEmailError)
    setInviteError(null)
    if (nextEmailError) return

    setInviting(true)
    try {
      const invite = await inviteTeamMember({ email: cleanEmail, role })
      setTeam((current) => {
        if (!current) return current
        const rest = current.invites.filter(
          (item) => !(item.status === 'pending' && item.email.toLowerCase() === invite.email.toLowerCase()),
        )
        return { ...current, invites: [invite, ...rest] }
      })
      setEmail('')
      setRole('MEMBER')
      notify(
        invite.emailSent
          ? `Invite sent to ${invite.email}.`
          : `Invite created. Copy the link below to share it with ${invite.email}.`,
        'success',
      )
    } catch (error) {
      setInviteError(errorMessage(error, 'We could not create that invite. Try again.'))
    } finally {
      setInviting(false)
    }
  }

  async function handleRoleChange(member: TeamMember, nextRole: InviteRole) {
    if (busyMemberId || nextRole === member.role) return
    setBusyMemberId(member.id)
    setMemberError(null)
    try {
      const updated = await updateTeamMemberRole(member.id, nextRole)
      setTeam((current) =>
        current
          ? {
              ...current,
              members: current.members.map((item) =>
                item.id === member.id ? { ...item, role: updated.role } : item,
              ),
            }
          : current,
      )
      notify(`${member.name} is now ${updated.role === 'ADMIN' ? 'an admin' : 'a member'}.`, 'success')
    } catch (error) {
      setMemberError(errorMessage(error, 'We could not change that role. Try again.'))
    } finally {
      setBusyMemberId(null)
    }
  }

  async function handleRevoke(invite: TeamInvite) {
    if (busyInviteId) return
    setBusyInviteId(invite.id)
    setInviteActionError(null)
    try {
      await revokeTeamInvite(invite.id)
      setTeam((current) =>
        current
          ? {
              ...current,
              invites: current.invites.map((item) =>
                item.id === invite.id ? { ...item, status: 'revoked', inviteUrl: null } : item,
              ),
            }
          : current,
      )
      notify(`Invite for ${invite.email} revoked.`, 'success')
    } catch (error) {
      setInviteActionError(errorMessage(error, 'We could not revoke that invite. Try again.'))
    } finally {
      setBusyInviteId(null)
    }
  }

  async function handleConfirmRemove() {
    if (!pendingRemove || removing) return
    const member = pendingRemove
    setRemoving(true)
    setRemoveError(null)
    try {
      await removeTeamMember(member.id)
      setTeam((current) =>
        current ? { ...current, members: current.members.filter((item) => item.id !== member.id) } : current,
      )
      notify(`${member.name} was removed from ${me.workspace.name}.`, 'success')
      setPendingRemove(null)
    } catch (error) {
      setRemoveError(errorMessage(error, 'We could not remove that member. Try again.'))
    } finally {
      setRemoving(false)
    }
  }

  return (
    <div className="d-settings-panel">
      {isPro ? (
        canManage ? (
          <section className="d-settings-section" aria-labelledby="team-invite-title">
            <div className="d-settings-section-head">
              <div>
                <h3 id="team-invite-title">Invite a teammate</h3>
                <p className="d-settings-hint">They join {me.workspace.name} with access to the shared inbox.</p>
              </div>
            </div>
            <form className="d-settings-invite-form" onSubmit={handleInvite} noValidate>
              <Field label="Email" htmlFor={emailId} error={emailError}>
                <input
                  id={emailId}
                  className={cx('d-input', emailError && 'has-error')}
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  placeholder="teammate@studio.com"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (emailError) setEmailError(null)
                    if (inviteError) setInviteError(null)
                  }}
                  disabled={inviting}
                  maxLength={254}
                  aria-invalid={emailError ? true : undefined}
                  required
                />
              </Field>
              <Field label="Role" htmlFor={roleId}>
                <span className="d-select-wrap d-team-role-field">
                  <select
                    id={roleId}
                    className="d-select"
                    value={role}
                    onChange={(event) => setRole(event.target.value as InviteRole)}
                    disabled={inviting}
                  >
                    <option value="MEMBER">Member</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </span>
              </Field>
              <ActionButton type="submit" variant="primary" size="sm" icon={UserPlus} loading={inviting}>
                {inviting ? 'Sending...' : 'Send invite'}
              </ActionButton>
            </form>
            {inviteError ? <p className="d-inline-error" role="alert">{inviteError}</p> : null}
          </section>
        ) : (
          <InlineNotice tone="info" title="Only owners and admins can invite">
            Ask a workspace owner or admin to send an invite.
          </InlineNotice>
        )
      ) : (
        <InlineNotice
          tone="upgrade"
          title="Team is included in Pro"
          icon={Sparkles}
          action={
            <Link to="/app/settings" search={{ tab: 'billing' }} className="d-btn d-btn-primary d-btn-sm">
              Upgrade to Pro
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          }
        >
          Invite teammates, set admin and member roles, and share one inbox.
        </InlineNotice>
      )}

      <section className="d-settings-section" aria-labelledby="team-members-title">
        <div className="d-settings-section-head">
          <div>
            <h3 id="team-members-title">Members</h3>
            <p className="d-settings-hint">
              {status === 'ready'
                ? `${members.length} ${members.length === 1 ? 'person' : 'people'} in ${me.workspace.name}.`
                : `People with access to ${me.workspace.name}.`}
            </p>
          </div>
        </div>

        {memberError ? (
          <InlineNotice tone="error" onDismiss={() => setMemberError(null)}>
            {memberError}
          </InlineNotice>
        ) : null}

        {status === 'loading' ? (
          <div className="d-settings-loading" role="status">
            <RefreshCw size={15} className="d-spin" aria-hidden="true" />
            <span>Loading members...</span>
          </div>
        ) : status === 'error' ? (
          <InlineNotice
            tone="error"
            title="We could not load your team"
            action={
              <ActionButton variant="secondary" size="sm" icon={RefreshCw} onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </ActionButton>
            }
          >
            {loadError}
          </InlineNotice>
        ) : members.length === 0 ? (
          <p className="d-settings-empty">No members yet.</p>
        ) : (
          <div className="d-settings-table-wrap">
            <table className="d-settings-table">
              <thead>
                <tr>
                  <th scope="col">Member</th>
                  <th scope="col">Role</th>
                  <th scope="col">Joined</th>
                  <th scope="col">
                    <span className="d-sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => {
                  const busy = busyMemberId === member.id
                  return (
                    <tr key={member.id}>
                      <td>
                        <div className="d-settings-person">
                          <Avatar name={member.name} tone={avatarTone(member.name)} />
                          <div>
                            <span className="d-settings-actor">
                              {member.name}
                              {member.isYou ? <span className="d-team-you">You</span> : null}
                            </span>
                            <span className="d-settings-subtle">{member.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        {canManage && member.role !== 'OWNER' ? (
                          <span className="d-select-wrap d-team-role-select">
                            <select
                              className="d-select"
                              value={member.role}
                              onChange={(event) => void handleRoleChange(member, event.target.value as InviteRole)}
                              disabled={busy}
                              aria-label={`Role for ${member.name}`}
                            >
                              <option value="MEMBER">Member</option>
                              <option value="ADMIN">Admin</option>
                            </select>
                          </span>
                        ) : (
                          <StatusPill tone={ROLE_TONE[member.role] ?? 'neutral'}>
                            {ROLE_LABEL[member.role] ?? member.role}
                          </StatusPill>
                        )}
                      </td>
                      <td className="d-settings-nowrap">{formatDate(member.joinedAt)}</td>
                      <td className="d-settings-cell-actions">
                        {canManage && member.role !== 'OWNER' && !member.isYou ? (
                          <button
                            type="button"
                            className="d-btn d-btn-ghost-danger d-btn-sm"
                            onClick={() => {
                              setRemoveError(null)
                              setPendingRemove(member)
                            }}
                            disabled={busy || removing}
                            aria-label={`Remove ${member.name}`}
                          >
                            <UserMinus size={15} aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="d-settings-section" aria-labelledby="team-invites-title">
        <div className="d-settings-section-head">
          <div>
            <h3 id="team-invites-title">Pending invites</h3>
            <p className="d-settings-hint">Copy a link or revoke an invite you no longer need.</p>
          </div>
        </div>

        {inviteActionError ? (
          <InlineNotice tone="error" onDismiss={() => setInviteActionError(null)}>
            {inviteActionError}
          </InlineNotice>
        ) : null}

        {status === 'loading' ? (
          <div className="d-settings-loading" role="status">
            <RefreshCw size={15} className="d-spin" aria-hidden="true" />
            <span>Loading invites...</span>
          </div>
        ) : status === 'error' ? (
          <p className="d-settings-hint">Invites will show up once your team loads.</p>
        ) : visibleInvites.length === 0 ? (
          <div className="d-settings-empty-row">
            <Mail size={16} aria-hidden="true" />
            <span>No pending invites.</span>
          </div>
        ) : (
          <div className="d-settings-table-wrap">
            <table className="d-settings-table">
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Role</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="d-sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleInvites.map((invite) => {
                  const expired = invite.status === 'expired'
                  return (
                    <tr key={invite.id} className={cx(expired && 'is-muted')}>
                      <td>{invite.email}</td>
                      <td>
                        <StatusPill tone={invite.role === 'ADMIN' ? 'lilac' : 'neutral'}>
                          {ROLE_LABEL[invite.role] ?? invite.role}
                        </StatusPill>
                      </td>
                      <td className="d-settings-nowrap">
                        {expired ? (
                          <StatusPill tone="coral">Expired</StatusPill>
                        ) : (
                          <span className="d-settings-subtle">Expires {formatDate(invite.expiresAt)}</span>
                        )}
                      </td>
                      <td className="d-settings-cell-actions">
                        <div className="d-settings-row-actions">
                          {invite.inviteUrl ? (
                            <CopyButton
                              value={invite.inviteUrl}
                              label="Copy link"
                              copiedLabel="Copied"
                              variant="secondary"
                              size="sm"
                              onCopied={() => notify('Invite link copied.', 'success')}
                              onFailed={() =>
                                notify('Could not copy. Select the link and copy it manually.', 'error')
                              }
                            />
                          ) : null}
                          {canManage ? (
                            <button
                              type="button"
                              className="d-btn d-btn-ghost-danger d-btn-sm"
                              onClick={() => void handleRevoke(invite)}
                              disabled={busyInviteId === invite.id}
                            >
                              <X size={15} aria-hidden="true" />
                              <span>{busyInviteId === invite.id ? 'Working...' : expired ? 'Clear' : 'Revoke'}</span>
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title={pendingRemove ? `Remove ${pendingRemove.name}?` : 'Remove member?'}
        description={
          pendingRemove
            ? `${pendingRemove.name} will lose access to ${me.workspace.name}, including its projects, notes, and integrations.`
            : ''
        }
        confirmLabel={removing ? 'Removing...' : 'Remove member'}
        cancelLabel="Keep member"
        tone="danger"
        loading={removing}
        error={removeError}
        onConfirm={() => void handleConfirmRemove()}
        onClose={() => {
          if (!removing) {
            setPendingRemove(null)
            setRemoveError(null)
          }
        }}
      />
    </div>
  )
}
