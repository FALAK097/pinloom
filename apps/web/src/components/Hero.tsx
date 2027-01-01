import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'

import { SectionBand } from './Container'
import { HeroProductMockup } from './ProductMockups'

const proof = ['MIT open source', 'No client logins', '7-day refund']

export function Hero() {
  return (
    <SectionBand spacing="hero" className="hero" aria-labelledby="hero-title">
      <div className="hero-grid">
        <div className="hero-copy">
          <h1 id="hero-title" className="hero-title">
            Visual client feedback on live sites, without the chase.
          </h1>

          <p className="hero-lede">
            Add one script tag, send a private review link, and let clients pin notes right on the
            page. $19 one-time or $5/month Cloud, or free MIT self-host.
          </p>

          <div className="hero-ctas">
            <Link to="/signup" className="btn btn-primary btn-lg">
              Get started
            </Link>
            <a href="#demo" className="btn btn-secondary btn-lg">
              Try live demo
            </a>
          </div>

          <ul className="hero-proof" aria-label="Included">
            {proof.map((item) => (
              <li key={item}>
                <Check size={14} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-stage">
          <HeroProductMockup />
        </div>
      </div>
    </SectionBand>
  )
}
