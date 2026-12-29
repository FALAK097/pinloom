import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowRight, MousePointer2 } from 'lucide-react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { IntegrationRow } from '../components/marketing/IntegrationRow'
import { comparisons, getComparison, type Comparison } from '../lib/comparisons'
import { site } from '../lib/site'

export const Route = createFileRoute('/compare/$slug')({
  head: ({ params }) => {
    const comparison = getComparison(params.slug)
    const title = comparison ? `${comparison.title} · Pinloom` : 'Compare · Pinloom'
    const description = comparison?.lede ?? site.description
    const url = `${site.url}/compare/${params.slug}`

    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:url', content: url },
      ],
      links: [{ rel: 'canonical', href: url }],
    }
  },
  loader: ({ params }): Comparison => {
    const comparison = getComparison(params.slug)
    if (!comparison) throw notFound()
    return comparison!
  },
  component: ComparePage,
})

function ComparePage() {
  const { slug } = Route.useParams()
  const comparison = getComparison(slug)
  if (!comparison) return null

  const related = comparisons.filter((item) => item.slug !== slug).slice(0, 3)

  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <section className="compare-hero">
          <Container>
            <nav className="crumbs" aria-label="Breadcrumb">
              <Link to="/">Home</Link>
              <span aria-hidden="true">/</span>
              <Link to="/compare">Compare</Link>
              <span aria-hidden="true">/</span>
              <span aria-current="page">{comparison.name}</span>
            </nav>

            <p className="eyebrow">Compare</p>
            <h1>{comparison.title}</h1>
            <p className="compare-lede">{comparison.lede}</p>

            <div className="compare-actions">
              <Link to="/signup" className="btn btn-primary btn-lg">
                Start free
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/" hash="demo" className="btn btn-secondary btn-lg">
                <MousePointer2 size={17} aria-hidden="true" />
                Try the live demo
              </Link>
            </div>

            <div className="compare-strip">
              <span className="compare-strip-label">Sends to</span>
              <IntegrationRow compact />
            </div>
          </Container>
        </section>

        <section className="section compare-section" aria-labelledby="compare-table-title">
          <Container>
            <div className="center-head">
              <h2 id="compare-table-title" className="section-title">
                Pinloom and {comparison.name}, side by side.
              </h2>
            </div>

            <div
              className="compare-table-wrap"
              tabIndex={0}
              role="region"
              aria-label={`Pinloom and ${comparison.name} comparison table`}
            >
              <table className="compare-table">
                <thead>
                  <tr>
                    <th scope="col">
                      <span className="sr-only">Feature</span>
                    </th>
                    <th scope="col">
                      <span className="compare-col-brand">
                        <span className="compare-col-dot" aria-hidden="true" />
                        Pinloom
                      </span>
                    </th>
                    <th scope="col">{comparison.name}</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.rows.map((row) => (
                    <tr key={row.label}>
                      <th scope="row">{row.label}</th>
                      <td className="col-pinloom">{row.pinloom}</td>
                      <td>{row.them}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="compare-foot">
              Facts checked against public pages on {comparison.checked}. Plans change, so check the
              source:{' '}
              <a href={comparison.themUrl} target="_blank" rel="noreferrer">
                {comparison.themLinkLabel}
              </a>
              .
            </p>
          </Container>
        </section>

        <section className="section compare-reasons-section" aria-labelledby="compare-reasons-title">
          <Container>
            <div className="center-head">
              <h2 id="compare-reasons-title" className="section-title">
                Why studios pick Pinloom for client sites.
              </h2>
            </div>

            <div className="compare-reasons">
              {comparison.reasons.map((reason, index) => (
                <article className="compare-reason" key={reason.title}>
                  <span className="compare-reason-num">{String(index + 1).padStart(2, '0')}</span>
                  <h3>{reason.title}</h3>
                  <p>{reason.body}</p>
                </article>
              ))}
            </div>

            <div className="compare-take">
              <span className="compare-take-label">The honest take</span>
              <p>{comparison.fairTake}</p>
            </div>
          </Container>
        </section>

        <section className="section compare-more-section" aria-labelledby="compare-more-title">
          <Container>
            <div className="compare-more-head">
              <h2 id="compare-more-title">More comparisons</h2>
              <Link to="/compare" className="text-link compare-all-link">
                View all {comparisons.length} comparisons
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </div>
            <div className="compare-dir-grid compare-dir-grid-3">
              {related.map((item) => (
                <Link
                  key={item.slug}
                  to="/compare/$slug"
                  params={{ slug: item.slug }}
                  className="compare-dir-card"
                >
                  <div className="compare-dir-card-inner">
                    <h3>Pinloom vs {item.name}</h3>
                    <p>{item.summary}</p>
                    <span className="compare-dir-link">
                      Read comparison <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </Container>
        </section>

        <section className="compare-cta" aria-labelledby="compare-cta-title">
          <Container className="compare-cta-inner">
            <div>
              <h2 id="compare-cta-title">Try it on your next client site.</h2>
              <p>Start free, or play with the live demo first. No card needed.</p>
            </div>
            <div className="compare-cta-actions">
              <Link to="/signup" className="btn btn-primary btn-lg">
                Start free
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/" hash="demo" className="btn btn-secondary btn-lg">
                <MousePointer2 size={17} aria-hidden="true" />
                Try the live demo
              </Link>
            </div>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
