import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { navLinks } from '../lib/site'
import { Logo } from './Brand'
import { Container } from './Container'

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
      <div className="announcement">
        <Container className="announcement-inner">
          <a href="/#features" className="announcement-link">
            <span className="announcement-badge">New</span>
            <span>Your AI agent can now act on client notes over MCP.</span>
            <span className="announcement-more">
              See how it works
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </a>
        </Container>
      </div>

      <header className="site-header">
        <Container className="nav-inner">
          <Logo />

          <nav className="nav-links" aria-label="Primary">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="nav-link">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="nav-actions">
            <a href="/login" className="nav-signin">
              Sign in
            </a>
            <a href="/signup" className="btn btn-primary btn-sm nav-cta">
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
        </Container>

        {menuOpen ? (
          <div id="mobile-menu" className="mobile-menu">
            <Container>
              <nav aria-label="Mobile">
                {navLinks.map((link) => (
                  <a key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                    {link.label}
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                ))}
                <a href="/login" onClick={() => setMenuOpen(false)}>
                  Sign in
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              </nav>
              <a href="/signup" className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                Start free
              </a>
            </Container>
          </div>
        ) : null}
      </header>
    </>
  )
}
