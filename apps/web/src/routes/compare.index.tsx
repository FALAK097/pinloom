import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'

import { LandingContainer, SectionBand } from '../components/Container'
import { DitherGlow } from '../components/dithercn/dither-glow'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import {
  comparisonCategories,
  comparisons,
  type ComparisonCategory,
} from '../lib/comparisons'
import { COMPARE_INDEX_FAQS } from '../lib/faqs'
import {
  absoluteUrl,
  breadcrumbSchema,
  buildHead,
  faqPageSchema,
  graphSchema,
  itemListSchema,
  webPageSchema,
} from '../lib/seo'
import { site } from '../lib/site'

const COMPARE_INDEX_TITLE = 'Compare Pinloom · Visual Website Feedback Alternatives'
const COMPARE_INDEX_DESCRIPTION =
  'Compare Pinloom against Pastel, Marker.io, BugHerd, Markup.io, Ruttl, Userback, Usersnap, Feedbucket, Agentation, and Loom & Email on price, features, and MCP.'

const highlights = [
  'MIT open source · $0 self-hosted',
  'Cloud Pro $10/mo ($70/yr)',
  '7-day full refund policy',
  'No client logins required',
  'AI fix packets & remote MCP',
] as const

export const Route = createFileRoute('/compare/')({
  head: () =>
    buildHead({
      title: COMPARE_INDEX_TITLE,
      description: COMPARE_INDEX_DESCRIPTION,
      path: '/compare',
      jsonLd: graphSchema([
        webPageSchema({
          type: 'CollectionPage',
          name: COMPARE_INDEX_TITLE,
          description: COMPARE_INDEX_DESCRIPTION,
          path: '/compare',
        }),
        itemListSchema(
          'Pinloom visual website feedback comparisons',
          comparisons.map((c) => ({
            name: c.title,
            path: `/compare/${c.slug}`,
            description: c.summary,
          })),
        ),
        faqPageSchema(COMPARE_INDEX_FAQS, absoluteUrl('/compare')),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Comparisons', path: '/compare' },
        ]),
      ]),
    }),
  component: CompareIndexPage,
})

function CompareIndexPage() {
  const [category, setCategory] = useState<'all' | ComparisonCategory>('all')

  const filtered =
    category === 'all' ? comparisons : comparisons.filter((item) => item.category === category)

  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <LandingContainer id="main-content">
        <SectionBand spacing="hero" className="compare-dir-hero" aria-labelledby="compare-dir-title">
          <div className="center-head">
            <span className="section-pill">Comparisons</span>
            <h1 id="compare-dir-title" className="compare-dir-title">
              How Pinloom compares.
            </h1>
            <p className="section-lede">
              Honest breakdowns against visual review tools, QA trackers, and manual video/email
              threads. Pick the workflow that actually fits your studio.
            </p>
          </div>

          <div className="compare-highlights" aria-label="Pinloom highlights">
            {highlights.map((item) => (
              <span key={item} className="compare-highlight-pill">
                <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>

          <div className="compare-filter-row" role="tablist" aria-label="Filter comparisons">
            {comparisonCategories.map((cat) => {
              const count =
                cat.id === 'all'
                  ? comparisons.length
                  : comparisons.filter((c) => c.category === cat.id).length
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={category === cat.id}
                  className={`compare-filter-pill ${category === cat.id ? 'is-active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  {cat.label}
                  <span>{count}</span>
                </button>
              )
            })}
          </div>
        </SectionBand>

        <SectionBand className="compare-dir-section" aria-label="Comparison directory">
          <div className="compare-dir-grid">
            {filtered.map((item) => (
              <Link
                key={item.slug}
                to="/compare/$slug"
                params={{ slug: item.slug }}
                className="compare-dir-card"
              >
                <DitherGlow
                  className="effect-layer compare-dir-dither"
                  position="top-right"
                  palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
                  intensity={0.18}
                  radius={0.55}
                  speed={0.12}
                />
                <div className="compare-dir-card-inner">
                  <div className="compare-dir-card-top">
                    <span className="compare-dir-cat">
                      {item.category === 'visual'
                        ? 'Visual review'
                        : item.category === 'qa'
                          ? 'QA & bugs'
                          : 'AI & workflow'}
                    </span>
                    <ArrowRight size={16} aria-hidden="true" className="compare-dir-arrow" />
                  </div>
                  <h2>Pinloom vs {item.name}</h2>
                  <p>{item.summary}</p>
                  <div className="compare-dir-foot">
                    <span>{item.priceSummary}</span>
                    <strong className="compare-dir-link">Read comparison</strong>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </SectionBand>

        <SectionBand spacing="tight" bleed="surface" aria-labelledby="compare-matrix-title">
          <div className="center-head">
            <span className="section-pill">Quick compare</span>
            <h2 id="compare-matrix-title" className="section-title">
              At-a-glance comparison matrix.
            </h2>
            <p className="section-lede">
              Pricing, free plans, open-source licensing, and AI coding agent handoff across all{' '}
              {comparisons.length} alternatives.
            </p>
          </div>

          <div
            className="compare-matrix-wrap"
            tabIndex={0}
            role="region"
            aria-label="At-a-glance visual website feedback comparison matrix"
          >
            <table className="compare-matrix">
              <thead>
                <tr>
                  <th scope="col">Tool</th>
                  <th scope="col">Free / Self-host</th>
                  <th scope="col">Paid starting price</th>
                  <th scope="col">Open source</th>
                  <th scope="col">AI / MCP handoff</th>
                </tr>
              </thead>
              <tbody>
                <tr className="is-pinloom">
                  <th scope="row">
                    <span className="compare-col-brand">
                      <span className="compare-col-dot" aria-hidden="true" />
                      Pinloom
                    </span>
                  </th>
                  <td>$0 self-hosted (MIT)</td>
                  <td>$10/mo ($70/yr, 7-day refund)</td>
                  <td>Yes (MIT)</td>
                  <td>Fix packets + MCP</td>
                </tr>
                {comparisons.map((item) => (
                  <tr key={item.slug}>
                    <th scope="row">
                      <Link
                        to="/compare/$slug"
                        params={{ slug: item.slug }}
                        className="text-link"
                      >
                        {item.name}
                      </Link>
                    </th>
                    <td>{item.quickFacts.freeForever}</td>
                    <td>{item.quickFacts.startingPaid}</td>
                    <td>{item.quickFacts.openSource}</td>
                    <td>{item.quickFacts.mcpReady}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="compare-foot">
            Facts checked against public pricing pages on{' '}
            {comparisons[0]?.checked ?? '30 December 2026'}. Select any tool above for the full
            breakdown and source link.
          </p>

          <div className="showcase-stack-links" aria-label="Related guides">
            <Link to="/self-host" className="showcase-stack-pill">
              Self-host free (MIT)
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
            <Link to="/use-cases" className="showcase-stack-pill">
              Stack &amp; team guides
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
            <Link to="/agents" className="showcase-stack-pill">
              Pinloom for AI agents
              <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </SectionBand>

        <SectionBand
          spacing="hero"
          className="compare-faq-section"
          aria-labelledby="compare-index-faq-title"
        >
          <div className="faq-grid">
            <div className="faq-intro">
              <span className="section-pill">Questions</span>
              <h2 id="compare-index-faq-title" className="section-title">
                Questions about switching.
              </h2>
              <p className="section-lede">
                Comparing tools for an upcoming client build? Email{' '}
                <a className="text-link" href={`mailto:${site.email}`}>
                  {site.email}
                </a>{' '}
                anytime.
              </p>
            </div>

            <div className="faq-list">
              {COMPARE_INDEX_FAQS.map((faq, index) => (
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
        </SectionBand>
      </LandingContainer>

      <SiteFooter />
    </div>
  )
}
