import { Link } from '@tanstack/react-router'
import { BlotsAvatarGroup } from '@winkfold/avatars/blots'
import {
  Camera,
  Check,
  Code2,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Monitor,
  MousePointer2,
  PhoneCall,
  Users,
} from 'lucide-react'

import { HOME_FAQS } from '../lib/faqs'
import { site } from '../lib/site'
import { AsciiBadge } from './asciicn/ascii-badge'
import { LogoMark, STUDIO_AVATAR_COLORS } from './Brand'
import { SectionBand } from './Container'
import { DitherGlow } from './dithercn/dither-glow'
import { RadialGlow } from './gradients/radial-glow'
import { InteractiveFeatures } from './InteractiveFeatures'
import { integrations } from './marketing/IntegrationRow'
import { ShowcaseSiteMockups } from './ProductMockups'

const studioFacts = [
  { value: '15.2 KB', label: 'Gzipped zero-dependency widget' },
  { value: '0', label: 'Client logins required' },
  { value: '1 line', label: 'Deferred script tag on any site' },
  { value: 'MIT', label: 'Open source and self-hostable' },
] as const

const calmNotes = [
  { num: 1, selector: 'h1.hero-title', text: 'Tighten hero spacing on mobile' },
  { num: 2, selector: 'a.pricing-cta', text: 'Update pricing button label' },
  { num: 3, selector: 'footer.contact', text: 'Swap footer contact email' },
] as const

export function StackShowcaseBand() {
  return (
    <SectionBand bleed="surface" className="showcase-band" aria-labelledby="showcase-title">
      <div className="showcase-head">
        <h2 id="showcase-title" className="section-title">
          Works on any live site, stack, or CMS
        </h2>
        <p className="section-lede">
          Next.js, Webflow, Shopify, WordPress, Astro, or plain HTML — one deferred script tag.
        </p>
      </div>

      <ShowcaseSiteMockups />

      <nav className="showcase-stack-links" aria-label="Platform and team guides">
        <Link to="/use-cases/$slug" params={{ slug: 'nextjs' }} className="showcase-stack-pill">
          Next.js guide
        </Link>
        <Link to="/use-cases/$slug" params={{ slug: 'webflow' }} className="showcase-stack-pill">
          Webflow guide
        </Link>
        <Link to="/use-cases/$slug" params={{ slug: 'shopify' }} className="showcase-stack-pill">
          Shopify guide
        </Link>
        <Link to="/use-cases/$slug" params={{ slug: 'wordpress' }} className="showcase-stack-pill">
          WordPress guide
        </Link>
        <Link
          to="/use-cases/$slug"
          params={{ slug: 'web-agencies' }}
          className="showcase-stack-pill"
        >
          Web agencies
        </Link>
        <Link
          to="/use-cases/$slug"
          params={{ slug: 'freelancers' }}
          className="showcase-stack-pill"
        >
          Freelancers
        </Link>
        <Link to="/self-host" className="showcase-stack-pill">
          Self-hosting guide
        </Link>
        <Link to="/use-cases" className="showcase-stack-pill">
          All guides →
        </Link>
      </nav>

      <div className="showcase-split">
        <div className="showcase-split-copy">
          <div className="showcase-badge-row">
            <AsciiBadge shape="square" size="sm" color="orange">
              SHADOW DOM
            </AsciiBadge>
          </div>
          <h2>Built for studios that ship client sites every week</h2>
          <p>
            Tiny 15.2 KB Shadow DOM widget. It stays invisible to normal visitors and activates only
            with a valid review link.
          </p>
        </div>

        <dl className="facts-grid">
          {studioFacts.map((fact) => (
            <div className="fact-item" key={fact.label}>
              <dt>{fact.value}</dt>
              <dd>{fact.label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </SectionBand>
  )
}

export function ProblemSection() {
  return (
    <SectionBand className="problem-section" aria-labelledby="problem-title">
      <div className="center-head">
        <span className="section-pill">Problem</span>
        <h2 id="problem-title" className="section-title">
          Feedback shouldn’t live across five apps and cropped screenshots.
        </h2>
      </div>

      <div className="problem-grid">
        <div className="problem-col">
          <div className="problem-visual problem-visual-chaos" aria-hidden="true">
            <DitherGlow
              className="effect-layer"
              position="bottom-right"
              palette={['#FAF7F5', '#FDE7DF', '#E54D2E']}
              intensity={0.28}
              radius={0.62}
              speed={0.14}
            />
            <span className="problem-tag">Before</span>
            <div className="chaos-stack">
              <div className="chaos-pill chaos-pill-light">
                <img src="/integrations/slack.svg" alt="" width={16} height={16} />
                <div>
                  <strong>Slack</strong>
                  <span>Did you see my feedback doc?</span>
                </div>
              </div>
              <div className="chaos-pill chaos-pill-light">
                <img src="/integrations/gmail.svg" alt="" width={16} height={16} />
                <div>
                  <strong>Gmail</strong>
                  <span>Re: Homepage v3 — which button?</span>
                </div>
              </div>
              <div className="chaos-pill chaos-pill-light">
                <PhoneCall size={15} strokeWidth={2} />
                <div>
                  <strong>Call</strong>
                  <span>Client is calling · Got a quick min?</span>
                </div>
              </div>
              <div className="chaos-file-row">
                <span className="chaos-file chaos-file-light">
                  <FileText size={13} strokeWidth={2} />
                  homepage-notes.pdf
                </span>
                <span className="chaos-file chaos-file-light">
                  <ImageIcon size={13} strokeWidth={2} />
                  Screen Shot 4.21 PM.png
                </span>
              </div>
            </div>
          </div>
          <p className="problem-caption">
            Scattered threads, vague screenshots, and last-minute calls lead to rework and missed
            details.
          </p>
        </div>

        <div className="problem-col">
          <div className="problem-visual problem-visual-light" aria-hidden="true">
            <span className="problem-tag">After</span>
            <div className="calm-stack">
              {calmNotes.map((note) => (
                <div className="calm-row calm-row-real" key={note.num}>
                  <span className="calm-num">#{note.num}</span>
                  <div className="calm-row-text">
                    <div className="calm-row-top">
                      <strong>Client</strong>
                      <code>{note.selector}</code>
                    </div>
                    <span>{note.text}</span>
                  </div>
                  <span className="calm-check">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <p className="problem-caption">
            With Pinloom, every note lands on the exact element, tracked until resolved in one calm
            inbox.
          </p>
        </div>
      </div>
    </SectionBand>
  )
}

export function HowItWorksSection() {
  return (
    <SectionBand id="how-it-works" className="how-section" aria-labelledby="how-title">
      <div className="center-head">
        <span className="section-pill">How it works</span>
        <h2 id="how-title" className="section-title">
          As simple as pasting one line and sharing a link.
        </h2>
      </div>

      <div className="bento-two">
        <article className="bento-card">
          <div className="bento-stage" aria-hidden="true">
            <div className="micro-card setup-mini">
              <div className="setup-mini-head">
                <AsciiBadge shape="square" size="sm" color="orange">
                  1 LINE
                </AsciiBadge>
                <span className="setup-mini-active">
                  <i />
                  Active
                </span>
              </div>
              <code className="micro-code">
                &lt;script src=&quot;.../widget.js&quot; data-pinloom-key=&quot;pk_live_8f4c&quot; defer&gt;&lt;/script&gt;
              </code>
              <div className="setup-mini-link-row">
                <span className="setup-mini-link-label">Maya · Homepage v2</span>
                <div className="micro-link-bar">
                  <code className="micro-link-url">pinloom.morrowoodstudio.dev/r/kova-7k2</code>
                  <span className="micro-copy-btn">Copy link</span>
                </div>
              </div>
            </div>
          </div>
          <div className="bento-copy">
            <h3>Drop one script, share one link</h3>
            <p>Paste once and start reviewing right away. No build step or browser extension.</p>
            <ul className="bento-list">
              <li className="bento-list-item">
                <Code2 size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Works on any HTML site</span>
              </li>
              <li className="bento-list-item">
                <EyeOff size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Hidden from normal visitors</span>
              </li>
              <li className="bento-list-item">
                <Users size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Unlimited client reviewers</span>
              </li>
            </ul>
          </div>
        </article>

        <article className="bento-card">
          <div className="bento-stage" aria-hidden="true">
            <div className="micro-card inspector-mini">
              <div className="inspector-mini-top">
                <span className="hero-inbox-pin">#3</span>
                <span className="hero-inbox-type">Change</span>
                <span className="hero-inbox-status">
                  <i />
                  Open
                </span>
              </div>
              <dl className="inspector-mini-dl">
                <div>
                  <dt>Selector</dt>
                  <dd>
                    <code>h1.hero-title</code>
                  </dd>
                </div>
                <div>
                  <dt>Page</dt>
                  <dd>
                    <code>/</code>
                  </dd>
                </div>
                <div>
                  <dt>Viewport</dt>
                  <dd>1440×900</dd>
                </div>
                <div>
                  <dt>Element</dt>
                  <dd>&ldquo;Spaces built for daylight&rdquo;</dd>
                </div>
              </dl>
            </div>
          </div>
          <div className="bento-copy">
            <h3>Visual, element-accurate notes</h3>
            <p>
              Skip the guessing games. Every note captures the exact selector, page URL, viewport,
              and browser.
            </p>
            <ul className="bento-list">
              <li className="bento-list-item">
                <MousePointer2 size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Exact CSS selector &amp; element text</span>
              </li>
              <li className="bento-list-item">
                <Monitor size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Viewport &amp; browser captured</span>
              </li>
              <li className="bento-list-item">
                <Camera size={16} strokeWidth={1.9} aria-hidden="true" />
                <span>Automatic screenshots on Pro</span>
              </li>
            </ul>
            <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-sm">
              Get started
            </Link>
          </div>
        </article>
      </div>

      <div className="bento-three">
        <article className="bento-mini">
          <div className="bento-mini-stage" aria-hidden="true">
            <div className="micro-card micro-guests">
              <BlotsAvatarGroup
                names={['Maya', 'Theo', 'Nadia', 'Liam', 'Aria']}
                max={4}
                size={32}
                colors={STUDIO_AVATAR_COLORS}
                shape="circle"
              />
              <span className="micro-guests-label">Unlimited</span>
            </div>
          </div>
          <h4>Unlimited guests</h4>
          <p>Invite as many clients and stakeholders as you need on every plan.</p>
        </article>

        <article className="bento-mini">
          <div className="bento-mini-stage" aria-hidden="true">
            <div className="micro-link-pill">
              <code>pinloom.dev/r/kova-7k2</code>
              <MousePointer2 size={14} strokeWidth={2} />
            </div>
          </div>
          <h4>No login needed</h4>
          <p>Clients open one private link, click an element, and leave a note.</p>
        </article>

        <article className="bento-mini">
          <div className="bento-mini-stage" aria-hidden="true">
            <div className="micro-cursors">
              <span className="cursor-chip cursor-chip-accent">Client</span>
              <span className="cursor-chip cursor-chip-soft">Studio</span>
            </div>
          </div>
          <h4>Closed-loop status</h4>
          <p>Resolve a note and your client sees it done on the same link.</p>
        </article>
      </div>
    </SectionBand>
  )
}

export function SixWaysSection() {
  return <InteractiveFeatures />
}

export function WorkflowSplitsSection() {
  return (
    <SectionBand id="integrations" className="splits-section" aria-labelledby="integrations-title">
      <div className="split-row">
        <div className="split-visual">
          <div className="pm-flow">
            <div className="pm-note-card" aria-hidden="true">
              <span className="hero-pin-dot" />
              <div className="pm-note-text">
                <strong>#14</strong>
                <span>Tighten mobile header spacing</span>
              </div>
            </div>

            <svg
              className="pm-arrow"
              width="36"
              height="40"
              viewBox="0 0 36 40"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M18 3C18 14 18 24 18 35"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                d="M12 29L18 35.5L24 29"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <ul className="pm-icons" aria-label="Supported integrations">
              {integrations.map((item) => (
                <li className="pm-icon-circle" key={item.name} title={item.name}>
                  <img src={item.icon} alt={item.name} width={24} height={24} loading="lazy" />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="split-copy">
          <h2 id="integrations-title">Send client notes straight to your tools</h2>
          <p>
            Email, Slack, and Google Chat webhooks are built in. Connect Linear, GitHub, Jira,
            Notion, and Gmail in one click through Composio.
          </p>
          <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary">
            Get started
          </Link>
        </div>
      </div>

      <div className="split-row split-row-reverse">
        <div className="split-copy">
          <h2>Resolve rounds until you’re at “Inbox zero”</h2>
          <p>
            Fix, reply, and mark notes done in one calm inbox. Clients see live progress on the same
            link — no status emails needed.
          </p>
          <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary">
            Get started
          </Link>
        </div>

        <div className="split-visual">
          <div className="inbox-zero-card">
            <DitherGlow
              className="effect-layer"
              position="left"
              palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
              intensity={0.24}
              radius={0.55}
              speed={0.14}
            />
            <div className="inbox-zero-content">
              <LogoMark size={68} interactive />
              <div className="inbox-zero-copy">
                <strong>You have no open notes.</strong>
                <span>All 4 notes resolved · Client notified</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SectionBand>
  )
}

export function FaqSection() {
  return (
    <SectionBand className="faq-section" aria-labelledby="faq-title">
      <div className="faq-grid">
        <div className="faq-intro">
          <span className="section-pill">Questions</span>
          <h2 id="faq-title" className="section-title">
            The short answers.
          </h2>
          <p className="section-lede">
            Still curious? Email{' '}
            <a className="text-link" href={`mailto:${site.email}`}>
              {site.email}
            </a>{' '}
            or open an issue on GitHub.
          </p>
        </div>

        <div className="faq-list">
          {HOME_FAQS.map((faq, index) => (
            <details className="faq-item" key={faq.q} open={index === 0}>
              <summary>
                {faq.q}
                <span className="faq-plus" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path
                      d="M6 1.5V10.5M1.5 6H10.5"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </summary>
              <p className="faq-answer">{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </SectionBand>
  )
}

const finalPillars = [
  'Pro Cloud is $10/mo ($70/yr) with a 7-day full refund policy.',
  'No client accounts or training needed.',
  'MIT open source — self-host free on your own Cloudflare account.',
] as const

export function FinalCta() {
  return (
    <SectionBand className="final-cta" aria-labelledby="final-cta-title">
      <div className="final-cta-surface">
        <RadialGlow
          className="effect-layer"
          colors={['#FDE7DF', '#F8C7B6', '#E54D2E']}
          background="#FAF8F6"
          speed={0.18}
          grain={0.05}
          maxDpr={1.25}
        />
        <div className="final-cta-scrim" aria-hidden="true" />
        <div className="final-cta-inner">
          <h2 id="final-cta-title" className="final-cta-title">
            You’re two minutes away from cleaner client reviews.
          </h2>

          <ul className="final-cta-pillars">
            {finalPillars.map((pillar) => (
              <li key={pillar}>
                <span className="final-cta-check" aria-hidden="true">
                  <Check size={14} strokeWidth={2.6} />
                </span>
                <span>{pillar}</span>
              </li>
            ))}
          </ul>

          <div className="final-cta-actions">
            <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-primary btn-lg">
              Get started
            </Link>
            <Link to="/self-host" className="btn btn-secondary btn-lg">
              Self-host free (MIT)
            </Link>
          </div>
        </div>
      </div>
    </SectionBand>
  )
}
