import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Check } from 'lucide-react'
import { useState } from 'react'

import { LandingContainer, SectionBand } from '../components/Container'
import { DitherGlow } from '../components/dithercn/dither-glow'
import { RadialGlow } from '../components/gradients/radial-glow'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import {
  breadcrumbSchema,
  buildHead,
  graphSchema,
  itemListSchema,
  webPageSchema,
} from '../lib/seo'
import { useCaseCategories, useCases, type UseCaseCategory } from '../lib/use-cases'

const INDEX_TITLE = 'Use Cases · Visual Website Feedback by Stack & Team'
const INDEX_DESCRIPTION =
  'Step-by-step guides to collecting client website feedback for web agencies, freelancers, Webflow, Shopify, WordPress, and Next.js with zero client logins.'

const highlights = [
  '15.2 KB Shadow DOM widget',
  'Zero client logins required',
  '$10/mo Cloud · 7-day refund',
  'MIT open source · $0 self-hosted',
] as const

export const Route = createFileRoute('/use-cases/')({
  head: () =>
    buildHead({
      title: INDEX_TITLE,
      description: INDEX_DESCRIPTION,
      path: '/use-cases',
      jsonLd: graphSchema([
        webPageSchema({
          type: 'CollectionPage',
          name: INDEX_TITLE,
          description: INDEX_DESCRIPTION,
          path: '/use-cases',
        }),
        itemListSchema(
          'Pinloom Use Cases & Stack Guides',
          useCases.map((item) => ({
            name: item.shortTitle,
            path: `/use-cases/${item.slug}`,
            description: item.metaDescription,
          })),
        ),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Use cases', path: '/use-cases' },
        ]),
      ]),
    }),
  component: UseCasesIndexPage,
})

function UseCasesIndexPage() {
  const [category, setCategory] = useState<'all' | UseCaseCategory>('all')

  const filtered =
    category === 'all' ? useCases : useCases.filter((item) => item.category === category)

  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <LandingContainer id="main-content">
        <SectionBand spacing="hero" className="uc-hero" aria-labelledby="uc-dir-title">
          <div className="center-head">
            <span className="section-pill">Use cases &amp; stack guides</span>
            <h1 id="uc-dir-title" className="uc-dir-title">
              Client feedback built for how your team ships.
            </h1>
            <p className="section-lede">
              Step-by-step setup guides for agencies, solo freelancers, Webflow, Shopify, WordPress,
              and Next.js — one 15.2 KB script, zero client logins, clean code handoffs.
            </p>
          </div>

          <div className="uc-highlights" aria-label="Pinloom highlights">
            {highlights.map((item) => (
              <span key={item} className="uc-highlight-pill">
                <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                {item}
              </span>
            ))}
          </div>

          <div className="uc-filter-row" role="group" aria-label="Filter use cases">
            {useCaseCategories.map((cat) => {
              const count =
                cat.id === 'all'
                  ? useCases.length
                  : useCases.filter((u) => u.category === cat.id).length
              return (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={category === cat.id}
                  className={`uc-filter-pill ${category === cat.id ? 'is-active' : ''}`}
                  onClick={() => setCategory(cat.id)}
                >
                  {cat.label}
                  <span>{count}</span>
                </button>
              )
            })}
          </div>
        </SectionBand>

        <SectionBand className="uc-dir-section" aria-label="Use case directory">
          <div className="uc-grid">
            {filtered.map((item) => (
              <Link
                key={item.slug}
                to="/use-cases/$slug"
                params={{ slug: item.slug }}
                className="uc-card"
              >
                <DitherGlow
                  className="effect-layer uc-card-dither"
                  position="top-right"
                  palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
                  intensity={0.18}
                  radius={0.55}
                  speed={0.12}
                />
                <div className="uc-card-inner">
                  <div className="uc-card-top">
                    <span className="uc-badge">{item.badge}</span>
                    <ArrowRight size={16} aria-hidden="true" className="uc-card-arrow" />
                  </div>
                  <h2>{item.shortTitle}</h2>
                  <p>{item.lede}</p>
                  <div className="uc-card-foot">
                    <span>{item.steps.length}-step setup guide</span>
                    <strong className="uc-card-link">Read guide</strong>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </SectionBand>

        <SectionBand className="uc-crosslinks-section" aria-labelledby="uc-crosslinks-title">
          <div className="uc-crosslinks-head">
            <span className="section-pill">Keep exploring</span>
            <h2 id="uc-crosslinks-title" className="section-title">
              Connect AI agents or compare alternatives.
            </h2>
          </div>
          <div className="uc-crosslinks-grid">
            <Link to="/agents" className="uc-crosslink-card">
              <div className="uc-card-top">
                <span className="uc-badge">AI &amp; MCP</span>
                <ArrowRight size={16} aria-hidden="true" className="uc-card-arrow" />
              </div>
              <h3>Pinloom for AI coding agents</h3>
              <p>
                Hand structured markdown fix packets or connect Claude Code, Cursor, and Codex over
                the remote MCP server at /api/mcp.
              </p>
              <strong className="uc-card-link">
                Explore agent setup <ArrowRight size={14} aria-hidden="true" />
              </strong>
            </Link>

            <Link to="/compare" className="uc-crosslink-card">
              <div className="uc-card-top">
                <span className="uc-badge">Comparisons</span>
                <ArrowRight size={16} aria-hidden="true" className="uc-card-arrow" />
              </div>
              <h3>Compare Pinloom side by side</h3>
              <p>
                Honest breakdowns against Pastel, Marker.io, BugHerd, Markup.io, Ruttl, Feedbucket,
                Userback, Usersnap, Agentation, and Loom &amp; Email.
              </p>
              <strong className="uc-card-link">
                View all comparisons <ArrowRight size={14} aria-hidden="true" />
              </strong>
            </Link>
          </div>
        </SectionBand>

        <SectionBand className="final-cta" aria-labelledby="uc-index-cta-title">
          <div className="final-cta-surface">
            <RadialGlow
              className="effect-layer"
              colors={['#FDE7DF', '#F8C7B6', '#E54D2E']}
              background="#FAF8F6"
              speed={0.18}
              grain={0.05}
              maxDpr={1.25}
            />
            <div className="final-cta-scrim" aria-hidden="true" />
            <div className="final-cta-inner">
              <h2 id="uc-index-cta-title" className="final-cta-title">
                Start collecting pinned client feedback in under two minutes.
              </h2>
              <div className="final-cta-actions">
                <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-lg">
                  Get started
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/self-host" className="btn btn-secondary btn-lg">
                  Self-host free (MIT)
                </Link>
              </div>
            </div>
          </div>
        </SectionBand>
      </LandingContainer>

      <SiteFooter />
    </div>
  )
}
