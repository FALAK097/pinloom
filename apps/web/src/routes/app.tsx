import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from '@tanstack/react-router'
import { ArrowRight, FolderPlus, Globe, MousePointerClick, Plus, Search, TriangleAlert, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  DashboardBoot,
  DashboardBootError,
  DashboardChrome,
  DashboardProvider,
  useDashboard,
} from '../components/dashboard/DashboardShell'
import { cx, normalizeNoteType } from '../components/dashboard/format'
import { buildProjectFixPacket } from '../components/dashboard/fix-packet'
import { groupNotesByPage } from '../components/dashboard/note-groups'
import {
  NoteCard,
  NoteDetail,
  NoteDrawer,
  NoteListSkeleton,
} from '../components/dashboard/notes'
import { CopyButton, PageHeader, StatusPill, useMediaQuery } from '../components/dashboard/ui'
import {
  errorMessage,
  getMe,
  isMeActive,
  listNotes,
  listProjects,
  type Me,
  type Note,
  type ProjectSummary,
} from '../lib/dashboard-client'

type AppSearch = { projectId?: string }

export const Route = createFileRoute('/app')({
  validateSearch: (search: Record<string, unknown>): AppSearch => ({
    projectId: typeof search.projectId === 'string' && search.projectId ? search.projectId : undefined,
  }),
  head: () => ({
    meta: [
      { title: 'Inbox | Pinloom' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: AppLayout,
})

function AppLayout() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const [me, setMe] = useState<Me | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    setStatus('loading')
    setError(null)
    getMe()
      .then((result) => {
        if (cancelled) return
        if (!result) {
          navigate({ to: '/login', replace: true })
          return
        }
        setMe(result)
        setStatus('ready')
      })
      .catch((err) => {
        if (cancelled) return
        setError(errorMessage(err, 'We could not reach Pinloom. Check your connection and try again.'))
        setStatus('error')
      })
    return () => {
      cancelled = true
    }
  }, [navigate, reloadKey])

  const refreshMe = useCallback(async () => {
    try {
      const fresh = await getMe()
      if (fresh) {
        setMe(fresh)
        return fresh
      }
    } catch {
      // Keep the last known plan on a transient refresh failure.
    }
    return null
  }, [])

  const isSettingsRoute = pathname === '/app/settings' || pathname.startsWith('/app/settings/')

  useEffect(() => {
    if (status !== 'ready' || !me) return
    if (!isMeActive(me) && !isSettingsRoute) {
      navigate({ to: '/onboarding', replace: true })
    }
  }, [status, me, isSettingsRoute, navigate])

  if (status === 'error') {
    return (
      <DashboardBootError
        message={error ?? 'We could not load your account.'}
        onRetry={() => setReloadKey((key) => key + 1)}
      />
    )
  }

  if (status === 'loading' || !me) {
    return <DashboardBoot />
  }

  if (!isMeActive(me) && !isSettingsRoute) {
    return <DashboardBoot label="Opening setup..." />
  }

  const isInbox = pathname === '/app' || pathname === '/app/'

  return (
    <DashboardProvider me={me} setMe={setMe} refreshMe={refreshMe}>
      <DashboardChrome>{isInbox ? <InboxPage /> : <Outlet />}</DashboardChrome>
    </DashboardProvider>
  )
}

// ---------------------------------------------------------------------------
// Inbox
// ---------------------------------------------------------------------------

type InboxStatus = 'all' | 'open' | 'resolved'
type InboxType = 'all' | 'change' | 'copy' | 'bug' | 'question'

const STATUS_TABS: Array<{ value: InboxStatus; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'resolved', label: 'Resolved' },
]

const TYPE_TABS: Array<{ value: InboxType; label: string }> = [
  { value: 'all', label: 'All types' },
  { value: 'change', label: 'Change' },
  { value: 'copy', label: 'Copy' },
  { value: 'bug', label: 'Bug' },
  { value: 'question', label: 'Question' },
]

function InboxPage() {
  const { me, notify } = useDashboard()
  const search = Route.useSearch()
  const navigate = useNavigate()
  const wide = useMediaQuery('(min-width: 1240px)')
  const projectFilter = search.projectId ?? ''

  const [status, setStatus] = useState<InboxStatus>('all')
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<InboxType>('all')
  const [notes, setNotes] = useState<Note[]>([])
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [groupByPage, setGroupByPage] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    listProjects()
      .then((list) => {
        if (!cancelled) setProjects(list)
      })
      .catch(() => {
        // The notes request surfaces connection problems. The filter simply lists what loaded.
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    listNotes({
      status,
      projectId: projectFilter || undefined,
      signal: controller.signal,
    })
      .then((list) => {
        if (controller.signal.aborted) return
        setNotes(list)
        setLoading(false)
      })
      .catch((err) => {
        if (controller.signal.aborted) return
        setError(errorMessage(err, 'We could not load your inbox. Try again.'))
        setLoading(false)
      })
    return () => controller.abort()
  }, [status, projectFilter, reloadKey])

  const visibleNotes = useMemo(() => {
    const q = query.trim().toLowerCase()
    return notes.filter((note) => {
      if (typeFilter !== 'all' && normalizeNoteType(note.type) !== typeFilter) return false
      if (!q) return true
      const haystack = [
        note.text,
        note.selector ?? '',
        note.projectName ?? '',
        note.clientName ?? '',
        note.targetText ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(q)
    })
  }, [notes, query, typeFilter])

  useEffect(() => {
    if (!wide || loading) return
    setSelectedId((current) => {
      if (visibleNotes.length === 0) return null
      if (current && visibleNotes.some((note) => note.id === current)) return current
      return visibleNotes[0]!.id
    })
  }, [wide, loading, visibleNotes])

  const selectedNote = useMemo(
    () => visibleNotes.find((note) => note.id === selectedId) ?? null,
    [visibleNotes, selectedId],
  )

  const handleNoteUpdate = useCallback(
    (updated: Note) => {
      const previous = notes.find((note) => note.id === updated.id)
      setNotes((current) => current.map((note) => (note.id === updated.id ? updated : note)))
      if (previous && previous.status !== updated.status) {
        const stillMatches =
          status === 'all' ||
          (status === 'open' && updated.status === 'OPEN') ||
          (status === 'resolved' && updated.status === 'RESOLVED')
        if (!stillMatches) {
          setSelectedId(null)
          setReloadKey((key) => key + 1)
          notify(
            status === 'open' ? 'Note resolved. It moved out of Open.' : 'Note reopened. It moved out of Resolved.',
            'success',
          )
        }
      }
    },
    [notes, notify, status],
  )

  function handleStatusChange(next: InboxStatus) {
    if (next === status) return
    setSelectedId(null)
    setStatus(next)
  }

  function handleProjectChange(next: string) {
    setSelectedId(null)
    navigate({ to: '/app', search: next ? { projectId: next } : {}, replace: true })
  }

  function resetFilters() {
    setSelectedId(null)
    setStatus('all')
    setQuery('')
    setTypeFilter('all')
    if (projectFilter) navigate({ to: '/app', search: {}, replace: true })
  }

  function clearNoteFilters() {
    setQuery('')
    setTypeFilter('all')
  }

  const hasProjects = projects.length > 0 || me.usage.projects > 0
  const isFiltered = status !== 'all' || Boolean(query.trim()) || typeFilter !== 'all' || Boolean(projectFilter)
  const filterProject = projects.find((project) => project.id === projectFilter) ?? null
  const openPacketNotes = visibleNotes.filter((note) => note.status === 'OPEN')
  const fixPacket = openPacketNotes.length > 0 ? buildProjectFixPacket(openPacketNotes, filterProject?.name ?? 'All projects') : ''
  const verifiedFixed = projects.reduce((sum, project) => sum + project.verifiedFixed, 0)
  const stillBroken = projects.reduce((sum, project) => sum + project.stillBroken, 0)
  const pendingVerification = projects.reduce((sum, project) => sum + project.pendingVerification, 0)

  return (
    <div className="d-page d-inbox-page">
      <PageHeader
        title="Inbox"
        description="Every client note in one place."
        actions={
          fixPacket ? (
            <CopyButton
              value={fixPacket}
              label={`Copy fix packet (${openPacketNotes.length})`}
              copiedLabel="Packet copied"
              variant="secondary"
              size="sm"
            />
          ) : undefined
        }
      />

      {verifiedFixed + stillBroken + pendingVerification > 0 ? (
        <div className="d-inbox-verification" aria-label="Client verification summary">
          {verifiedFixed > 0 ? (
            <StatusPill tone="mint" dot>
              {verifiedFixed} confirmed fixed
            </StatusPill>
          ) : null}
          {pendingVerification > 0 ? (
            <StatusPill tone="butter" dot>
              {pendingVerification} waiting on client
            </StatusPill>
          ) : null}
          {stillBroken > 0 ? (
            <StatusPill tone="coral" dot>
              {stillBroken} reported still broken
            </StatusPill>
          ) : null}
        </div>
      ) : null}

      <div className="d-toolbar">
        <div className="d-tabs" role="tablist" aria-label="Filter notes by status">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={status === tab.value}
              className={cx('d-tab', status === tab.value && 'is-active')}
              onClick={() => handleStatusChange(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="d-toolbar-right d-inbox-controls">
          <label className="d-search">
            <span className="d-sr-only">Search notes</span>
            <Search size={16} aria-hidden="true" />
            <input
              className="d-search-input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search notes"
              autoComplete="off"
              spellCheck={false}
            />
            {query ? (
              <button
                type="button"
                className="d-search-clear"
                onClick={() => setQuery('')}
                aria-label="Clear search"
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : null}
          </label>
          <label className="d-select-wrap">
            <span className="d-sr-only">Filter by note type</span>
            <select
              className="d-select"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value as InboxType)}
            >
              {TYPE_TABS.map((tab) => (
                <option key={tab.value} value={tab.value}>
                  {tab.label}
                </option>
              ))}
            </select>
          </label>
          <label className="d-select-wrap">
            <span className="d-sr-only">Filter by project</span>
            <select
              className="d-select"
              value={projectFilter}
              onChange={(event) => handleProjectChange(event.target.value)}
            >
              <option value="">All projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
              {projectFilter && !filterProject ? <option value={projectFilter}>Selected project</option> : null}
            </select>
          </label>
          <button
            type="button"
            className={cx('d-btn d-btn-ghost d-btn-sm', groupByPage && 'is-active')}
            aria-pressed={groupByPage}
            onClick={() => setGroupByPage((value) => !value)}
          >
            <Globe size={14} aria-hidden="true" />
            Group by page
          </button>
          {isFiltered ? (
            <button type="button" className="d-btn d-btn-ghost d-btn-sm" onClick={resetFilters}>
              Reset
            </button>
          ) : null}
        </div>
      </div>

      <div className={cx('d-inbox-layout', wide && 'is-wide')}>
        <div className="d-inbox-list">
          {loading ? (
            <NoteListSkeleton count={wide ? 4 : 3} />
          ) : error ? (
            <div className="d-state-card" role="alert">
              <span className="d-state-icon d-state-icon-coral" aria-hidden="true">
                <TriangleAlert size={22} />
              </span>
              <h2>We could not load your inbox</h2>
              <p>{error}</p>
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
          ) : notes.length === 0 ? (
            <InboxEmpty
              status={status}
              isFiltered={isFiltered}
              hasProjects={hasProjects}
              onReset={resetFilters}
            />
          ) : visibleNotes.length === 0 ? (
            <div className="d-state-card">
              <span className="d-state-icon d-state-icon-butter" aria-hidden="true">
                <Search size={22} />
              </span>
              <h2>No notes match your search</h2>
              <p>Try a different word, or clear the search and type filter to see every note.</p>
              <div className="d-state-actions">
                <button type="button" className="d-btn d-btn-primary d-btn-sm" onClick={clearNoteFilters}>
                  Clear search and filters
                </button>
              </div>
            </div>
          ) : groupByPage ? (
            <div className="d-page-groups" aria-label="Client notes grouped by page">
              {groupNotesByPage(visibleNotes).map((group) => (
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
                        active={note.id === selectedId}
                        onOpen={(next) => setSelectedId(next.id)}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <ul className="d-note-list" aria-label="Client notes">
              {visibleNotes.map((note) => (
                <NoteCard
                  key={note.id}
                  note={note}
                  active={note.id === selectedId}
                  onOpen={(next) => setSelectedId(next.id)}
                />
              ))}
            </ul>
          )}
        </div>

        {wide ? (
          <aside className={cx('d-inbox-aside', !selectedNote && 'is-empty')} aria-label="Note details">
            {selectedNote ? (
              <NoteDetail
                key={selectedNote.id}
                note={selectedNote}
                onClose={() => setSelectedId(null)}
                onUpdate={handleNoteUpdate}
              />
            ) : (
              <div className="d-detail-placeholder">
                <span className="d-placeholder-icon" aria-hidden="true">
                  <MousePointerClick size={22} />
                </span>
                <h2>Pick a note</h2>
                <p>Read the full context, reply to your client, or copy a fix packet for your AI agent.</p>
              </div>
            )}
          </aside>
        ) : null}
      </div>

      {!wide ? (
        <NoteDrawer note={selectedNote} onClose={() => setSelectedId(null)} onUpdate={handleNoteUpdate} />
      ) : null}
    </div>
  )
}

function InboxEmpty({
  status,
  isFiltered,
  hasProjects,
  onReset,
}: {
  status: InboxStatus
  isFiltered: boolean
  hasProjects: boolean
  onReset: () => void
}) {
  if (isFiltered) {
    const title =
      status === 'open' ? 'No open notes' : status === 'resolved' ? 'No resolved notes' : 'No notes for this project yet'
    return (
      <div className="d-state-card">
        <span className="d-state-icon d-state-icon-mint" aria-hidden="true">
          <MousePointerClick size={22} />
        </span>
        <h2>{title}</h2>
        <p>{status === 'resolved' ? 'Resolved notes will collect here.' : 'Nothing matches these filters.'}</p>
        <div className="d-state-actions">
          <button type="button" className="d-btn d-btn-secondary d-btn-sm" onClick={onReset}>
            Show all notes
          </button>
          <Link to="/app/projects" className="d-btn d-btn-ghost d-btn-sm">
            Go to projects
          </Link>
        </div>
      </div>
    )
  }

  if (!hasProjects) {
    return (
      <div className="d-state-card d-state-card-hero">
        <EmptyInboxArt />
        <h2>No client notes yet</h2>
        <p>
          Create a project, add one script tag, and send a review link. Client notes land here with the
          exact element attached.
        </p>
        <div className="d-state-actions">
          <Link to="/app/projects" className="d-btn d-btn-primary">
            <Plus size={16} aria-hidden="true" />
            Create a project
          </Link>
        </div>
        <ol className="d-empty-steps">
          <li>
            <span>1</span>
            Add one script tag
          </li>
          <li>
            <span>2</span>
            Send a review link
          </li>
          <li>
            <span>3</span>
            Read notes and copy a fix packet
          </li>
        </ol>
      </div>
    )
  }

  return (
    <div className="d-state-card">
      <span className="d-state-icon d-state-icon-butter" aria-hidden="true">
        <FolderPlus size={22} />
      </span>
      <h2>No notes yet</h2>
      <p>Open a project to copy its script tag and create a review link for your client.</p>
      <div className="d-state-actions">
        <Link to="/app/projects" className="d-btn d-btn-primary d-btn-sm">
          Go to projects
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </div>
  )
}

function EmptyInboxArt() {
  return (
    <div className="d-empty-art" aria-hidden="true">
      <div className="d-empty-doc">
        <span className="d-empty-doc-bar" />
        <span className="d-empty-doc-line" />
        <span className="d-empty-doc-line d-empty-doc-line-short" />
        <span className="d-empty-doc-block" />
        <span className="d-empty-pinmark">#1</span>
      </div>
      <div className="d-empty-note">
        <div className="d-empty-note-top">
          <span className="d-pin">#1</span>
          <span className="d-typechip d-typechip-sky">
            <span>Change</span>
          </span>
        </div>
        <p>Make this button stand out more.</p>
        <span className="d-empty-note-meta">h1.hero-cta</span>
      </div>
    </div>
  )
}
