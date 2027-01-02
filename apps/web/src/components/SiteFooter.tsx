import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUp, ArrowUpRight, Mail } from 'lucide-react'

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

export function SiteFooter() {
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
                <img src="/integrations/github.svg" alt="" width={16} height={16} />
              </a>
              <a
                href={`mailto:${site.email}`}
                className="footer-icon-btn"
                aria-label="Email Pinloom"
                title={site.email}
              >
                <Mail size={16} aria-hidden="true" />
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
                <Link to="/mcp">Connect MCP</Link>
              </li>
              <li>
                <Link to="/migrate">Migrate to Pinloom</Link>
              </li>
              <li>
                <Link to="/guides">Install guides</Link>
              </li>
              <li>
                <Link to="/blog">Blog</Link>
              </li>
              <li>
                <Link to="/tools">Free tools</Link>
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
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Community</h3>
            <ul>
              <li>
                <a
                  href={site.community.feedback}
                  target="_blank"
                  rel="noopener"
                  className="footer-ext-link"
                >
                  Feedback
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href={site.community.roadmap}
                  target="_blank"
                  rel="noopener"
                  className="footer-ext-link"
                >
                  Roadmap
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link to="/changelog">Changelog</Link>
              </li>
              <li>
                <Link to="/about">About</Link>
              </li>
              <li>
                <Link to="/support">Support</Link>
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
                  className="footer-ext-link"
                >
                  Waitlyze
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://cogni.morrowoodstudio.dev"
                  target="_blank"
                  rel="noopener"
                  className="footer-ext-link"
                >
                  Cogni
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="https://morrowoodstudio.dev"
                  target="_blank"
                  rel="noopener"
                  className="footer-ext-link"
                >
                  Morrowood Studio
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
              <li>
                <Link to="/refund-policy">Refund policy</Link>
              </li>
              <li>
                <Link to="/fair-use">Lifetime &amp; fair use</Link>
              </li>
              <li>
                <Link to="/security">Security &amp; data</Link>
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
                  className="footer-top-btn"
                  onClick={handleBackToTop}
                  aria-label="Back to top"
                >
                  Top
                  <ArrowUp size={14} aria-hidden="true" />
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
