import { Link } from '@tanstack/react-router'
import { Logo } from './Brand'
import { site } from '../lib/site'

const columns = [
  {
    title: 'Product',
    links: [
      { label: 'Live demo', href: '/#demo' },
      { label: 'How it works', href: '/#how-it-works' },
      { label: 'Pricing', href: '/#pricing' },
      { label: 'Docs', href: '/docs' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Brand', href: '/brand' },
      { label: 'llms.txt', href: '/llms.txt' },
      { label: 'GitHub', href: site.github, external: true },
      { label: 'Contact', href: `mailto:${site.email}`, external: true },
    ],
  },
  {
    title: 'Open source',
    links: [
      { label: 'MIT License', href: `${site.github}/blob/main/LICENSE`, external: true },
      { label: 'Contributing', href: `${site.github}/blob/main/CONTRIBUTING.md`, external: true },
      { label: 'Security', href: `${site.github}/blob/main/SECURITY.md`, external: true },
      { label: 'Privacy', href: '/privacy' },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo tone="paper" />
            <p>
              Client feedback that lands on the exact element — and closes the loop. Open source,
              self-hostable, and built for studios that ship websites every week.
            </p>
          </div>

          {columns.map((column) => (
            <div className="footer-col" key={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) =>
                  'external' in link && link.external ? (
                    <li key={link.label}>
                      <a href={link.href} target="_blank" rel="noreferrer">
                        {link.label}
                      </a>
                    </li>
                  ) : (
                    <li key={link.label}>
                      {link.href.startsWith('/') && !link.href.startsWith('/#') ? (
                        <Link to={link.href}>{link.label}</Link>
                      ) : (
                        <a href={link.href}>{link.label}</a>
                      )}
                    </li>
                  ),
                )}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer-bottom">
          <span>© 2026 Pinloom · MIT licensed</span>
          <span className="footer-built">
            <i aria-hidden="true" />
            Built by{' '}
            <a href={site.studio} target="_blank" rel="noreferrer">
              {site.studioName}
            </a>
          </span>
          <span>
            <Link to="/privacy">Privacy</Link> · <Link to="/terms">Terms</Link>
          </span>
        </div>
      </div>
    </footer>
  )
}
