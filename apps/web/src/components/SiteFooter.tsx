import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUp, ArrowUpRight, Check, Copy, Mail } from 'lucide-react'
import { useState } from 'react'

import { comparisons } from '../lib/comparisons'
import { site } from '../lib/site'
import { Logo, LogoMark } from './Brand'
import { Container } from './Container'
import { DitherGlow } from './dithercn/dither-glow'
import { DitherText } from './dithercn/dither-text'

const featuredSlugs = ['pastel', 'marker-io', 'bugherd', 'markup-io', 'userback']
const featuredComparisons = featuredSlugs
  .map((slug) => comparisons.find((item) => item.slug === slug))
  .filter((item): item is NonNullable<typeof item> => Boolean(item))

const EMBED_SNIPPET = `<script src="${site.url}/widget.js" defer></script>`

export function SiteFooter() {
  const [copied, setCopied] = useState(false)

  function handleCopyEmbed() {
    navigator.clipboard?.writeText(EMBED_SNIPPET).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  function handleBackToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="site-footer">
      <Container>
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>
              Client feedback, pinned to the exact spot. Built for web studios that ship every week.
            </p>
            <div className="footer-social">
              <a
                href={site.github}
                target="_blank"
                rel="noopener"
                className="footer-icon-btn"
                aria-label="Pinloom on GitHub"
                title="GitHub"
              >
                <img src="/integrations/github.svg" alt="" width={18} height={18} />
              </a>
              <a
                href={`mailto:${site.email}`}
                className="footer-icon-btn"
                aria-label="Email Pinloom"
                title={site.email}
              >
                <Mail size={18} strokeWidth={1.9} aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="footer-col">
            <h3>Product</h3>
            <ul>
              <li>
                <Link to="/" hash="demo">
                  Live demo
                </Link>
              </li>
              <li>
                <Link to="/" hash="how-it-works">
                  How it works
                </Link>
              </li>
              <li>
                <Link to="/" hash="integrations">
                  Integrations
                </Link>
              </li>
              <li>
                <Link to="/agents">AI agents</Link>
              </li>
              <li>
                <Link to="/use-cases">Use cases</Link>
              </li>
              <li>
                <Link to="/self-host">Self-hosting</Link>
              </li>
              <li>
                <Link to="/" hash="pricing">
                  Pricing
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Compare</h3>
            <ul>
              {featuredComparisons.map((item) => (
                <li key={item.slug}>
                  <Link to="/compare/$slug" params={{ slug: item.slug }}>
                    Pinloom vs {item.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link to="/compare" className="footer-all-link">
                  All comparisons
                  <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Company</h3>
            <ul>
              <li>
                <a
                  href="https://waitlyze.com"
                  target="_blank"
                  rel="noopener"
                  className="footer-all-link"
                >
                  Waitlyze
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://cogni.morrowoodstudio.dev"
                  target="_blank"
                  rel="noopener"
                  className="footer-all-link"
                >
                  Cogni
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://morrowoodstudio.dev"
                  target="_blank"
                  rel="noopener"
                  className="footer-all-link"
                >
                  Morrowood Studio
                  <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link to="/refund-policy">Refund policy</Link>
              </li>
              <li>
                <Link to="/privacy">Privacy</Link>
              </li>
              <li>
                <Link to="/terms">Terms</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Cool interactive dither footer centerpiece */}
        <div className="footer-showcase">
          <DitherGlow
            className="effect-layer"
            position="bottom"
            palette={['#FAF8F6', '#FDEAE3', '#E54D2E']}
            intensity={0.28}
            radius={0.78}
            speed={0.14}
          />
          <div className="footer-showcase-inner">
            <div className="footer-utility-bar">
              <div className="footer-utility-left">
                <LogoMark size={32} interactive />
                <span className="footer-utility-note">One script tag. Zero client logins.</span>
              </div>

              <div className="footer-utility-right">
                <button
                  type="button"
                  className="footer-embed-btn"
                  onClick={handleCopyEmbed}
                  aria-label="Copy Pinloom embed script"
                >
                  <code>&lt;script src=&quot;.../widget.js&quot; defer&gt;</code>
                  <span className="footer-embed-action">
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? 'Copied' : 'Copy'}
                  </span>
                </button>
                <button
                  type="button"
                  className="footer-top-btn"
                  onClick={handleBackToTop}
                  aria-label="Back to top"
                >
                  Top
                  <ArrowUp size={13} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="footer-dither-word" aria-hidden="true">
              <DitherText
                as="div"
                fill="gradient"
                direction="down"
                from={0.96}
                to={0.16}
                color="orange"
                cell={3}
                speed={0.65}
              >
                pinloom
              </DitherText>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Pinloom · Open source under the MIT License</span>
          <span className="footer-built">
            Built by{' '}
            <a href={site.studio} target="_blank" rel="noopener">
              {site.studioName}
            </a>
          </span>
        </div>
      </Container>
    </footer>
  )
}
