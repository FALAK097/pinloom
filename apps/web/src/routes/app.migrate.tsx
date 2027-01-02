import { createFileRoute } from '@tanstack/react-router'
import { Download, Upload } from 'lucide-react'
import { useEffect, useId, useState, type FormEvent } from 'react'

import { useDashboard } from '../components/dashboard/DashboardShell'
import { InlineNotice, PageHeader, Spinner } from '../components/dashboard/ui'
import {
  errorMessage,
  importProjectNotes,
  listProjects,
  type ProjectSummary,
} from '../lib/dashboard-client'

export const Route = createFileRoute('/app/migrate')({
  head: () => ({
    meta: [{ title: 'Import & export | Pinloom' }],
  }),
  component: MigratePage,
})

const SAMPLE_CSV = `text,type,selector,url,author,created_at
"Fix the overlapping hero heading on mobile",bug,h1.hero-title,https://example.com/acme,Maya,2026-12-01
"Tighten the spacing above the pricing table",change,section.pricing,https://example.com/pricing,Maya,2026-12-02`

function MigratePage() {
  const { notify } = useDashboard()
  const projectId = useId()
  const formatId = useId()
  const contentId = useId()
  const reviewerId = useId()
  const [projects, setProjects] = useState<ProjectSummary[]>([])
  const [projectsError, setProjectsError] = useState<string | null>(null)
  const [selectedProject, setSelectedProject] = useState('')
  const [format, setFormat] = useState<'csv' | 'markdown'>('csv')
  const [content, setContent] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    listProjects()
      .then((list) => {
        if (cancelled) return
        setProjects(list)
        setSelectedProject((current) => current || list[0]?.id || '')
      })
      .catch((err) => {
        if (!cancelled) setProjectsError(errorMessage(err, 'Could not load projects.'))
      })
    return () => {
      cancelled = true
    }
  }, [])

  async function handleImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!selectedProject) {
      setError('Choose a project first.')
      return
    }
    if (!content.trim()) {
      setError('Paste CSV or Markdown notes to import.')
      return
    }
    setBusy(true)
    setError(null)
    setResult(null)
    try {
      const outcome = await importProjectNotes(selectedProject, {
        format,
        content,
        reviewerName: reviewerName.trim() || undefined,
      })
      setResult(`Imported ${outcome.imported} ${outcome.imported === 1 ? 'note' : 'notes'}.`)
      setContent('')
      notify(`Imported ${outcome.imported} ${outcome.imported === 1 ? 'note' : 'notes'}.`, 'success')
    } catch (err) {
      setError(errorMessage(err, 'Could not import notes. Check the format and try again.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="d-page">
      <PageHeader
        title="Import & export"
        description="Bring notes from another tool into Pinloom, or download a JSON copy of your workspace."
      />

      {projectsError ? (
        <InlineNotice tone="error" title="Could not load projects">
          {projectsError}
        </InlineNotice>
      ) : null}

      <div className="d-migrate-grid">
        <section className="d-panel" aria-labelledby="import-title">
          <div className="d-panel-head">
            <div>
              <h2 id="import-title">Import notes</h2>
              <p>CSV files need a header row with a text column. Markdown supports bullet or numbered lists.</p>
            </div>
          </div>
          <form className="d-migrate-form" onSubmit={handleImport}>
            <div className="d-field">
              <label className="d-label" htmlFor={projectId}>
                Project
              </label>
              <select
                id={projectId}
                className="d-input d-select"
                value={selectedProject}
                onChange={(event) => setSelectedProject(event.target.value)}
                disabled={busy || projects.length === 0}
              >
                {projects.length === 0 ? <option value="">No projects yet</option> : null}
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="d-field">
              <label className="d-label" htmlFor={formatId}>
                Format
              </label>
              <select
                id={formatId}
                className="d-input d-select"
                value={format}
                onChange={(event) => setFormat(event.target.value as 'csv' | 'markdown')}
                disabled={busy}
              >
                <option value="csv">CSV (BugHerd, Marker.io, Pastel, MarkUp.io, Feedbucket exports)</option>
                <option value="markdown">Markdown bullet list</option>
              </select>
            </div>

            <div className="d-field">
              <label className="d-label" htmlFor={reviewerId}>
                Imported as <span className="d-optional">Optional</span>
              </label>
              <input
                id={reviewerId}
                className="d-input"
                type="text"
                value={reviewerName}
                onChange={(event) => setReviewerName(event.target.value)}
                placeholder="Client name shown on imported notes"
                maxLength={80}
                disabled={busy}
              />
            </div>

            <div className="d-field">
              <div className="d-migrate-label-row">
                <label className="d-label" htmlFor={contentId}>
                  Notes
                </label>
                {format === 'csv' ? (
                  <button
                    type="button"
                    className="d-textlink d-migrate-sample"
                    onClick={() => setContent(SAMPLE_CSV)}
                    disabled={busy}
                  >
                    Use sample CSV
                  </button>
                ) : null}
              </div>
              <textarea
                id={contentId}
                className="d-input d-textarea d-migrate-textarea"
                rows={10}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder={
                  format === 'csv'
                    ? 'text,type,selector,url,author,created_at\n"Fix the hero heading",bug,h1.hero-title,https://example.com,Client,2026-12-01'
                    : '- [bug] Fix the hero heading\n- [change] Tighten spacing above pricing'
                }
                disabled={busy}
                spellCheck={false}
              />
              <p className="d-field-hint">
                Supports up to 500 notes per import. CSV columns: text, type, selector, url, author, created_at.
                Markdown lines can start with [bug], [copy], [change], or [question].
              </p>
            </div>

            {error ? <InlineNotice tone="error">{error}</InlineNotice> : null}
            {result ? <InlineNotice tone="success">{result}</InlineNotice> : null}

            <div className="d-migrate-actions">
              <button
                type="submit"
                className="d-btn d-btn-primary d-btn-sm"
                disabled={busy || projects.length === 0}
              >
                {busy ? <Spinner size={14} /> : <Upload size={15} aria-hidden="true" />}
                {busy ? 'Importing...' : 'Import notes'}
              </button>
            </div>
          </form>
        </section>

        <section className="d-panel" aria-labelledby="export-title">
          <div className="d-panel-head">
            <div>
              <h2 id="export-title">Export workspace</h2>
              <p>Download a JSON backup of projects, links, notes, messages, sign-off receipts, and integration settings. API tokens and signing secrets are excluded.</p>
            </div>
          </div>
          <div className="d-migrate-export">
            <a href="/api/app/export" className="d-btn d-btn-secondary d-btn-sm" download>
              <Download size={15} aria-hidden="true" />
              Download full workspace JSON
            </a>
            {selectedProject ? (
              <a
                href={`/api/app/export?projectId=${encodeURIComponent(selectedProject)}`}
                className="d-btn d-btn-ghost d-btn-sm"
                download
              >
                <Download size={15} aria-hidden="true" />
                Download selected project
              </a>
            ) : null}
          </div>
          <div className="d-migrate-guides">
            <h3>Exporting from another tool</h3>
            <ul>
              <li><strong>BugHerd:</strong> export tasks as CSV, then map the description column to <code>text</code>.</li>
              <li><strong>Marker.io:</strong> export issues as CSV; map the comment and page URL columns.</li>
              <li><strong>Pastel:</strong> export comments as CSV or paste bullet notes as Markdown.</li>
              <li><strong>MarkUp.io:</strong> export comments as CSV and include the page URL column.</li>
              <li><strong>Feedbucket:</strong> export feedback as CSV; selectors and timestamps are preserved when present.</li>
            </ul>
            <p>
              Need help? Email <a className="d-textlink" href="mailto:hello@morrowoodstudio.dev">hello@morrowoodstudio.dev</a>.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
