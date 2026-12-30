import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  UserMinus,
  UserPlus,
  X,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, type FormEvent } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx, formatDate, validateEmail } from '../components/dashboard/format'
import {
  ActionButton,
  Avatar,
  ConfirmDialog,
  CopyButton,
  Field,
  InlineNotice,
  PageHeader,
  StatusPill,
  type PillTone,
} from '../components/dashboard/ui'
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
} from '../lib/dashboard-client'

export const Route = createFileRoute('/app/team')({
  head: () => ({
    meta: [{ title: 'Team | Pinloom' }],
  }),
  component: TeamPage,
})

const ROLE_LABEL: Record<string, string> = { OWNER: 'Owner', ADMIN: 'Admin', MEMBER: 'Member' }
const ROLE_TONE: Record<string, PillTone> = { OWNER: 'iris', ADMIN: 'lilac', MEMBER: 'neutral' }
const AVATAR_TONES = ['butter', 'mint', 'sky', 'coral'] as const

function avatarTone(name: string): (typeof AVATAR_TONES)[number] {
  let total = 0
  for (let i = 0; i < name.length; i += 1) total += name.charCodeAt(i)
  return AVATAR_TONES[total % AVATAR_TONES.length]!
}

function TeamPage() {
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

  const memberCount = members.length

  return (
    <div className="d-page d-team-page">
      <PageHeader
        title="Team"
        description="Invite teammates into your shared inbox and decide who can manage the workspace."
      />

      <div className="d-team-layout">
        <div className="d-team-col d-team-col-main">
          <section className="d-panel d-team-panel" aria-labelledby="team-members-title">
            <div className="d-team-panel-head">
              <div>
                <h2 id="team-members-title">Members</h2>
                <p>
                  {status === 'ready'
                    ? `${memberCount} ${memberCount === 1 ? 'person' : 'people'} in ${me.workspace.name}.`
                    : `People with access to ${me.workspace.name}.`}
                </p>
              </div>
            </div>

            {status === 'loading' ? (
              <div className="d-team-skeleton" role="status" aria-live="polite">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="d-team-skeleton-row">
                    <span className="d-team-skel d-team-skel-avatar" />
                    <span className="d-team-skel-lines">
                      <i className="d-team-skel d-team-skel-line" />
                      <i className="d-team-skel d-team-skel-line d-team-skel-line-short" />
                    </span>
                  </div>
                ))}
                <span className="d-sr-only">Loading team...</span>
              </div>
            ) : status === 'error' ? (
              <div className="d-team-message" role="alert">
                <span className="d-team-message-icon" aria-hidden="true">
                  <TriangleAlert size={20} />
                </span>
                <strong>We could not load your team</strong>
                <p>{loadError}</p>
                <ActionButton variant="secondary" size="sm" icon={RefreshCw} onClick={() => setReloadKey((key) => key + 1)}>
                  Try again
                </ActionButton>
              </div>
            ) : members.length === 0 ? (
              <div className="d-team-empty">
                <span className="d-team-empty-icon" aria-hidden="true">
                  <UserPlus size={18} />
                </span>
                <div>
                  <strong>No members yet</strong>
                  <span>Reload the page to check again.</span>
                </div>
              </div>
            ) : (
              <>
                {memberError ? (
                  <InlineNotice tone="error" onDismiss={() => setMemberError(null)}>
                    {memberError}
                  </InlineNotice>
                ) : null}
                <ul className="d-team-members" aria-label="Team members">
                  {members.map((member) => {
                    const busy = busyMemberId === member.id
                    return (
                      <li key={member.id} className="d-team-member">
                        <Avatar name={member.name} tone={avatarTone(member.name)} />
                        <div className="d-team-member-text">
                          <div className="d-team-member-name">
                            <strong>{member.name}</strong>
                            {member.isYou ? <span className="d-team-you">You</span> : null}
                          </div>
                          <span className="d-team-member-email">{member.email}</span>
                          <span className="d-team-member-meta">Joined {formatDate(member.joinedAt)}</span>
                        </div>
                        <div className="d-team-member-side">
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
                          {canManage && member.role !== 'OWNER' && !member.isYou ? (
                            <button
                              type="button"
                              className="d-btn d-btn-ghost-danger d-btn-sm d-team-remove"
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
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </>
            )}
          </section>

          <section className="d-panel d-team-panel" aria-labelledby="team-invites-title">
            <div className="d-team-panel-head">
              <div>
                <h2 id="team-invites-title">Pending invites</h2>
                <p>Open invites for {me.workspace.name}. Copy a link or revoke one you no longer need.</p>
              </div>
            </div>

            {status === 'loading' ? (
              <div className="d-team-skeleton" role="status" aria-live="polite">
                <div className="d-team-skeleton-row">
                  <span className="d-team-skel d-team-skel-avatar" />
                  <span className="d-team-skel-lines">
                    <i className="d-team-skel d-team-skel-line" />
                    <i className="d-team-skel d-team-skel-line d-team-skel-line-short" />
                  </span>
                </div>
              </div>
            ) : status === 'error' ? (
              <p className="d-team-muted">Invites will show up here once your team loads.</p>
            ) : (
              <>
                {inviteActionError ? (
                  <InlineNotice tone="error" onDismiss={() => setInviteActionError(null)}>
                    {inviteActionError}
                  </InlineNotice>
                ) : null}
                {visibleInvites.length === 0 ? (
                  <div className="d-team-empty">
                    <span className="d-team-empty-icon" aria-hidden="true">
                      <Mail size={18} />
                    </span>
                    <div>
                      <strong>No pending invites</strong>
                      <span>
                        {isPro && canManage
                          ? 'Send an invite and its link will wait here until your teammate joins.'
                          : 'Open invites will show up here.'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <ul className="d-team-invites" aria-label="Pending invites">
                    {visibleInvites.map((invite) => {
                      const expired = invite.status === 'expired'
                      return (
                        <li key={invite.id} className={cx('d-team-invite', expired && 'is-expired')}>
                          <span className="d-team-invite-glyph" aria-hidden="true">
                            <Mail size={16} />
                          </span>
                          <div className="d-team-invite-text">
                            <strong>{invite.email}</strong>
                            <span className="d-team-invite-meta">
                              <StatusPill tone={invite.role === 'ADMIN' ? 'lilac' : 'neutral'}>
                                {ROLE_LABEL[invite.role] ?? invite.role}
                              </StatusPill>
                              {expired ? (
                                <StatusPill tone="coral">Expired</StatusPill>
                              ) : (
                                <span>Expires {formatDate(invite.expiresAt)}</span>
                              )}
                            </span>
                          </div>
                          <div className="d-team-invite-actions">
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
                                <span>
                                  {busyInviteId === invite.id ? 'Working...' : expired ? 'Clear' : 'Revoke'}
                                </span>
                              </button>
                            ) : null}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </>
            )}
          </section>
        </div>

        <aside className="d-team-col d-team-col-side" aria-label="Invite and roles">
          {isPro ? (
            <section className="d-panel d-team-panel d-team-invite-panel" aria-labelledby="team-invite-title">
              <div className="d-team-panel-head">
                <div>
                  <h2 id="team-invite-title">Invite a teammate</h2>
                  <p>They join {me.workspace.name} with access to the shared inbox.</p>
                </div>
              </div>
              {canManage ? (
                <form className="d-team-invite-form" onSubmit={handleInvite} noValidate>
                  <Field
                    label="Email"
                    htmlFor={emailId}
                    error={emailError}
                    hint="We email them a join link. You can also copy it once it is created."
                  >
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
                      aria-describedby={emailError ? `${emailId}-error` : undefined}
                      required
                    />
                  </Field>
                  <Field
                    label="Role"
                    htmlFor={roleId}
                    hint={
                      role === 'ADMIN'
                        ? 'Admins can invite, remove teammates, and change member roles.'
                        : 'Members work in the shared inbox, projects, and integrations. They cannot manage the team.'
                    }
                  >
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
                  {inviteError ? (
                    <div className="auth-alert" role="alert">
                      <TriangleAlert size={16} aria-hidden="true" />
                      <span>{inviteError}</span>
                    </div>
                  ) : null}
                  <ActionButton
                    type="submit"
                    variant="primary"
                    icon={UserPlus}
                    loading={inviting}
                    className="d-team-invite-submit"
                  >
                    {inviting ? 'Sending invite...' : 'Send invite'}
                  </ActionButton>
                </form>
              ) : (
                <InlineNotice tone="info" title="Only owners and admins can invite">
                  Ask a workspace owner or admin to send an invite.
                </InlineNotice>
              )}
            </section>
          ) : (
            <section className="d-panel d-team-upgrade" aria-labelledby="team-upgrade-title">
              <span className="d-team-upgrade-icon" aria-hidden="true">
                <Sparkles size={20} />
              </span>
              <p className="d-eyebrow">Pro</p>
              <h2 id="team-upgrade-title">Team is included in Pro</h2>
              <p className="d-team-upgrade-copy">
                Invite teammates into one shared inbox, share projects and integrations, and decide who can manage
                the team.
              </p>
              <ul className="d-team-upgrade-list">
                <li>
                  <Check size={14} aria-hidden="true" />
                  Unlimited teammates
                </li>
                <li>
                  <Check size={14} aria-hidden="true" />
                  Admin and member roles
                </li>
                <li>
                  <Check size={14} aria-hidden="true" />
                  Shared inbox, projects, and integrations
                </li>
              </ul>
              <Link to="/app/billing" className="d-btn d-btn-primary d-btn-sm d-team-upgrade-cta">
                Upgrade to Pro
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </section>
          )}

          <section className="d-team-roles" aria-labelledby="team-roles-title">
            <h3 id="team-roles-title">
              <ShieldCheck size={15} aria-hidden="true" />
              Roles at a glance
            </h3>
            <dl>
              <div>
                <dt>Owner</dt>
                <dd>The workspace creator. Full access to team, billing, and every project.</dd>
              </div>
              <div>
                <dt>Admin</dt>
                <dd>Can invite and remove teammates and switch member roles.</dd>
              </div>
              <div>
                <dt>Member</dt>
                <dd>Works in the shared inbox, projects, and integrations.</dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(pendingRemove)}
        title={pendingRemove ? `Remove ${pendingRemove.name}?` : 'Remove member?'}
        description={
          pendingRemove
            ? `${pendingRemove.name} will lose access to ${me.workspace.name}, including the shared inbox, projects, and integrations. You can invite them again later.`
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
