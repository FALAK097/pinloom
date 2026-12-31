import { Link, Outlet, createFileRoute, useNavigate, useRouterState } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, FolderPlus, Plus, Sparkles, TriangleAlert } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { cx, initials, prettyUrl, projectTileColor } from '../components/dashboard/format'
import { ProjectFormModal } from '../components/dashboard/ProjectFormModal'
import { PageHeader, Spinner } from '../components/dashboard/ui'
import {
  claimSampleProject,
  errorMessage,
  listProjects,
  normalizePlan,
  type ProjectSummary,
} from '../lib/dashboard-client'

export const Route = createFileRoute('/app/projects')({
  head: () => ({
    meta: [{ title: 'Projects | Pinloom' }],
  }),
  component: ProjectsRoute,
})

function ProjectsRoute() {
  const pathname = useRouterState({ select: (state) => state.location.pathname })
  const isDetail = pathname !== '/app/projects' && pathname !== '/app/projects/'
  return isDetail ? <Outlet /> : <ProjectsPage />
}

function ProjectsPage() {
  const { me, notify } = useDashboard()
  const navigate = useNavigate()
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)
  const [claimingSample, setClaimingSample] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    listProjects()
      .then((list) => {
        if (cancelled) return
        setProjects(list)
        setLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(errorMessage(err, 'We could not load your projects. Try again.'))
        setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const plan = normalizePlan(me.workspace.plan)
  const isInactive = !me.isSelfHosted && plan === 'none'

  function handleSaved(project: ProjectSummary) {
    setCreateOpen(false)
    notify('Project created. Next: add the script and send a review link.', 'success')
    navigate({ to: '/app/projects/$projectId', params: { projectId: project.id } })
  }

  async function handleClaimSample() {
    if (claimingSample) return
    setClaimingSample(true)
    try {
      const { project } = await claimSampleProject()
      navigate({ to: '/app/projects/$projectId', params: { projectId: project.id } })
    } catch (err) {
      notify(errorMessage(err, 'We could not open the sample project. Try again.'), 'error')
      setClaimingSample(false)
    }
  }

  return (
    <div className="d-page">
      <PageHeader
        title="Projects"
        description="Sites you review with clients."
        actions={
          <>
            {isInactive ? (
              <span className="d-usage-chip" title="Plan status">
                <span>Preview mode</span>
                <Link to="/app/settings" search={{ tab: 'billing' }} className="d-usage-upgrade">
                  Activate
                </Link>
              </span>
            ) : null}
            <button
              type="button"
              className="d-btn d-btn-secondary d-btn-sm"
              onClick={() => void handleClaimSample()}
              disabled={claimingSample}
            >
              {claimingSample ? <Spinner size={15} /> : <Sparkles size={15} aria-hidden="true" />}
              {claimingSample ? 'Opening sample...' : 'Try sample'}
            </button>
            <button type="button" className="d-btn d-btn-primary d-btn-sm" onClick={() => setCreateOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              New project
            </button>
          </>
        }
      />

      {loading ? (
        <div className="d-project-grid" aria-hidden="true">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="d-project-card d-project-skel">
              <div className="d-skel-row">
                <span className="d-skel d-skel-glyph" />
                <div className="d-skel-stack">
                  <span className="d-skel d-skel-line" style={{ width: '62%', height: 15 }} />
                  <span className="d-skel d-skel-line" style={{ width: '42%', height: 11 }} />
                </div>
              </div>
              <div className="d-skel-row">
                <span className="d-skel d-skel-line" style={{ width: '28%', height: 34 }} />
                <span className="d-skel d-skel-line" style={{ width: '28%', height: 34 }} />
                <span className="d-skel d-skel-line" style={{ width: '28%', height: 34 }} />
              </div>
              <span className="d-skel d-skel-line" style={{ width: '100%', height: 40 }} />
              <span className="d-skel d-skel-line" style={{ width: '46%', height: 34 }} />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="d-state-card" role="alert">
          <span className="d-state-icon d-state-icon-coral" aria-hidden="true">
            <TriangleAlert size={22} />
          </span>
          <h2>We could not load your projects</h2>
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
      ) : projects.length === 0 ? (
        <div className="d-state-card d-state-card-hero">
          <span className="d-state-icon d-state-icon-butter" aria-hidden="true">
            <FolderPlus size={24} />
          </span>
          <h2>Start with your first site</h2>
          <p>
            Add the site you want to review. We will hand you a one-line script tag and a private
            review link your client can open without an account.
          </p>
          <div className="d-state-actions">
            <button type="button" className="d-btn d-btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} aria-hidden="true" />
              New project
            </button>
            <button
              type="button"
              className="d-btn d-btn-secondary"
              onClick={() => void handleClaimSample()}
              disabled={claimingSample}
            >
              {claimingSample ? <Spinner size={15} /> : <Sparkles size={16} aria-hidden="true" />}
              {claimingSample ? 'Opening sample...' : 'Try the sample project'}
            </button>
          </div>
        </div>
      ) : (
        <div className="d-project-grid">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      )}

      <ProjectFormModal
        open={createOpen}
        mode="create"
        onClose={() => setCreateOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  )
}

function ProjectCard({ project }: { project: ProjectSummary }) {
  const tileColor = projectTileColor(project)
  return (
    <article className={cx('d-project-card', atRisk(project) && 'has-open')}>
      <div className="d-project-top">
        <span className="d-project-glyph" style={{ background: tileColor }} aria-hidden="true">
          {initials(project.name).slice(0, 1)}
        </span>
        <div className="d-project-title">
          <h3>
            {project.name}
            {project.isSample ? <span className="d-inline-tag">Sample</span> : null}
          </h3>
          {project.siteUrl ? (
            <a href={project.siteUrl} target="_blank" rel="noreferrer" className="d-project-url">
              <span>{prettyUrl(project.siteUrl)}</span>
              <ArrowUpRight size={12} aria-hidden="true" />
            </a>
          ) : (
            <span className="d-project-url">No site URL</span>
          )}
        </div>
      </div>

      <dl className="d-project-stats">
        <div>
          <dt>Open notes</dt>
          <dd className={cx(project.openNotes > 0 && 'is-open')}>{project.openNotes}</dd>
        </div>
        <div>
          <dt>Total notes</dt>
          <dd>{project.totalNotes}</dd>
        </div>
        <div>
          <dt>Review links</dt>
          <dd>{project.reviewLinksCount}</dd>
        </div>
      </dl>

      <div className="d-project-foot">
        <Link
          to="/app/projects/$projectId"
          params={{ projectId: project.id }}
          className="d-btn d-btn-secondary d-btn-sm"
        >
          Open project
          <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}

function atRisk(project: ProjectSummary): boolean {
  return project.openNotes > 0
}
