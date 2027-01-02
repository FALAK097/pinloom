import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  History,
  Link2,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Trash2,
  TriangleAlert,
  User,
} from 'lucide-react'
import { useEffect, useId, useMemo, useState, useSyncExternalStore, type FormEvent } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx, formatShortDate, initials, prettyUrl, projectTileColor, reviewLinkState } from '../components/dashboard/format'
import { buildProjectFixPacket } from '../components/dashboard/fix-packet'
import { FirstReviewChecklist } from '../components/dashboard/FirstReviewChecklist'
import { MobileReviewKit } from '../components/dashboard/MobileReviewKit'
import { groupNotesByPage } from '../components/dashboard/note-groups'
import { NoteCard, NoteDrawer, NoteListSkeleton } from '../components/dashboard/notes'
import { ProjectFormModal } from '../components/dashboard/ProjectFormModal'
import { SendClientModal } from '../components/dashboard/SendClientModal'
import {
  ConfirmDialog,
  CopyButton,
  Field,
  InlineNotice,
  Spinner,
  StatusPill,
} from '../components/dashboard/ui'
import {
  ApiError,
  checkProjectInstall,
  createCheckout,
  createReviewLink,
  deleteProject,
  errorMessage,
  getProject,
  isMeActive,
  listNotes,
  revokeReviewLink,
  type BillingInterval,
  type InstallCheck,
  type Note,
  type ProjectDetail,
  type ReviewLink,
} from '../lib/dashboard-client'
import { PLATFORM_RECIPES, recipeForPlatform } from '../lib/install-recipes'

export const Route = createFileRoute('/app/projects/$projectId')({
  head: () => ({
    meta: [{ title: 'Project setup | Pinloom' }],
  }),
  component: ProjectDetailPage,
})

const WIDGET_SCRIPT_BASE = 'https://pinloom.morrowoodstudio.dev/widget.js'

const noopSubscribe = () => () => {}

function useClientOrigin(): string {
  return useSyncExternalStore(noopSubscribe, () => window.location.origin, () => '')
}

function resolveLinkUrl(link: ReviewLink, origin: string): string {
  const raw = link.url?.trim()
  if (raw) {
    if (/^https?:\/\//i.test(raw)) return raw
    if (raw.startsWith('/')) {
      return origin ? `${origin}${raw}` : raw
    }
  }
  if (link.token) {
    return `${origin}/r/${link.token}`
  }
  return ''
}

function ProjectDetailPage() {
  const { projectId } = Route.useParams()
  const navigate = useNavigate()
  const { me, notify } = useDashboard()
  const labelId = useId()
  const clientId = useId()
  const isActive = isMeActive(me)

  const origin = useClientOrigin()
  const [detail, setDetail] = useState<ProjectDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notFound, setNotFound] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const [label, setLabel] = useState('')
  const [clientName, setClientName] = useState('')
  const [expiresDays, setExpiresDays] = useState('')
  const [password, setPassword] = useState('')
  const [creating, setCreating] = useState(false)
  const [linkError, setLinkError] = useState<string | null>(null)
  const [linkUpgrade, setLinkUpgrade] = useState(false)
  const [newestLinkId, setNewestLinkId] = useState<string | null>(null)
  const [revokeConfirmId, setRevokeConfirmId] = useState<string | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)
  const [linkActionError, setLinkActionError] = useState<string | null>(null)

  const [notes, setNotes] = useState<Note[]>([])
  const [notesLoading, setNotesLoading] = useState(true)
  const [notesError, setNotesError] = useState<string | null>(null)
  const [notesKey, setNotesKey] = useState(0)
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null)
  const [groupByPage, setGroupByPage] = useState(false)

  const [sendOpen, setSendOpen] = useState(false)
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [checkoutError, setCheckoutError] = useState<string | null>(null)
  const [checkBusy, setCheckBusy] = useState(false)
  const [checkResult, setCheckResult] = useState<InstallCheck | null>(null)
  const [checkError, setCheckError] = useState<string | null>(null)
  const [installVerified, setInstallVerified] = useState(false)
  const [showRecipes, setShowRecipes] = useState(false)
  const [recipePlatform, setRecipePlatform] = useState('wordpress')

  useEffect(() => {
    try {
      setInstallVerified(window.localStorage.getItem(`pinloom_install_ok:${projectId}`) === '1')
    } catch {
      setInstallVerified(false)
    }
  }, [projectId])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    setNotFound(false)
    setDetail(null)
    setNotes([])
    setSelectedNoteId(null)
    setNewestLinkId(null)
    setLinkError(null)
    setLinkUpgrade(false)
    setCheckResult(null)
    setCheckError(null)
    setSendOpen(false)
    getProject(projectId)
      .then((data) => {
        if (cancelled) return
        setDetail(data)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true)
        } else {
          setError(errorMessage(err, 'We could not load this project. Try again.'))
        }
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [projectId, reloadKey])

  const loadedProjectId = detail?.project.id ?? null

  useEffect(() => {
    if (!loadedProjectId) return
    let cancelled = false
    setNotesLoading(true)
    setNotesError(null)
    listNotes({ projectId: loadedProjectId, status: 'all', limit: 100 })
      .then((list) => {
        if (cancelled) return
        setNotes(list)
        setNotesLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setNotesError(errorMessage(err, 'We could not load notes for this project.'))
        setNotesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [loadedProjectId, notesKey])

  const selectedNote = useMemo(
    () => notes.find((note) => note.id === selectedNoteId) ?? null,
    [notes, selectedNoteId],
  )

  function handleNoteUpdate(updated: Note) {
    const previous = notes.find((note) => note.id === updated.id)
    setNotes((current) => current.map((note) => (note.id === updated.id ? updated : note)))
    if (previous && previous.status !== updated.status) {
      const delta = updated.status === 'RESOLVED' ? -1 : 1
      setDetail((current) =>
        current
          ? {
              ...current,
              project: { ...current.project, openNotes: Math.max(0, current.project.openNotes + delta) },
            }
          : current,
      )
    }
  }

  async function handleCreateLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (creating || !detail) return
    setCreating(true)
    setLinkError(null)
    setLinkUpgrade(false)
    try {
      const daysNum = expiresDays.trim() ? Math.trunc(Number(expiresDays)) : undefined
      const link = await createReviewLink(projectId, {
        label: label.trim() || undefined,
        clientName: clientName.trim() || undefined,
        expiresInDays: daysNum && Number.isFinite(daysNum) && daysNum > 0 ? Math.min(3650, daysNum) : undefined,
        password: password.trim() || undefined,
      })
      const ready: ReviewLink = { ...link, url: resolveLinkUrl(link, origin) || link.url }
      setDetail((current) =>
        current
          ? {
              ...current,
              project: { ...current.project, reviewLinksCount: current.project.reviewLinksCount + 1 },
              reviewLinks: [ready, ...current.reviewLinks],
            }
          : current,
      )
      setNewestLinkId(ready.id)
      setRevokeConfirmId(null)
      setLabel('')
      setClientName('')
      setExpiresDays('')
      setPassword('')
      notify('Review link created. Copy it and send it to your client.', 'success')
    } catch (err) {
      setLinkUpgrade(err instanceof ApiError && (err.status === 402 || err.upgrade))
      setLinkError(errorMessage(err, 'We could not create the review link. Try again.'))
    } finally {
      setCreating(false)
    }
  }

  async function handleRevoke(linkId: string) {
    if (revokingId) return
    setRevokingId(linkId)
    setLinkActionError(null)
    try {
      await revokeReviewLink(linkId)
      setDetail((current) =>
        current
          ? {
              ...current,
              reviewLinks: current.reviewLinks.map((link) =>
                link.id === linkId ? { ...link, revokedAt: new Date().toISOString() } : link,
              ),
            }
          : current,
      )
      setRevokeConfirmId(null)
      if (newestLinkId === linkId) setNewestLinkId(null)
      notify('Review link revoked. Clients can no longer open it.', 'success')
    } catch (err) {
      setLinkActionError(errorMessage(err, 'We could not revoke that link. Try again.'))
    } finally {
      setRevokingId(null)
    }
  }

  async function handleCheckInstall() {
    if (checkBusy) return
    setCheckBusy(true)
    setCheckError(null)
    try {
      const result = await checkProjectInstall(projectId)
      setCheckResult(result)
      if (result.ok) {
        setInstallVerified(true)
        try {
          window.localStorage.setItem(`pinloom_install_ok:${projectId}`, '1')
        } catch {
          // localStorage may be unavailable
        }
      }
      if (result.platform && result.platform !== 'custom') setRecipePlatform(result.platform)
    } catch (err) {
      setCheckError(errorMessage(err, 'We could not check installation. Try again in a moment.'))
    } finally {
      setCheckBusy(false)
    }
  }

  async function handleUnlock(interval: BillingInterval) {
    if (checkoutBusy) return
    setCheckoutBusy(true)
    setCheckoutError(null)
    try {
      const { checkoutUrl } = await createCheckout('pro', interval)
      window.location.assign(checkoutUrl)
    } catch (err) {
      setCheckoutError(errorMessage(err, 'We could not start checkout. Try again in a moment.'))
      setCheckoutBusy(false)
    }
  }

  async function handleDelete() {
    if (!detail || deleting) return
    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteProject(detail.project.id)
      notify('Project deleted.', 'success')
      await navigate({ to: '/app/projects', replace: true })
    } catch (err) {
      setDeleteError(errorMessage(err, 'We could not delete the project. Try again.'))
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="d-page" aria-busy="true" aria-label="Loading project">
        <span className="d-skel d-skel-line" style={{ width: 110, height: 14 }} />
        <div className="d-skel-row" style={{ marginTop: 20 }}>
          <span className="d-skel d-skel-glyph" />
          <div className="d-skel-stack">
            <span className="d-skel d-skel-line" style={{ width: 220, height: 24 }} />
            <span className="d-skel d-skel-line" style={{ width: 160, height: 12 }} />
          </div>
        </div>
        <div className="d-skel" style={{ height: 320, borderRadius: 22, marginTop: 26 }} />
        <div className="d-skel" style={{ height: 190, borderRadius: 22, marginTop: 20 }} />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="d-page">
        <Link to="/app/projects" className="d-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          All projects
        </Link>
        <div className="d-state-card">
          <span className="d-state-icon d-state-icon-butter" aria-hidden="true">
            <TriangleAlert size={22} />
          </span>
          <h2>Project not found</h2>
          <p>It may have been deleted, or the link is out of date.</p>
          <div className="d-state-actions">
            <Link to="/app/projects" className="d-btn d-btn-primary d-btn-sm">
              Back to projects
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="d-page">
        <Link to="/app/projects" className="d-back-link">
          <ArrowLeft size={15} aria-hidden="true" />
          All projects
        </Link>
        <div className="d-state-card" role="alert">
          <span className="d-state-icon d-state-icon-coral" aria-hidden="true">
            <TriangleAlert size={22} />
          </span>
          <h2>We could not load this project</h2>
          <p>{error ?? 'Try again in a moment.'}</p>
          <div className="d-state-actions">
            <button
              type="button"
              className="d-btn d-btn-primary d-btn-sm"
              onClick={() => setReloadKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        </div>
      </div>
    )
  }

  const { project, reviewLinks } = detail
  const tileColor = projectTileColor(project)
  const snippet = `<script src="${WIDGET_SCRIPT_BASE}" data-pinloom-key="${project.publicKey}" defer></script>`
  const activeLinks = reviewLinks.filter((link) => reviewLinkState(link) === 'active')
  const latestActive = activeLinks[0] ?? null
  const latestActiveUrl = latestActive ? resolveLinkUrl(latestActive, origin) : ''
  const openNotes = notes.filter((note) => note.status === 'OPEN')
  const fixPacket = openNotes.length > 0 ? buildProjectFixPacket(openNotes, project.name) : ''
  const recipe = recipeForPlatform(recipePlatform)
  const checkPlatformLabel = checkResult ? recipeForPlatform(checkResult.platform).label : ''

  const linkForm = (
    <form className="d-link-form" onSubmit={handleCreateLink}>
      <Field label="Label" htmlFor={labelId} optional hint="For you, like Homepage round 1.">
        <input
          id={labelId}
          className="d-input"
          type="text"
          value={label}
          onChange={(event) => setLabel(event.target.value)}
          placeholder="Homepage review"
          maxLength={80}
          disabled={creating}
          autoComplete="off"
        />
      </Field>
      <Field label="Client name" htmlFor={clientId} optional hint="Shown on notes so you know who wrote them.">
        <input
          id={clientId}
          className="d-input"
          type="text"
          value={clientName}
          onChange={(event) => setClientName(event.target.value)}
          placeholder="Dana at Acme"
          maxLength={80}
          disabled={creating}
          autoComplete="off"
        />
      </Field>
      <Field label="Expires in" htmlFor={`${labelId}-expiry`} optional hint="Leave blank to keep the link active until you revoke it.">
        <input
          id={`${labelId}-expiry`}
          className="d-input"
          type="number"
          min={1}
          max={3650}
          inputMode="numeric"
          value={expiresDays}
          onChange={(event) => setExpiresDays(event.target.value)}
          placeholder="30"
          disabled={creating}
        />
      </Field>
      <Field label="Password" htmlFor={`${labelId}-password`} optional hint="Clients must enter this password before opening the review.">
        <input
          id={`${labelId}-password`}
          className="d-input"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          placeholder="Optional"
          minLength={4}
          maxLength={100}
          autoComplete="new-password"
          disabled={creating}
        />
      </Field>
      <button type="submit" className="d-btn d-btn-primary d-link-submit" disabled={creating}>
        {creating ? <Spinner size={15} /> : <Plus size={16} aria-hidden="true" />}
        <span>{creating ? 'Creating...' : 'Create review link'}</span>
      </button>
    </form>
  )

  return (
    <div className="d-page">
      <Link to="/app/projects" className="d-back-link">
        <ArrowLeft size={15} aria-hidden="true" />
        All projects
      </Link>

      <header className="d-project-head">
        <div className="d-project-head-main">
          <span className="d-project-glyph d-project-glyph-lg" style={{ background: tileColor }} aria-hidden="true">
            {initials(project.name).slice(0, 1)}
          </span>
          <div className="d-project-head-text">
            <h1 className="d-page-title">{project.name}</h1>
            <div className="d-project-head-meta">
              {project.siteUrl ? (
                <a href={project.siteUrl} target="_blank" rel="noreferrer" className="d-project-url d-project-url-lg">
                  <span>{prettyUrl(project.siteUrl)}</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              ) : (
                <span className="d-muted">No site URL</span>
              )}
              <span className="d-meta-dot" aria-hidden="true" />
              <span>{project.openNotes} open</span>
              <span className="d-meta-dot" aria-hidden="true" />
              <span>{project.totalNotes} total notes</span>
              {detail.verification.verifiedFixed > 0 ? (
                <>
                  <span className="d-meta-dot" aria-hidden="true" />
                  <span>{detail.verification.verifiedFixed} confirmed fixed</span>
                </>
              ) : null}
              {detail.verification.stillBroken > 0 ? (
                <>
                  <span className="d-meta-dot" aria-hidden="true" />
                  <span>{detail.verification.stillBroken} still broken</span>
                </>
              ) : null}
            </div>
          </div>
        </div>
        <div className="d-project-head-actions">
          <button
            type="button"
            className="d-btn d-btn-primary d-btn-sm"
            onClick={() => {
              setCheckoutError(null)
              setSendOpen(true)
            }}
            disabled={!latestActiveUrl}
            title={latestActiveUrl ? 'Send this review link to your client' : 'Create a review link first'}
          >
            <Send size={14} aria-hidden="true" />
            Send to client
          </button>
          <button type="button" className="d-btn d-btn-secondary d-btn-sm" onClick={() => setEditOpen(true)}>
            <Pencil size={14} aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            className="d-btn d-btn-ghost d-btn-sm d-btn-ghost-danger"
            onClick={() => {
              setDeleteError(null)
              setDeleteOpen(true)
            }}
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        </div>
      </header>

      {detail.signoff ? (
        <div
          className={cx(
            'd-signoff-banner',
            detail.signoff.decision === 'approved' ? 'is-approved' : 'is-changes',
          )}
          role="status"
        >
          <div className="d-signoff-banner-main">
            <strong>
              {detail.signoff.decision === 'approved'
                ? 'Client approved this round'
                : 'Client requested changes'}
            </strong>
            <span>
              {detail.signoff.reviewerName || 'Client'}
              {detail.signoff.createdAt ? ` · ${formatShortDate(detail.signoff.createdAt)}` : ''}
              {` · ${detail.signoff.resolvedNoteCount} of ${detail.signoff.totalNoteCount} resolved at sign-off`}
              {detail.signoff.device ? ` · ${detail.signoff.device}` : ''}
            </span>
          </div>
          {detail.signoff.comment ? <p>{detail.signoff.comment}</p> : null}
          {detail.signoff.id ? (
            <div className="d-signoff-export">
              <a
                className="d-btn d-btn-secondary d-btn-xs"
                href={`/api/app/projects/${encodeURIComponent(project.id)}/receipts/${encodeURIComponent(detail.signoff.id)}?format=md`}
                download
              >
                <FileText size={13} aria-hidden="true" />
                Export Markdown
              </a>
              <a
                className="d-btn d-btn-ghost d-btn-xs"
                href={`/receipt/${encodeURIComponent(project.id)}/${encodeURIComponent(detail.signoff.id)}`}
                target="_blank"
                rel="noreferrer"
              >
                <FileText size={13} aria-hidden="true" />
                Print / Save PDF
              </a>
            </div>
          ) : null}
        </div>
      ) : detail.verification.pendingVerification > 0 ? (
        <div className="d-signoff-banner" role="status">
          <div className="d-signoff-banner-main">
            <strong>Waiting on client verification</strong>
            <span>
              {detail.verification.pendingVerification}{' '}
              {detail.verification.pendingVerification === 1 ? 'resolved note needs' : 'resolved notes need'} a quick
              client check. Send the status link so they can confirm.
            </span>
          </div>
        </div>
      ) : null}

      {detail.roundHistory.length > 0 ? (
        <section className="d-round-history" aria-labelledby="round-history-title">
          <div className="d-round-history-head">
            <History size={16} aria-hidden="true" />
            <div>
              <h2 id="round-history-title">Round history</h2>
              <p>Versioned snapshots captured at each client sign-off.</p>
            </div>
          </div>
          <ol className="d-round-history-list">
            {detail.roundHistory.slice(0, 5).map((entry) => (
              <li key={entry.id} className="d-round-history-item">
                <div className="d-round-history-title">
                  <strong>v{entry.version}</strong>
                  <StatusPill tone={entry.decision === 'approved' ? 'resolved' : 'coral'}>
                    {entry.decision === 'approved' ? 'Approved' : 'Changes requested'}
                  </StatusPill>
                  <span>{entry.reviewerName || 'Client'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatShortDate(entry.createdAt)}</span>
                </div>
                <div className="d-round-history-diff">
                  <span>{entry.noteCount} notes</span>
                  {entry.diff.added > 0 ? <span className="is-added">+{entry.diff.added} added</span> : null}
                  {entry.diff.resolved > 0 ? <span className="is-fixed">{entry.diff.resolved} resolved</span> : null}
                  {entry.diff.reopened > 0 ? <span className="is-broken">{entry.diff.reopened} reopened</span> : null}
                  {entry.diff.verifiedFixed > 0 ? <span className="is-fixed">{entry.diff.verifiedFixed} verified</span> : null}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {latestActiveUrl ? (
        <MobileReviewKit
          projectName={project.name}
          reviewUrl={latestActiveUrl}
          statusUrl={latestActive?.statusUrl ?? latestActiveUrl.replace('/r/', '/status/')}
        />
      ) : null}

      <FirstReviewChecklist
        hasNotes={project.totalNotes > 0}
        installVerified={installVerified}
        checkBusy={checkBusy}
        onCheckInstall={() => void handleCheckInstall()}
        onSend={() => {
          setCheckoutError(null)
          setSendOpen(true)
        }}
      />

      <section className="d-setup" aria-labelledby="setup-title">
        <div className="d-setup-head">
          <h2 id="setup-title">Set up this project</h2>
        </div>

        <ol className="d-steps">
          <li className="d-step">
            <span className="d-step-num" aria-hidden="true">
              1
            </span>
            <div className="d-step-body">
              <h3>Add the script</h3>
              <p>
                Paste this before <code>&lt;/body&gt;</code> on the pages you want reviewed.
              </p>
              <div className="d-snippet">
                <pre>
                  <code>{snippet}</code>
                </pre>
                <CopyButton value={snippet} label="Copy script" copiedLabel="Copied" variant="secondary" size="sm" />
              </div>
              <div className="d-setup-tools">
                <button
                  type="button"
                  className="d-btn d-btn-secondary d-btn-sm"
                  onClick={() => void handleCheckInstall()}
                  disabled={checkBusy}
                >
                  {checkBusy ? <Spinner size={14} /> : <RefreshCw size={14} aria-hidden="true" />}
                  {checkBusy ? 'Checking...' : 'Check installation'}
                </button>
                <button
                  type="button"
                  className="d-btn d-btn-ghost d-btn-sm"
                  onClick={() => setShowRecipes((open) => !open)}
                  aria-expanded={showRecipes}
                >
                  {showRecipes ? 'Hide setup guide' : 'Where do I paste this?'}
                </button>
                <span className="d-step-note">Works on any site builder or framework.</span>
              </div>

              {checkError ? (
                <InlineNotice tone="error" title="Could not check installation">
                  {checkError}
                </InlineNotice>
              ) : null}

              {checkResult ? (
                <div
                  className={cx(
                    'd-check-result',
                    checkResult.ok && !checkResult.cspWarning ? 'is-ok' : checkResult.cspWarning ? 'is-warn' : 'is-error',
                  )}
                  role="status"
                >
                  <div className="d-check-head">
                    {checkResult.ok ? (
                      <CheckCircle2 size={16} aria-hidden="true" />
                    ) : (
                      <TriangleAlert size={16} aria-hidden="true" />
                    )}
                    <strong>{checkResult.ok ? 'Installed' : 'Not detected yet'}</strong>
                    <span className="d-check-platform">{checkPlatformLabel}</span>
                  </div>
                  <p>{checkResult.message}</p>
                  {( !checkResult.ok || checkResult.cspWarning) && checkResult.nextSteps.length > 0 ? (
                    <ul className="d-check-steps">
                      {checkResult.nextSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}

              {showRecipes ? (
                <div className="d-recipes">
                  <div className="d-recipe-tabs" role="group" aria-label="Site platform">
                    {PLATFORM_RECIPES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={item.id === recipe.id}
                        className={cx('d-recipe-tab', item.id === recipe.id && 'is-active')}
                        onClick={() => setRecipePlatform(item.id)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                  <div className="d-recipe-body">
                    <strong>{recipe.where}</strong>
                    <ol>
                      {recipe.steps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </div>
                </div>
              ) : null}
            </div>
          </li>

          <li className="d-step">
            <span className="d-step-num" aria-hidden="true">
              2
            </span>
            <div className="d-step-body">
              <h3>Your review link</h3>
              <p>One private link per client or round. It opens your live site with the pin tool on.</p>

              {reviewLinks.length > 0 ? (
                <ul className="d-link-list" aria-label="Review links">
                  {reviewLinks.map((link) => (
                    <ReviewLinkRow
                      key={link.id}
                      link={link}
                      highlighted={link.id === newestLinkId}
                      confirming={revokeConfirmId === link.id}
                      busy={revokingId === link.id}
                      actionsDisabled={Boolean(revokingId) && revokingId !== link.id}
                      onAskRevoke={() => setRevokeConfirmId(link.id)}
                      onCancelRevoke={() => setRevokeConfirmId(null)}
                      onConfirmRevoke={() => void handleRevoke(link.id)}
                    />
                  ))}
                </ul>
              ) : (
                <p className="d-link-empty">No review links yet. Create one below, then send it in step 3.</p>
              )}

              {reviewLinks.length === 0 ? (
                linkForm
              ) : (
                <details className="d-add-link">
                  <summary>Add another review link</summary>
                  {linkForm}
                </details>
              )}

              {linkError ? (
                linkUpgrade ? (
                  <InlineNotice
                    tone="upgrade"
                    title="Review link limit reached"
                    action={
                      <Link to="/app/settings" search={{ tab: 'billing' }} className="d-btn d-btn-primary d-btn-sm">
                        See plans
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    }
                  >
                    {linkError}
                  </InlineNotice>
                ) : (
                  <InlineNotice tone="error">{linkError}</InlineNotice>
                )
              ) : null}

              {linkActionError ? (
                <p className="d-inline-error" role="alert">
                  {linkActionError}
                </p>
              ) : null}
            </div>
          </li>

          <li className="d-step">
            <span className="d-step-num" aria-hidden="true">
              3
            </span>
            <div className="d-step-body">
              <h3>Send the link</h3>
              <p>Clients open it, click an element, and leave a note. No account needed.</p>
              <div className="d-step3-row">
                <button
                  type="button"
                  className="d-btn d-btn-primary d-btn-sm"
                  onClick={() => {
                    setCheckoutError(null)
                    setSendOpen(true)
                  }}
                  disabled={!latestActiveUrl}
                >
                  <Send size={14} aria-hidden="true" />
                  Send to client
                </button>
                {latestActiveUrl ? (
                  <>
                    <CopyButton
                      value={latestActiveUrl}
                      label="Copy link"
                      copiedLabel="Copied"
                      variant="secondary"
                      size="sm"
                    />
                    <a href={latestActiveUrl} target="_blank" rel="noreferrer" className="d-btn d-btn-ghost d-btn-sm">
                      <ExternalLink size={14} aria-hidden="true" />
                      Open as client
                    </a>
                  </>
                ) : (
                  <span className="d-hint">Create a review link in step 2 first.</span>
                )}
                <Link to="/app/settings" search={{ tab: 'integrations' }} className="d-textlink">
                  Send new notes to Slack or email
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </li>
        </ol>
      </section>

      <section className="d-panel" aria-labelledby="project-notes-title">
        <div className="d-panel-head">
          <div>
            <h2 id="project-notes-title">Feedback on this project</h2>
            <p>Notes pinned on this site, newest first.</p>
          </div>
          <div className="d-panel-head-actions">
            <button
              type="button"
              className={cx('d-btn d-btn-ghost d-btn-sm', groupByPage && 'is-active')}
              aria-pressed={groupByPage}
              onClick={() => setGroupByPage((value) => !value)}
            >
              <Globe size={14} aria-hidden="true" />
              Group by page
            </button>
            {fixPacket ? (
              <CopyButton
                value={fixPacket}
                label={`Copy fix packet (${openNotes.length})`}
                copiedLabel="Packet copied"
                variant="secondary"
                size="sm"
              />
            ) : null}
            <Link to="/app" search={{ projectId: project.id }} className="d-btn d-btn-secondary d-btn-sm">
              Open in inbox
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {notesLoading ? (
          <NoteListSkeleton count={2} />
        ) : notesError ? (
          <div className="d-inline-state" role="alert">
            <p>{notesError}</p>
            <button
              type="button"
              className="d-btn d-btn-secondary d-btn-sm"
              onClick={() => setNotesKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        ) : notes.length === 0 ? (
          <div className="d-notes-empty">
            <span className="d-notes-empty-icon" aria-hidden="true">
              <MessageSquare size={20} />
            </span>
            <div>
              <strong>No notes yet</strong>
              <p>Share an active review link above. Client notes will show up here and in your inbox.</p>
            </div>
          </div>
        ) : groupByPage ? (
          <div className="d-page-groups" aria-label="Project notes grouped by page">
            {groupNotesByPage(notes).map((group) => (
              <section key={group.key} className="d-page-group">
                <div className="d-page-group-head">
                  <Globe size={14} aria-hidden="true" />
                  <span title={group.key}>{group.label}</span>
                  <span className="d-page-group-count">{group.notes.length}</span>
                </div>
                <ul className="d-note-list">
                  {group.notes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      showProject={false}
                      active={note.id === selectedNoteId}
                      onOpen={(next) => setSelectedNoteId(next.id)}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : (
          <ul className="d-note-list" aria-label="Project notes">
            {notes.map((note) => (
              <NoteCard
                key={note.id}
                note={note}
                showProject={false}
                active={note.id === selectedNoteId}
                onOpen={(next) => setSelectedNoteId(next.id)}
              />
            ))}
          </ul>
        )}
      </section>

      <ProjectFormModal
        open={editOpen}
        mode="edit"
        project={project}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => {
          if (updated.siteUrl !== project.siteUrl) {
            setCheckResult(null)
            setCheckError(null)
          }
          setDetail((current) =>
            current
              ? {
                  ...current,
                  project: {
                    ...current.project,
                    name: updated.name,
                    siteUrl: updated.siteUrl,
                    publicKey: updated.publicKey || current.project.publicKey,
                  },
                }
              : current,
          )
          setEditOpen(false)
          notify('Project updated.', 'success')
        }}
      />

      <ConfirmDialog
        open={deleteOpen}
        title={`Delete ${project.name}?`}
        description={
          <>
            This removes the project, its review links, and every note inside it. Clients with an open review
            link will see that the review is no longer available. This cannot be undone.
          </>
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete project'}
        loading={deleting}
        error={deleteError}
        onConfirm={() => void handleDelete()}
        onClose={() => {
          if (!deleting) {
            setDeleteOpen(false)
            setDeleteError(null)
          }
        }}
      />

      <NoteDrawer note={selectedNote} onClose={() => setSelectedNoteId(null)} onUpdate={handleNoteUpdate} />

      <SendClientModal
        open={sendOpen && Boolean(latestActiveUrl)}
        onClose={() => {
          if (!checkoutBusy) setSendOpen(false)
        }}
        projectName={project.name}
        reviewUrl={latestActiveUrl}
        initialClientName={latestActive?.clientName ?? null}
        isActive={isActive}
        onCheckout={(interval) => void handleUnlock(interval)}
        checkoutBusy={checkoutBusy}
        checkoutError={checkoutError}
      />
    </div>
  )
}

function ReviewLinkRow({
  link,
  highlighted,
  confirming,
  busy,
  actionsDisabled,
  onAskRevoke,
  onCancelRevoke,
  onConfirmRevoke,
}: {
  link: ReviewLink
  highlighted: boolean
  confirming: boolean
  busy: boolean
  actionsDisabled: boolean
  onAskRevoke: () => void
  onCancelRevoke: () => void
  onConfirmRevoke: () => void
}) {
  const origin = useClientOrigin()
  const state = reviewLinkState(link)
  const url = resolveLinkUrl(link, origin)
  const statusUrl = link.statusUrl?.trim() || (url ? url.replace('/r/', '/status/') : '')
  const tone = state === 'active' ? 'mint' : state === 'expired' ? 'butter' : 'neutral'

  return (
    <li className={cx('d-link-row', state === 'revoked' && 'is-revoked', highlighted && 'is-new')}>
      <div className="d-link-row-main">
        <div className="d-link-row-title">
          <strong>{link.label || 'Review link'}</strong>
          {link.clientName ? (
            <span className="d-link-client">
              <User size={12} aria-hidden="true" />
              {link.clientName}
            </span>
          ) : null}
          <StatusPill tone={tone} dot>
            {highlighted ? 'Just created' : state === 'active' ? 'Active' : state === 'expired' ? 'Expired' : 'Revoked'}
          </StatusPill>
          {link.passwordProtected ? <StatusPill tone="butter">Password</StatusPill> : null}
        </div>
        <div className="d-link-row-url">
          <Link2 size={13} aria-hidden="true" />
          <code title={url || undefined}>{url || 'Link unavailable'}</code>
        </div>
        <div className="d-link-row-meta">
          <span>
            <strong>{link.openNotes}</strong> open
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong>{link.totalNotes}</strong> total
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong>{link.viewCount}</strong> {link.viewCount === 1 ? 'view' : 'views'}
          </span>
          {link.lastViewedAt ? (
            <>
              <span aria-hidden="true">·</span>
              <span>Last opened {formatShortDate(link.lastViewedAt)}</span>
            </>
          ) : null}
          {link.createdAt ? (
            <>
              <span aria-hidden="true">·</span>
              <span>Created {formatShortDate(link.createdAt)}</span>
            </>
          ) : null}
          {link.expiresAt && state !== 'revoked' ? (
            <>
              <span aria-hidden="true">·</span>
              <span>Expires {formatShortDate(link.expiresAt)}</span>
            </>
          ) : null}
          {link.revokedAt ? (
            <>
              <span aria-hidden="true">·</span>
              <span>Revoked {formatShortDate(link.revokedAt)}</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="d-link-row-actions">
        {confirming ? (
          <div className="d-confirm-inline" role="group" aria-label="Confirm revoking this review link">
            <span>Revoke this link?</span>
            <button type="button" className="d-btn d-btn-secondary d-btn-xs" onClick={onCancelRevoke} disabled={busy}>
              Keep
            </button>
            <button type="button" className="d-btn d-btn-danger d-btn-xs" onClick={onConfirmRevoke} disabled={busy}>
              {busy ? 'Revoking...' : 'Revoke'}
            </button>
          </div>
        ) : state === 'revoked' ? (
          <span className="d-link-revoked">Clients can no longer open it</span>
        ) : (
          <>
            <CopyButton
              value={url}
              label="Copy"
              copiedLabel="Copied"
              size="sm"
              variant="secondary"
              disabled={!url || actionsDisabled}
            />
            {url ? (
              <a href={url} target="_blank" rel="noreferrer" className="d-btn d-btn-ghost d-btn-sm">
                <ExternalLink size={14} aria-hidden="true" />
                Open
              </a>
            ) : null}
            {statusUrl ? (
              <a href={statusUrl} target="_blank" rel="noreferrer" className="d-btn d-btn-ghost d-btn-sm">
                <ExternalLink size={14} aria-hidden="true" />
                Status
              </a>
            ) : null}
            <button
              type="button"
              className="d-btn d-btn-ghost d-btn-sm d-btn-ghost-danger"
              onClick={onAskRevoke}
              disabled={actionsDisabled}
            >
              Revoke
            </button>
          </>
        )}
      </div>
    </li>
  )
}
