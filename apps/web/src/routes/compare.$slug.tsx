import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowRight, MousePointer2 } from 'lucide-react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { IntegrationRow } from '../components/marketing/IntegrationRow'
import { comparisons, getComparison, type Comparison } from '../lib/comparisons'
import {
  absoluteUrl,
  breadcrumbSchema,
  buildHead,
  faqPageSchema,
  graphSchema,
  webPageSchema,
} from '../lib/seo'
import { site } from '../lib/site'

export const Route = createFileRoute('/compare/$slug')({
  head: ({ params }) => {
    const comparison = getComparison(params.slug)
    if (!comparison) {
      return {
        meta: [
          { title: 'Comparison not found · Pinloom' },
          { name: 'robots', content: 'noindex, nofollow' },
        ],
      }
    }

    return buildHead({
      title: comparison.metaTitle,
      description: comparison.metaDescription,
      path: `/compare/${comparison.slug}`,
      jsonLd: graphSchema([
        webPageSchema({
          name: comparison.title,
          description: comparison.metaDescription,
          path: `/compare/${comparison.slug}`,
        }),
        faqPageSchema(comparison.faqs, absoluteUrl(`/compare/${comparison.slug}`)),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Comparisons', path: '/compare' },
          { name: comparison.name, path: `/compare/${comparison.slug}` },
        ]),
      ]),
    })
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

  const related = comparison.relatedSlugs
    .map((relatedSlug) => getComparison(relatedSlug))
    .filter((item): item is Comparison => Boolean(item))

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
              <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-lg">
                Get started
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/self-host" className="btn btn-secondary btn-lg">
                Self-host free (MIT)
              </Link>
            </div>

            <div className="compare-strip">
              <span className="compare-strip-label">Sends to</span>
              <IntegrationRow compact />
            </div>

            <aside className="aeo-summary-card" aria-label="Quick answer">
              <span className="aeo-summary-label">Quick answer</span>
              <p>{comparison.answerSummary}</p>
            </aside>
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

        <section className="compare-faq-section" aria-labelledby="compare-faq-title">
          <Container>
            <div className="faq-grid">
              <div className="faq-intro">
                <span className="section-pill">Questions</span>
                <h2 id="compare-faq-title" className="section-title">
                  Frequently asked questions.
                </h2>
                <p className="section-lede">
                  Weighing Pinloom against {comparison.name} for your team? Email{' '}
                  <a className="text-link" href={`mailto:${site.email}`}>
                    {site.email}
                  </a>{' '}
                  anytime.
                </p>
              </div>

              <div className="faq-list">
                {comparison.faqs.map((faq, index) => (
                  <details className="faq-item" key={faq.q} open={index === 0}>
                    <summary>
                      {faq.q}
                      <span className="faq-plus" aria-hidden="true">
                        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                          <path
                            d="M6 1.5V10.5M1.5 6H10.5"
                            stroke="currentColor"
                            strokeWidth="1.7"
                            strokeLinecap="round"
                          />
                        </svg>
                      </span>
                    </summary>
                    <p className="faq-answer">{faq.a}</p>
                  </details>
                ))}
              </div>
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

            <div className="showcase-stack-links" aria-label="Explore more guides">
              <Link to="/self-host" className="showcase-stack-pill">
                Self-hosting guide
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
              <Link to="/use-cases" className="showcase-stack-pill">
                Explore stack guides
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
              <Link to="/agents" className="showcase-stack-pill">
                AI agent MCP
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
          </Container>
        </section>

        <section className="compare-cta" aria-labelledby="compare-cta-title">
          <Container className="compare-cta-inner">
            <div>
              <h2 id="compare-cta-title">Try it on your next client site.</h2>
              <p>Pro Cloud is $10/mo ($70/yr) with a 7-day refund policy — or self-host free under MIT.</p>
            </div>
            <div className="compare-cta-actions">
              <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-lg">
                Get started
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
