import { ArrowUpRight, Check, MousePointer2, Send } from 'lucide-react'

const proof = ['MIT licensed', 'No client accounts', 'Free plan, no card']

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Open-source client review for web studios
          </p>

          <h1 id="hero-title" className="hero-title">
            Client feedback that lands on the{' '}
            <span className="hero-mark">
              exact element.
              <svg viewBox="0 0 400 28" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M5 17 C72 7 137 23 210 13 C274 4 332 16 395 8"
                  fill="none"
                  stroke="#FF5A36"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="hero-lede">
            Your client clicks the thing that’s wrong and tells you what they want.{' '}
            <strong>Pinloom captures the screenshot, selector, page, and device</strong> — then
            hands your studio a fix-ready packet. No client accounts. No lost WhatsApp threads.
          </p>

          <div className="hero-ctas">
            <a href="#pricing" className="btn btn-primary btn-lg">
              Start free
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a href="#demo" className="btn btn-secondary btn-lg">
              <MousePointer2 size={17} aria-hidden="true" />
              Try the live demo
            </a>
          </div>

          <ul className="hero-proof" aria-label="Plan and licensing facts">
            {proof.map((item) => (
              <li key={item}>
                <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="hero-stage" aria-hidden="true">
          <svg className="hero-thread" viewBox="0 0 640 640" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M620 80 C470 10 352 112 414 196 C474 278 612 208 548 132 C490 64 350 92 306 214 C260 340 370 422 482 382 C572 350 580 244 494 230"
              stroke="#2F49FF"
              strokeOpacity="0.22"
              strokeWidth="1.6"
              strokeDasharray="3 8"
              strokeLinecap="round"
            />
            <circle cx="498" cy="230" r="10" fill="#FFE38A" stroke="#14151A" strokeWidth="1.5" />
            <path
              d="M606 438 C540 486 500 530 452 596"
              stroke="#FF5A36"
              strokeOpacity="0.4"
              strokeWidth="1.6"
              strokeDasharray="3 8"
              strokeLinecap="round"
            />
            <path
              d="M70 560 C128 520 178 500 232 512 C284 522 284 586 236 594 C196 600 184 550 224 536"
              stroke="#14151A"
              strokeOpacity="0.25"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>

          <div className="hero-browser">
            <div className="browser-bar">
              <div className="browser-dots">
                <span />
                <span />
                <span />
              </div>
              <div className="browser-url">
                <span>https://</span>marlowandmoss.com
              </div>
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
                        <stop offset="0" stopColor="#d7e3d0" />
                        <stop offset="1" stopColor="#eadfca" />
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
            <Send size={13} />
            Sent · 1 note → email + Slack
          </div>

          <div className="hero-note">
            <div className="hero-note-top">
              <span className="hero-note-pin">
                <i />
                h1.hero-title
              </span>
              <span className="hero-note-type">Design change</span>
            </div>
            <p>“Could the headline feel warmer? Maybe lead with the garden, not the service.”</p>
            <div className="hero-note-meta">
              <span>Maya · client</span>
              <span>·</span>
              <span>page / · 1440×900</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
