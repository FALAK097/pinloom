import { createFileRoute } from '@tanstack/react-router'

import { Logo } from '../components/Brand'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { site } from '../lib/site'

const title = 'Pinloom brand — Logo, colour, type and voice'
const description =
  'The Pinloom brand kit: the pin-and-loop mark, paper and ink palette, Bricolage Grotesque + Instrument Sans typography, and the voice rules for a studio-friendly open-source product.'

export const Route = createFileRoute('/brand')({
  head: () => ({
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:url', content: `${site.url}/brand` },
    ],
    links: [{ rel: 'canonical', href: `${site.url}/brand` }],
  }),
  component: BrandPage,
})

const swatches = [
  { name: 'Paper', role: 'Backgrounds, calm space', hex: '#F7F3EB', dark: false },
  { name: 'Ink', role: 'Type, borders, dark sections', hex: '#14151A', dark: true },
  { name: 'Thread Coral', role: 'Pins, action, highlights', hex: '#FF5A36', dark: false },
  { name: 'Loom Iris', role: 'Hover labels, focus rings', hex: '#2F49FF', dark: true },
  { name: 'Butter', role: 'Warm surfaces, sent states', hex: '#FFE38A', dark: false },
  { name: 'Mint', role: 'Resolved, success, calm cards', hex: '#BFE5CF', dark: false },
  { name: 'Sky', role: 'Secondary highlight', hex: '#B9D6FF', dark: false },
  { name: 'Lilac', role: 'Occasional accent only', hex: '#DCCBFF', dark: false },
]

function BrandPage() {
  return (
    <div className="subpage">
      <a href="#brand-main" className="skip-link">
        Skip to brand kit
      </a>
      <SiteHeader />
      <main id="brand-main">
        <header className="subpage-hero">
          <div className="wrap">
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Brand kit · v1.0
            </p>
            <h1>Warm like a pinboard. Sharp like a selector.</h1>
            <p>
              Pinloom sits between two worlds: a client who wants to point at a thing, and a
              developer who needs to find it in code. The brand has to feel human enough for the
              first and exact enough for the second.
            </p>
          </div>
        </header>

        <div className="wrap">
          <section className="brand-section">
            <h2>The name</h2>
            <p>
              <strong>Pin + loom.</strong> A pin marks the exact element. A loom weaves separate
              threads — client, studio, agent — into one cloth. Say it “PIN-loom.” Lowercase in the
              wordmark; capitalised in running text. The domain is <code>pinloom.dev</code>; this
              site is hosted at <code>pinloom.dev</code> and built by {site.studioName}.
            </p>
          </section>

          <section className="brand-section">
            <h2>The mark</h2>
            <p>
              A continuous loop forming a lowercase “p,” with a coral pin dot resting at the
              bottom right. The loop is the feedback round; the dot is the exact element. It stays
              legible at 16 px and can sit alone as the favicon.
            </p>
            <div className="brand-logo-grid">
              <div className="brand-logo-tile brand-logo-tile-paper">
                <Logo asLink={false} />
                <small>Primary lockup · paper</small>
              </div>
              <div className="brand-logo-tile brand-logo-tile-ink">
                <Logo asLink={false} tone="paper" />
                <small>Reverse lockup · ink</small>
              </div>
              <div className="brand-logo-tile brand-logo-tile-coral">
                <span className="font-display text-[2rem] font-bold leading-[0.9] tracking-[-0.055em]">
                  Point.
                  <br />
                  Pin.
                  <br />
                  Ship.
                </span>
                <small>Campaign lockup · coral</small>
              </div>
            </div>
            <div className="brand-downloads">
              <a href="/logo-mark.svg" download className="btn btn-secondary btn-sm">
                Download mark SVG
              </a>
              <a href="/favicon.svg" download className="btn btn-secondary btn-sm">
                Download favicon SVG
              </a>
            </div>
          </section>

          <section className="brand-section">
            <h2>Colour</h2>
            <p>
              Paper and ink do most of the work. Coral is the thread that ties action, pins and
              highlights together; iris blue appears only when pointing at an element. Pastels are
              for note cards and calm surfaces — not for large gradients or decorative washes.
            </p>
            <div className="brand-swatches">
              {swatches.map((swatch) => (
                <div className="brand-swatch" key={swatch.hex}>
                  <div className="brand-swatch-color" style={{ background: swatch.hex }} />
                  <div className="brand-swatch-meta">
                    <b>{swatch.name}</b>
                    <span>{swatch.hex}</span>
                    <span>{swatch.role}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="brand-section">
            <h2>Typography</h2>
            <p>
              Three open-source families, self-hosted, no tracking. Bricolage does the talking;
              Instrument keeps long copy readable; Geist Mono labels the technical context.
            </p>
            <div className="brand-type-grid">
              <div className="brand-type-card">
                <small>Display · Bricolage Grotesque</small>
                <div className="specimen-display">Point at it.</div>
                <p>Weights 650–700, tracking −0.04 to −0.06em. Headlines are short, declarative, and never italic.</p>
              </div>
              <div className="brand-type-card">
                <small>Body · Instrument Sans</small>
                <div className="specimen-sans">Client feedback, finally in the right place.</div>
                <p>Weights 400–600, 16–19 px, generous line height. Plain words. No jargon unless it is the point.</p>
              </div>
              <div className="brand-type-card">
                <small>Mono · Geist Mono</small>
                <div className="specimen-mono">
                  h1.hero-title
                  <br />
                  page: /
                  <br />
                  1440 × 900
                </div>
                <p>Selectors, code, counts and small labels. Uppercase only for short eyebrows and chips.</p>
              </div>
            </div>
          </section>

          <section className="brand-section">
            <h2>Voice &amp; rules</h2>
            <p>
              Write like a senior designer who can also read a DOM: direct, warm, specific. If a
              sentence could appear on any SaaS site, rewrite it until it could only be Pinloom.
            </p>
            <div className="brand-rules">
              <div className="brand-rule">
                <h3>Do</h3>
                <p>
                  Say the exact thing: “click the thing that’s wrong,” “no account for the client,”
                  “the fix packet your agent receives.” Use concrete numbers: 15 kB, $19/month, one
                  script tag.
                </p>
              </div>
              <div className="brand-rule">
                <h3>Don’t</h3>
                <p>
                  No “revolutionary,” “supercharge,” “seamless collaboration,” or “10x your
                  workflow.” Don’t imitate Pastel’s blue-and-white minimalism or Agentation’s
                  cream editor aesthetic. Don’t use coral for error states.
                </p>
              </div>
              <div className="brand-rule">
                <h3>Pins are a system, not confetti</h3>
                <p>
                  Use a coral pin dot only where something is pinned, selected, or being sent.
                  Number pins correspond to numbered notes in the inbox. Never decorate with them.
                </p>
              </div>
              <div className="brand-rule">
                <h3>Honest by default</h3>
                <p>
                  No invented testimonials, user counts or ratings. Label demos as demos. Say what
                  is shipped and what is next. The open-source repo is the proof.
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
