import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowRight, Check, LogOut, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'

import { AuthBoot, AuthShell } from '../components/dashboard/AuthShell'
import { cx, formatDate, initials } from '../components/dashboard/format'
import { ActionButton, InlineNotice, StatusPill } from '../components/dashboard/ui'
import {
  ApiError,
  acceptInvite,
  errorMessage,
  getInvite,
  logout,
  type InviteInfo,
  type InviteRole,
} from '../lib/dashboard-client'

export const Route = createFileRoute('/invite/$token')({
  head: () => ({
    meta: [
      { title: 'Join your team | Pinloom' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: InvitePage,
})

function roleLabel(role: InviteRole | string): string {
  return String(role).toUpperCase() === 'ADMIN' ? 'Admin' : 'Member'
}

function sameEmail(a: string | null | undefined, b: string | null | undefined): boolean {
  return Boolean(a && b) && a!.trim().toLowerCase() === b!.trim().toLowerCase()
}

function InvitePage() {
  const { token } = Route.useParams()
  const navigate = useNavigate()
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [info, setInfo] = useState<InviteInfo | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [accepting, setAccepting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [switching, setSwitching] = useState(false)

  useEffect(() => {
    let cancelled = false
    setState('loading')
    setLoadError(null)
    setNotFound(false)
    setActionError(null)
    getInvite(token)
      .then((result) => {
        if (cancelled) return
        if (!result) {
          setInfo(null)
          setNotFound(true)
          setState('ready')
          return
        }
        setInfo(result)
        setState('ready')
      })
      .catch((error) => {
        if (cancelled) return
        setLoadError(errorMessage(error, 'We could not check this invite. Check your connection and try again.'))
        setState('error')
      })
    return () => {
      cancelled = true
    }
  }, [token, reloadKey])

  async function handleAccept() {
    if (accepting) return
    setAccepting(true)
    setActionError(null)
    try {
      await acceptInvite(token)
      window.location.assign('/app')
    } catch (error) {
      setAccepting(false)
      if (
        error instanceof ApiError &&
        (error.code === 'invite_accepted' ||
          error.code === 'invite_expired' ||
          error.code === 'invite_revoked' ||
          error.code === 'invite_not_found' ||
          error.code === 'email_mismatch')
      ) {
        setReloadKey((key) => key + 1)
        return
      }
      if (error instanceof ApiError && error.status === 401) {
        setReloadKey((key) => key + 1)
        return
      }
      setActionError(errorMessage(error, 'We could not accept this invite. Try again.'))
    }
  }

  async function handleSwitchAccount(next: 'login' | 'signup') {
    if (switching) return
    setSwitching(true)
    try {
      await logout()
    } catch {
      // Even if the sign out request fails, send them to the auth page with the invite intact.
    }
    const inviteEmail = info?.invite.email
    if (next === 'signup') {
      navigate({ to: '/signup', search: inviteEmail ? { invite: token, email: inviteEmail } : { invite: token } })
    } else {
      navigate({ to: '/login', search: inviteEmail ? { invite: token, email: inviteEmail } : { invite: token } })
    }
  }

  if (state === 'loading') return <AuthBoot label="Checking your invite..." />

  if (state === 'error') {
    return (
      <AuthShell
        title="Invite"
        subtitle="We could not check this invite right now."
        footer={
          <p>
            Back to <Link to="/" className="auth-link">pinloom home</Link>
          </p>
        }
      >
        <div className="auth-form">
          <div className="auth-alert" role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            className="d-btn d-btn-primary auth-submit"
            onClick={() => setReloadKey((key) => key + 1)}
          >
            <span>Try again</span>
          </button>
        </div>
      </AuthShell>
    )
  }

  if (notFound || !info) {
    return (
      <AuthShell
        title="Invite not found"
        subtitle="This invite link is not valid. It may have been replaced, or the link was copied wrong. Ask your teammate for a fresh invite."
        footer={
          <p>
            Back to <Link to="/" className="auth-link">pinloom home</Link>
          </p>
        }
      >
        <div className="auth-form">
          <Link to="/login" className="d-btn d-btn-primary auth-submit">
            <span>Sign in</span>
          </Link>
          <Link to="/" className="d-btn d-btn-secondary auth-submit">
            <span>Back to Pinloom</span>
          </Link>
        </div>
      </AuthShell>
    )
  }

  const { invite } = info
  const signedInEmail = info.signedInEmail
  const signedIn = Boolean(signedInEmail)
  const inviter = invite.inviterName || 'A teammate'
  const role = roleLabel(invite.role)
  const workspace = invite.workspaceName || 'the team'
  const emailMatches = sameEmail(signedInEmail, invite.email)

  const detail = (
    <div className="d-invite-card">
      <div className="d-invite-who">
        <span className="d-invite-glyph" aria-hidden="true">
          {initials(workspace)}
        </span>
        <div className="d-invite-who-text">
          <strong>{workspace}</strong>
          <span>{inviter} invited you</span>
        </div>
      </div>
      <dl className="d-invite-facts">
        <div>
          <dt>Role</dt>
          <dd>
            <StatusPill tone={invite.role === 'ADMIN' ? 'lilac' : 'neutral'}>{role}</StatusPill>
          </dd>
        </div>
        <div>
          <dt>Invited email</dt>
          <dd>{invite.email}</dd>
        </div>
        <div>
          <dt>Expires</dt>
          <dd>{formatDate(invite.expiresAt)}</dd>
        </div>
      </dl>
    </div>
  )

  const homeFooter = (
    <p>
      Back to <Link to="/" className="auth-link">pinloom home</Link>
    </p>
  )

  if (invite.accepted) {
    return (
      <AuthShell
        title="Invite already accepted"
        subtitle={`${inviter} invited you to ${workspace}. This invite has already been used.`}
        footer={homeFooter}
      >
        <div className="auth-form">
          {detail}
          {signedIn ? (
            <Link to="/app" className="d-btn d-btn-primary auth-submit">
              <span>Open Pinloom</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          ) : (
            <Link to="/login" className="d-btn d-btn-primary auth-submit">
              <span>Sign in</span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          )}
        </div>
      </AuthShell>
    )
  }

  if (invite.revoked) {
    return (
      <AuthShell
        title="Invite revoked"
        subtitle={`This invite to ${workspace} was revoked. Ask ${inviter} for a new one.`}
        footer={homeFooter}
      >
        <div className="auth-form">
          {detail}
          {signedIn ? (
            <Link to="/app" className="d-btn d-btn-primary auth-submit">
              <span>Open your dashboard</span>
            </Link>
          ) : (
            <Link to="/login" className="d-btn d-btn-primary auth-submit">
              <span>Sign in</span>
            </Link>
          )}
          <Link to="/" className="d-btn d-btn-secondary auth-submit">
            <span>Back to Pinloom</span>
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (invite.expired) {
    return (
      <AuthShell
        title="Invite expired"
        subtitle={`This invite to ${workspace} expired on ${formatDate(invite.expiresAt)}. Ask ${inviter} for a new invite.`}
        footer={homeFooter}
      >
        <div className="auth-form">
          {detail}
          {signedIn ? (
            <Link to="/app" className="d-btn d-btn-primary auth-submit">
              <span>Open your dashboard</span>
            </Link>
          ) : (
            <Link to="/login" className="d-btn d-btn-primary auth-submit">
              <span>Sign in</span>
            </Link>
          )}
          <Link to="/" className="d-btn d-btn-secondary auth-submit">
            <span>Back to Pinloom</span>
          </Link>
        </div>
      </AuthShell>
    )
  }

  if (!signedIn) {
    return (
      <AuthShell
        title={`Join ${workspace}`}
        subtitle={`${inviter} invited you to join as ${role} on Pinloom. Use ${invite.email} when you create your account or sign in.`}
        footer={homeFooter}
      >
        <div className="auth-form">
          {detail}
          <Link
            to="/signup"
            search={{ invite: token, email: invite.email }}
            className="d-btn d-btn-primary auth-submit"
          >
            <span>Create account</span>
            <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <Link to="/login" search={{ invite: token, email: invite.email }} className="d-btn d-btn-secondary auth-submit">
            <span>Sign in instead</span>
          </Link>
          <p className="auth-hint d-invite-hint">
            Already have a Pinloom account? Sign in with {invite.email} and accept the invite in one click.
          </p>
        </div>
      </AuthShell>
    )
  }

  if (!emailMatches) {
    return (
      <AuthShell
        title="This invite is for a different email"
        subtitle={`${inviter} invited ${invite.email} to join ${workspace}, but you are signed in as ${signedInEmail}.`}
        footer={
          <p>
            Or <Link to="/app" className="auth-link">go to your dashboard</Link> with your current account.
          </p>
        }
      >
        <div className="auth-form">
          {detail}
          <InlineNotice tone="warning" title="Wrong account">
            <span>
              Sign out and continue with {invite.email}, or create an account with that email to join {workspace}.
            </span>
          </InlineNotice>
          <ActionButton
            variant="primary"
            className="auth-submit"
            icon={LogOut}
            loading={switching}
            onClick={() => void handleSwitchAccount('login')}
          >
            <span>Sign out and switch account</span>
          </ActionButton>
          <button
            type="button"
            className={cx('d-btn d-btn-secondary auth-submit')}
            onClick={() => void handleSwitchAccount('signup')}
            disabled={switching}
          >
            <span>Create account with this email</span>
          </button>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell
      title={`Join ${workspace}`}
      subtitle={`You are signed in as ${signedInEmail}. Accept the invite to join the shared inbox as ${role}.`}
      footer={
        <p>
          Not you?{' '}
          <button type="button" className="d-linkbtn auth-link" onClick={() => void handleSwitchAccount('login')} disabled={switching}>
            Sign out
          </button>
        </p>
      }
    >
      <div className="auth-form">
        {detail}
        {actionError ? (
          <div className="auth-alert" role="alert">
            <TriangleAlert size={16} aria-hidden="true" />
            <span>{actionError}</span>
          </div>
        ) : null}
        <ActionButton
          variant="primary"
          className="auth-submit"
          icon={Check}
          loading={accepting}
          onClick={() => void handleAccept()}
        >
          <span>{accepting ? 'Joining...' : `Accept invite`}</span>
        </ActionButton>
        <p className="auth-hint d-invite-hint">
          After you accept, {workspace} opens with the shared inbox, projects, and integrations.
        </p>
      </div>
    </AuthShell>
  )
}
