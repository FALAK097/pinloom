import { ArrowRight, ArrowUpRight, Camera, Check, MousePointer2, Send } from 'lucide-react'

import { Container } from './Container'

const proof = ['Free plan, no card', 'No client accounts', 'One script tag']

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <Container className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Client review for web studios
          </p>

          <h1 id="hero-title" className="hero-title">
            Client feedback, pinned to the <span className="hero-accent">exact spot.</span>
          </h1>

          <p className="hero-lede">
            One tiny script lets your clients point at anything on their site and say what they
            want. Notes land in one calm inbox, ready to fix or hand to your AI agent.
          </p>

          <div className="hero-ctas">
            <a href="/signup" className="btn btn-primary btn-lg">
              Start free
              <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a href="#demo" className="btn btn-secondary btn-lg">
              <MousePointer2 size={17} aria-hidden="true" />
              Try the live demo
            </a>
          </div>

          <ul className="hero-proof" aria-label="Good to know">
            {proof.map((item) => (
              <li key={item}>
                <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-stage" aria-hidden="true">
          <div className="hero-glow" />

          <div className="hero-browser">
            <div className="browser-bar">
              <div className="browser-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="browser-url">marlowandmoss.com</div>
              <span className="hero-url-tag">Client view</span>
            </div>

            <div className="hero-site">
              <div className="hero-site-nav">
                <span>MARLOW &amp; MOSS</span>
                <span className="hero-site-links">
                  <span>Gardens</span>
                  <span>Process</span>
                  <span>Journal</span>
                </span>
              </div>

              <div className="hero-site-main">
                <div>
                  <h3 className="hero-hover">
                    <span className="hero-hover-label">
                      <MousePointer2 size={10} />
                      h1.hero-title
                    </span>
                    Gardens that feel like somewhere.
                  </h3>
                  <p>
                    Thoughtful landscapes for city homes and weekend places. We design, plant, and
                    tend the whole thing.
                  </p>
                  <span className="hero-site-cta">
                    Book a garden visit <ArrowUpRight size={11} />
                  </span>
                </div>

                <div className="hero-site-art">
                  <svg viewBox="0 0 320 340" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
                    <defs>
                      <linearGradient id="hero-sky" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#dbe9d5" />
                        <stop offset="1" stopColor="#f1ead9" />
                      </linearGradient>
                    </defs>
                    <rect width="320" height="340" fill="url(#hero-sky)" />
                    <circle cx="236" cy="88" r="44" fill="#f4d98e" />
                    <path d="M0 248 C72 204 106 234 160 208 C220 180 268 200 320 188 L320 340 L0 340 Z" fill="#7d9a78" />
                    <path d="M0 288 C78 254 146 286 204 260 C254 238 292 246 320 240 L320 340 L0 340 Z" fill="#4f7558" />
                    <path d="M0 322 C88 296 190 322 320 288 L320 340 L0 340 Z" fill="#244635" />
                    <path d="M44 258 C46 206 44 156 40 112" stroke="#234333" strokeWidth="5" strokeLinecap="round" fill="none" />
                    <path d="M40 144 C18 126 14 106 16 90 C36 98 48 112 40 144 Z" fill="#315b41" />
                    <path d="M42 168 C66 142 82 126 88 102 C60 110 44 128 42 168 Z" fill="#3f6c4b" />
                    <path d="M41 202 C18 186 6 166 6 148 C28 156 44 174 41 202 Z" fill="#2c543c" />
                    <path d="M272 278 C268 232 262 198 250 166" stroke="#224031" strokeWidth="4" strokeLinecap="round" fill="none" />
                    <path d="M258 190 C280 170 286 150 284 130 C264 142 254 160 258 190 Z" fill="#355f45" />
                    <path d="M266 226 C242 208 232 188 234 170 C254 180 268 198 266 226 Z" fill="#3e6a4b" />
                    <path d="M146 280 C146 250 148 222 156 194" stroke="#203b2d" strokeWidth="3" strokeLinecap="round" fill="none" />
                    <circle cx="157" cy="184" r="18" fill="#d98461" />
                    <circle cx="139" cy="204" r="12" fill="#e7a47e" />
                    <circle cx="174" cy="204" r="13" fill="#cf7553" />
                    <circle cx="158" cy="210" r="10" fill="#f0bd8c" />
                    <path d="M196 300 L238 300 L228 322 L206 322 Z" fill="#b45e43" />
                    <path d="M202 286 C202 268 206 254 217 246 C228 254 232 268 232 286 Z" fill="#d97958" />
                    <path d="M217 286 L217 264" stroke="#6a3528" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
              </div>

              <div className="hero-site-cards">
                <div className="hero-site-card">
                  <strong>Garden design</strong>
                  Planting plans, paths and lighting.
                </div>
                <div className="hero-site-card">
                  <strong>Planting</strong>
                  Right plant, right place.
                </div>
                <div className="hero-site-card">
                  <strong>Garden care</strong>
                  Seasonal tending, all year.
                </div>
              </div>
            </div>
          </div>

          <div className="hero-sent">
            <Send size={13} aria-hidden="true" />
            Sent to email + Slack
          </div>

          <div className="hero-shot-badge">
            <Camera size={13} aria-hidden="true" />
            Screenshot attached
          </div>

          <div className="hero-note">
            <div className="hero-note-top">
              <span className="hero-note-pin">
                <span className="hero-pin-dot" aria-hidden="true" />
                h1.hero-title
              </span>
              <span className="hero-note-type">Design change</span>
            </div>
            <p>“Could the headline feel warmer? Lead with the garden.”</p>
            <div className="hero-note-meta">
              <span>Maya · client</span>
              <span>·</span>
              <span>page /</span>
            </div>
          </div>
        </div>
      </Container>
    </section>
  )
}
