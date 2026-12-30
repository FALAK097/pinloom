import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'

import { navLinks } from '../lib/site'
import { Logo } from './Brand'
import { Container } from './Container'

function NavLinkItem({
  href,
  className,
  onClick,
  children,
}: {
  href: string
  className?: string
  onClick?: () => void
  children: React.ReactNode
}) {
  if (href.startsWith('/#')) {
    return (
      <Link to="/" hash={href.slice(2)} className={className} onClick={onClick}>
        {children}
      </Link>
    )
  }
  if (href.startsWith('/')) {
    return (
      <Link to={href} className={className} onClick={onClick}>
        {children}
      </Link>
    )
  }
  return (
    <a href={href} className={className} onClick={onClick}>
      {children}
    </a>
  )
}

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 8)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <>
      <div className="announcement">
        <Container className="announcement-inner">
          <Link to="/agents" className="announcement-link">
            <span>New: Your AI agent can now act on Pinloom notes over MCP.</span>
            <span className="announcement-more">
              See how it works
              <ArrowRight size={14} aria-hidden="true" />
            </span>
          </Link>
        </Container>
      </div>

      <header className={scrolled ? 'site-header is-scrolled' : 'site-header'}>
        <Container className="nav-inner">
          <Logo />

          <nav className="nav-links" aria-label="Primary">
            {navLinks.map((link) => (
              <NavLinkItem key={link.href} href={link.href} className="nav-link">
                {link.label}
              </NavLinkItem>
            ))}
          </nav>

          <div className="nav-actions">
            <Link to="/login" className="btn btn-secondary btn-sm nav-signin">
              Sign in
            </Link>
            <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-sm nav-cta">
              Get started
            </Link>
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
                  <NavLinkItem key={link.href} href={link.href} onClick={() => setMenuOpen(false)}>
                    {link.label}
                    <ArrowUpRight size={18} aria-hidden="true" />
                  </NavLinkItem>
                ))}
              </nav>
              <div className="mobile-menu-actions">
                <Link to="/login" className="btn btn-secondary" onClick={() => setMenuOpen(false)}>
                  Sign in
                </Link>
                <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary" onClick={() => setMenuOpen(false)}>
                  Get started
                </Link>
              </div>
            </Container>
          </div>
        ) : null}
      </header>
    </>
  )
}
