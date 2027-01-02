import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const MIGRATE_TITLE = 'Migrate to Pinloom · Import from BugHerd, Marker.io, Pastel'
const MIGRATE_DESCRIPTION =
  'Bring client feedback from BugHerd, Marker.io, Pastel, MarkUp.io, Feedbucket, or a CSV file into Pinloom. Import notes, keep selectors and timestamps, and export your full workspace as JSON.'

export const Route = createFileRoute('/migrate')({
  head: () =>
    buildHead({
      title: MIGRATE_TITLE,
      description: MIGRATE_DESCRIPTION,
      path: '/migrate',
      jsonLd: graphSchema([
        webPageSchema({ name: MIGRATE_TITLE, description: MIGRATE_DESCRIPTION, path: '/migrate' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Migrate', path: '/migrate' },
        ]),
      ]),
    }),
  component: MigrateHubPage,
})

function MigrateHubPage() {
  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <Container size="narrow" className="legal-page">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Switch to Pinloom
          </p>
          <h1>Bring your client notes with you.</h1>
          <p className="legal-updated">
            Import your feedback from another review tool as CSV or Markdown, or export everything from Pinloom as
            JSON whenever you want.
          </p>

          <div className="legal-body">
            <h2>Import in three steps</h2>
            <ol>
              <li>Export your issues or comments from your current tool as CSV.</li>
              <li>Open <Link to="/app/migrate" className="text-link">Import &amp; export</Link> in the dashboard and choose the project.</li>
              <li>Paste the CSV or Markdown and import. Pinloom creates one import round and preserves optional selectors, page URLs, and timestamps.</li>
            </ol>
            <p>
              Pinloom Cloud needs an active workspace to import. Self-hosting? Run the same import from the dashboard
              on your own instance.
            </p>

            <h2>Export guides</h2>
            <h3>BugHerd</h3>
            <p>Export your task list as CSV. Map the task description to <code>text</code>, and include selector or page URL columns when available.</p>
            <h3>Marker.io</h3>
            <p>Export issues as CSV. Pinloom maps the comment/body column to <code>text</code> and the page column to <code>url</code>.</p>
            <h3>Pastel</h3>
            <p>Export comments as CSV, or paste a bullet list of comments as Markdown. Add <code>[bug]</code>, <code>[copy]</code>, <code>[change]</code>, or <code>[question]</code> at the start of a line to set the type.</p>
            <h3>MarkUp.io</h3>
            <p>Export comments as CSV and keep the page URL column so imported notes still point at the right page.</p>
            <h3>Feedbucket</h3>
            <p>Export feedback as CSV. Selectors, authors, and timestamps are preserved when those columns are present.</p>

            <h2>CSV columns</h2>
            <p>
              The importer reads a header row. <code>text</code> is required; <code>type</code>, <code>selector</code>,{' '}
              <code>url</code>, <code>author</code>, and <code>created_at</code> are optional.
            </p>
            <pre>
              <code>{`text,type,selector,url,author,created_at
"Fix the overlapping hero heading on mobile",bug,h1.hero-title,https://example.com,Maya,2026-12-01`}</code>
            </pre>

            <h2>Full workspace export</h2>
            <p>
              Download a JSON backup from{' '}
              <Link to="/app/migrate" className="text-link">
                Import &amp; export
              </Link>
              : projects, review links, rounds, notes, note messages, round receipts, and integration settings (API
              tokens and signing secrets are excluded). The REST API also exposes <code>GET /api/app/export</code> and
              the <code>export_workspace</code> MCP tool.
            </p>

            <h2>Need help moving?</h2>
            <p>
              Email <a href={`mailto:${site.email}?subject=Pinloom%20migration`}>{site.email}</a> with the tool you are
              leaving and we will help map the export.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
