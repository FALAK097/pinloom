import { Link } from '@tanstack/react-router'

import { comparisons } from '../lib/comparisons'
import { site } from '../lib/site'
import { Logo } from './Brand'
import { Container } from './Container'

const productLinks = [
  { label: 'Live demo', href: '/#demo' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'Integrations', href: '/#integrations' },
  { label: 'Pricing', href: '/#pricing' },
  { label: 'Sign in', href: '/login' },
  { label: 'Start free', href: '/signup' },
]

const resourceLinks = [
  { label: 'Contact', href: `mailto:${site.email}`, external: true },
  { label: 'GitHub', href: site.github, external: true },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Container>
        <hr className="footer-rule" />

        <div className="footer-grid">
          <div className="footer-brand">
            <Logo />
            <p>
              Client feedback, pinned to the exact spot. Built for web studios that ship every week.
            </p>
            <div className="footer-badges">
              <span className="footer-badge">MIT Open Source</span>
              <span className="footer-badge">Built on Cloudflare</span>
            </div>
          </div>

          <div className="footer-col">
            <h3>Product</h3>
            <ul>
              {productLinks.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith('/#') ? (
                    <Link to="/" hash={link.href.slice(2)}>
                      {link.label}
                    </Link>
                  ) : link.href === '/login' ? (
                    <Link to="/login">{link.label}</Link>
                  ) : link.href === '/signup' ? (
                    <Link to="/signup">{link.label}</Link>
                  ) : (
                    <a href={link.href}>{link.label}</a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Compare</h3>
            <ul>
              {comparisons.map((item) => (
                <li key={item.slug}>
                  <Link to="/compare/$slug" params={{ slug: item.slug }}>
                    Pinloom vs {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Resources</h3>
            <ul>
              {resourceLinks.map((link) =>
                'external' in link && link.external ? (
                  <li key={link.label}>
                    <a href={link.href} target="_blank" rel="noreferrer">
                      {link.label}
                    </a>
                  </li>
                ) : (
                  <li key={link.label}>
                    <Link to={link.href}>{link.label}</Link>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Pinloom · Open source under the MIT License</span>
          <span className="footer-built">
            Built by{' '}
            <a href={site.studio} target="_blank" rel="noreferrer">
              {site.studioName}
            </a>
          </span>
          <span>
            <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
          </span>
        </div>
      </Container>
    </footer>
  )
}
