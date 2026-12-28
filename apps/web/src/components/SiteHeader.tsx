import { ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { navLinks, site } from '../lib/site'
import { Logo } from './Brand'
import { GithubIcon } from './icons'

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <>
      <div className="announce">
        <div className="wrap announce-inner">
          <span>Open source from day one. MIT licensed.</span>
          <span className="announce-sep" aria-hidden="true" />
          <a href={site.github} target="_blank" rel="noreferrer">
            Star Pinloom on GitHub
            <ArrowUpRight size={13} aria-hidden="true" />
          </a>
        </div>
      </div>

      <header className="site-header">
        <div className="wrap nav-inner">
          <Logo />

          <nav className="nav-links" aria-label="Primary">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="nav-link">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <a
              href={site.github}
              target="_blank"
              rel="noreferrer"
              className="nav-github"
              aria-label="Pinloom on GitHub"
            >
              <GithubIcon size={17} />
              <span>GitHub</span>
            </a>
            <a href="/#pricing" className="btn btn-primary btn-sm nav-cta">
              Start free
            </a>
            <button
              type="button"
              className="nav-menu-btn"
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={19} aria-hidden="true" /> : <Menu size={19} aria-hidden="true" />}
            </button>
          </div>
        </div>

        {menuOpen ? (
          <div id="mobile-menu" className="mobile-menu">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                {link.label}
                <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            ))}
            <a href={site.github} target="_blank" rel="noreferrer" onClick={() => setMenuOpen(false)}>
              GitHub
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a href="/#pricing" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
              Start free
            </a>
          </div>
        ) : null}
      </header>
    </>
  )
}
