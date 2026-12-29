import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'

import { SectionBand } from './Container'
import { HeroProductMockup } from './ProductMockups'

const proof = ['Free forever plan', 'No client accounts', 'MIT open source']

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
            page. Everything lands in one calm inbox, ready for your team or AI coding agent.
          </p>

          <div className="hero-ctas">
            <Link to="/signup" className="btn btn-primary btn-lg">
              Start free
            </Link>
            <a href="#demo" className="btn btn-secondary btn-lg">
              Try live demo
            </a>
          </div>

          <ul className="hero-proof" aria-label="Included">
            {proof.map((item) => (
              <li key={item}>
                <Check size={15} strokeWidth={2.2} aria-hidden="true" />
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
