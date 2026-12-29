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
import { site } from '../lib/site'

const highlights = [
  'MIT open source & self-hostable',
  'Free forever plan (no 7-day clock)',
  'No client logins required',
  'AI fix packets & remote MCP',
  'Flat $10/mo ($70/yr) Pro plan',
] as const

export const Route = createFileRoute('/compare/')({
  head: () => ({
    meta: [
      { title: 'Compare Pinloom · All alternatives side by side' },
      {
        name: 'description',
        content:
          'Honest side-by-side comparisons of Pinloom against Pastel, Marker.io, BugHerd, Markup.io, Ruttl, Userback, Usersnap, Feedbucket, Agentation, and Loom & Email.',
      },
      { property: 'og:title', content: 'Compare Pinloom · All alternatives' },
      { property: 'og:url', content: `${site.url}/compare` },
    ],
    links: [{ rel: 'canonical', href: `${site.url}/compare` }],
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
      </LandingContainer>

      <SiteFooter />
    </div>
  )
}
