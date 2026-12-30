import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { ArrowRight, Check, ClipboardCopy, MousePointer2 } from 'lucide-react'
import { useState } from 'react'

import { LandingContainer, SectionBand } from '../components/Container'
import { DitherGlow } from '../components/dithercn/dither-glow'
import { RadialGlow } from '../components/gradients/radial-glow'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { getComparison } from '../lib/comparisons'
import {
  absoluteUrl,
  breadcrumbSchema,
  buildHead,
  faqPageSchema,
  graphSchema,
  howToSchema,
  webPageSchema,
} from '../lib/seo'
import { site } from '../lib/site'
import { getUseCase, type UseCase } from '../lib/use-cases'

export const Route = createFileRoute('/use-cases/$slug')({
  loader: ({ params }): UseCase => {
    const useCase = getUseCase(params.slug)
    if (!useCase) throw notFound()
    return useCase
  },
  head: ({ params }) => {
    const useCase = getUseCase(params.slug)
    if (!useCase) {
      return buildHead({
        title: 'Use Case Not Found · Pinloom',
        description: site.description,
        path: `/use-cases/${params.slug}`,
        robots: 'noindex, nofollow',
      })
    }

    const pagePath = `/use-cases/${useCase.slug}`
    const pageUrl = absoluteUrl(pagePath)

    return buildHead({
      title: useCase.metaTitle,
      description: useCase.metaDescription,
      path: pagePath,
      jsonLd: graphSchema([
        webPageSchema({
          type: 'WebPage',
          name: useCase.metaTitle,
          description: useCase.metaDescription,
          path: pagePath,
        }),
        howToSchema({
          name: useCase.title,
          description: useCase.metaDescription,
          steps: useCase.steps,
        }),
        faqPageSchema(useCase.faqs, pageUrl),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Use cases', path: '/use-cases' },
          { name: useCase.name, path: pagePath },
        ]),
      ]),
    })
  },
  component: UseCaseDetailPage,
})

function UseCaseDetailPage() {
  const { slug } = Route.useParams()
  const useCase = getUseCase(slug)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  if (!useCase) return null

  const installCode = useCase.installCode

  const relatedComparisons = useCase.relatedCompareSlugs
    .map((relatedSlug) => getComparison(relatedSlug))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))

  const relatedGuides = useCase.relatedUseCaseSlugs
    .map((relatedSlug) => getUseCase(relatedSlug))
    .filter((item): item is UseCase => Boolean(item))

  async function handleCopy() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(installCode)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
    window.setTimeout(() => setCopyState('idle'), 2200)
  }

  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <LandingContainer id="main-content">
        {/* Hero */}
        <SectionBand spacing="hero" className="uc-detail-hero" aria-labelledby="uc-title">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/use-cases">Use cases</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{useCase.name}</span>
          </nav>

          <div className="center-head">
            <span className="section-pill">{useCase.badge}</span>
            <h1 id="uc-title" className="uc-detail-title">
              {useCase.title}
            </h1>
            <p className="uc-detail-lede">{useCase.lede}</p>
            <div className="uc-hero-ctas">
              <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-lg">
                Get started
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link to="/self-host" className="btn btn-secondary btn-lg">
                Self-host free (MIT)
              </Link>
            </div>
          </div>

          <aside className="aeo-summary-card uc-quick-answer" aria-label="Quick answer">
            <span className="aeo-summary-label">Quick answer</span>
            <p>{useCase.answerSummary}</p>
          </aside>
        </SectionBand>

        {/* Copyable install snippet */}
        <SectionBand className="uc-install-section" aria-labelledby="uc-install-title">
          <div className="uc-install-card">
            <div className="uc-install-copy">
              <span className="section-pill">Setup snippet</span>
              <h2 id="uc-install-title" className="uc-section-heading">
                {useCase.installTitle}
              </h2>
              <p>{useCase.installNote}</p>
              <div className="uc-install-meta">
                <span>
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  15.2 KB gzipped
                </span>
                <span>
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  Isolated Shadow DOM
                </span>
                <span>
                  <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                  Hidden from normal visitors
                </span>
              </div>
            </div>

            <div className="uc-code-box">
              <div className="uc-code-head">
                <span>{useCase.name} snippet</span>
                <button
                  type="button"
                  className="if-copy-btn"
                  onClick={() => void handleCopy()}
                  aria-label={
                    copyState === 'copied'
                      ? 'Copied'
                      : copyState === 'failed'
                        ? 'Copy failed — select manually'
                        : 'Copy snippet'
                  }
                  title={
                    copyState === 'copied'
                      ? 'Copied'
                      : copyState === 'failed'
                        ? 'Copy failed — select manually'
                        : 'Copy snippet'
                  }
                >
                  {copyState === 'copied' ? (
                    <Check size={13} aria-hidden="true" />
                  ) : (
                    <ClipboardCopy size={13} aria-hidden="true" />
                  )}
                </button>
              </div>
              <pre>
                <code>{useCase.installCode}</code>
              </pre>
            </div>
          </div>
        </SectionBand>

        {/* How it works — 3 numbered steps */}
        <SectionBand className="uc-steps-section" aria-labelledby="uc-steps-title">
          <div className="center-head">
            <span className="section-pill">How it works</span>
            <h2 id="uc-steps-title" className="section-title">
              Three steps from setup to sign-off.
            </h2>
          </div>

          <ol className="uc-steps-grid">
            {useCase.steps.map((step, idx) => (
              <li key={step.name} className="uc-step-card">
                <span className="uc-step-num" aria-hidden="true">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3>{step.name}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </SectionBand>

        {/* Benefits — 4 cards with subtle corner DitherGlow */}
        <SectionBand className="uc-benefits-section" aria-labelledby="uc-benefits-title">
          <div className="center-head">
            <span className="section-pill">Built for {useCase.name}</span>
            <h2 id="uc-benefits-title" className="section-title">
              Why it works for {useCase.name}.
            </h2>
          </div>

          <div className="uc-benefits-grid">
            {useCase.benefits.map((benefit) => (
              <article key={benefit.title} className="uc-benefit-card">
                <DitherGlow
                  className="effect-layer uc-card-dither"
                  position="top-right"
                  palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
                  intensity={0.14}
                  radius={0.5}
                  speed={0.12}
                />
                <div className="uc-benefit-content">
                  <h3>{benefit.title}</h3>
                  <p>{benefit.body}</p>
                </div>
              </article>
            ))}
          </div>
        </SectionBand>

        {/* FAQ */}
        <SectionBand className="faq-section" aria-labelledby="uc-faq-title">
          <div className="faq-grid">
            <div className="faq-intro">
              <span className="section-pill">Questions</span>
              <h2 id="uc-faq-title" className="section-title">
                Frequently asked questions.
              </h2>
              <p className="section-lede">
                Need help configuring Pinloom on your {useCase.name} workflow? Email{' '}
                <a className="text-link" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
                .
              </p>
            </div>
            <div className="faq-list">
              {useCase.faqs.map((faq, idx) => (
                <details className="faq-item" key={faq.q} open={idx === 0}>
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

        {/* Related comparisons & guides */}
        <SectionBand className="uc-related-section" aria-labelledby="uc-related-title">
          <div className="uc-related-head">
            <h2 id="uc-related-title">Related comparisons &amp; guides</h2>
            <Link to="/use-cases" className="text-link compare-all-link">
              All use cases
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>

          <div className="uc-related-columns">
            <div className="uc-related-group">
              <h3>Compare alternatives</h3>
              <ul className="uc-related-list">
                {relatedComparisons.map((item) => (
                  <li key={item.slug}>
                    <Link
                      to="/compare/$slug"
                      params={{ slug: item.slug }}
                      className="uc-related-item"
                    >
                      <div>
                        <strong>Pinloom vs {item.name}</strong>
                        <span>{item.priceSummary}</span>
                      </div>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="uc-related-group">
              <h3>More setup guides</h3>
              <ul className="uc-related-list">
                {relatedGuides.map((guide) => (
                  <li key={guide.slug}>
                    <Link
                      to="/use-cases/$slug"
                      params={{ slug: guide.slug }}
                      className="uc-related-item"
                    >
                      <div>
                        <strong>{guide.shortTitle}</strong>
                        <span>{guide.badge}</span>
                      </div>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </SectionBand>

        {/* Final CTA */}
        <SectionBand className="final-cta" aria-labelledby="uc-cta-title">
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
              <h2 id="uc-cta-title" className="final-cta-title">
                Ready to simplify {useCase.name} client reviews?
              </h2>
              <div className="final-cta-actions">
                <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-lg">
                  Get started
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/" hash="demo" className="btn btn-secondary btn-lg">
                  <MousePointer2 size={17} aria-hidden="true" />
                  Try live demo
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
