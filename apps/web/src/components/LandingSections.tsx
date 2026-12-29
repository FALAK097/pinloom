import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  Copy,
  FileCode2,
  Inbox as InboxIcon,
  Link2,
  MousePointer2,
  Send,
} from 'lucide-react'

import { site } from '../lib/site'
import { Container } from './Container'
import { IntegrationRow } from './marketing/IntegrationRow'

export function ProblemSection() {
  return (
    <section className="section problem" aria-labelledby="problem-title">
      <Container>
        <div className="center-head">
          <p className="eyebrow">The problem</p>
          <h2 id="problem-title" className="section-title">
            Client feedback gets lost between email, chat, and screenshots.
          </h2>
          <p className="section-lede">
            “Quick thing, can you make the hero pop?” arrives with no page, no button, and no clue.
            Pinloom turns that into a pin on the exact spot.
          </p>
        </div>

        <div className="problem-grid">
          <article className="problem-panel problem-panel-messy" aria-label="Scattered feedback without Pinloom">
            <span className="problem-label">Without Pinloom</span>
            <div className="chaos-list">
              <div className="chaos-bubble">
                <span className="chaos-avatar" aria-hidden="true">
                  WA
                </span>
                <div>
                  <p>“Hey! Quick thing, can we make the hero pop more?”</p>
                  <span>WhatsApp · 9:42 PM</span>
                </div>
              </div>
              <div className="chaos-bubble">
                <span className="chaos-avatar" aria-hidden="true">
                  EM
                </span>
                <div>
                  <p>“Which button do you mean? Sending a screenshot...”</p>
                  <span>Email · 11:08 AM</span>
                </div>
              </div>
              <div className="chaos-bubble">
                <span className="chaos-avatar" aria-hidden="true">
                  GC
                </span>
                <div>
                  <p>“The blue one on the homepage? Or the other homepage?”</p>
                  <span>Google Chat · 3:17 PM</span>
                </div>
              </div>
            </div>
            <p className="problem-caption">Which page? Which button? What did they mean?</p>
          </article>

          <article className="problem-panel problem-panel-clean" aria-label="A clear pinned note with Pinloom">
            <span className="problem-label problem-label-good">With Pinloom</span>
            <div className="problem-note">
              <div className="problem-note-top">
                <span className="problem-pin">
                  <MousePointer2 size={13} aria-hidden="true" />
                  h1.hero-title
                </span>
                <span className="problem-type">Copy change</span>
              </div>
              <p>“Could the headline feel warmer? Lead with the garden.”</p>
              <div className="problem-meta">
                <span>Maya · client</span>
                <span>page /</span>
                <span>1440 × 900</span>
              </div>
            </div>
            <div className="problem-flow" aria-hidden="true">
              <span>Pinned on site</span>
              <ArrowRight size={14} />
              <span>Lands in inbox</span>
              <ArrowRight size={14} />
              <span>Fix packet ready</span>
            </div>
            <p className="problem-caption">One pin. All the context. Ready to fix.</p>
          </article>
        </div>
      </Container>
    </section>
  )
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="section how-section" aria-labelledby="how-title">
      <Container>
        <div className="center-head">
          <p className="eyebrow">How it works</p>
          <h2 id="how-title" className="section-title">
            Three tiny steps.
          </h2>
          <p className="section-lede">
            No client accounts. No new tool for them to learn. Just one script, one link, and one
            calm inbox.
          </p>
        </div>

        <div className="steps">
          <article className="step">
            <div className="step-copy">
              <span className="step-label">
                <b>1</b>
                Add the script
              </span>
              <h3>One line on your site.</h3>
              <p>
                Paste a script tag into any site: WordPress, Webflow, Shopify, Next.js, or plain
                HTML.
              </p>
            </div>
            <div className="step-art">
              <div className="step-panel step-panel-butter">
                <div className="code-window">
                  <div className="code-window-bar">
                    <span>index.html</span>
                    <span>before &lt;/body&gt;</span>
                  </div>
                  <pre>
                    <code>
                      <span className="tok-comment">&lt;!-- One line. That’s it. --&gt;</span>
                      {'\n'}
                      <span className="tok-tag">&lt;script</span>{' '}
                      <span className="tok-attr">src</span>=
                      <span className="tok-val">&quot;https://pinloom.morrowoodstudio.dev/widget.js&quot;</span>
                      {'\n        '}
                      <span className="tok-attr">data-pinloom-key</span>=
                      <span className="tok-val">&quot;pk_live_7f3a…&quot;</span>{' '}
                      <span className="tok-attr">defer</span>
                      <span className="tok-tag">&gt;&lt;/script&gt;</span>
                    </code>
                  </pre>
                </div>
                <div className="step-note">
                  <b>
                    <i aria-hidden="true" />
                    No build step
                  </b>
                  <span>Works on any site</span>
                </div>
              </div>
            </div>
          </article>

          <article className="step step-reverse">
            <div className="step-copy">
              <span className="step-label">
                <b>2</b>
                Share the link
              </span>
              <h3>Your client just clicks.</h3>
              <p>
                Send one private link. No sign-up. They point at what they mean and write in their
                own words.
              </p>
            </div>
            <div className="step-art">
              <div className="step-panel step-panel-mint">
                <div className="step-browser">
                  <div className="browser-bar">
                    <div className="browser-dots" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                    </div>
                    <div className="browser-url">marlowandmoss.com</div>
                  </div>
                  <div className="step-browser-body">
                    <p className="mini-kicker">GARDEN DESIGN · EST. 2014</p>
                    <div className="mini-heading">Gardens that feel like somewhere.</div>
                    <div className="mini-label">h1.ds-title</div>
                    <div className="step-popover">
                      <p>“Could the headline feel warmer? Lead with the garden.”</p>
                      <div className="step-popover-meta">
                        <span className="pin-dot" aria-hidden="true" />
                        Maya · Design change
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article className="step">
            <div className="step-copy">
              <span className="step-label">
                <b>3</b>
                Send it once
              </span>
              <h3>You get the whole picture.</h3>
              <p>
                Notes land in your inbox, email, Slack, or Google Chat. Fix, resolve, and your
                client sees it done on the same link.
              </p>
            </div>
            <div className="step-art">
              <div className="step-panel step-panel-lilac">
                <div className="step-inbox">
                  <div className="step-inbox-head">
                    <b>Marlow &amp; Moss · Round 2</b>
                    <span>2 notes</span>
                  </div>
                  <div className="step-inbox-item">
                    <span className="step-check" aria-hidden="true">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                    <div>
                      <p>Hero heading: lead with the garden</p>
                      <span>Resolved · client notified</span>
                    </div>
                  </div>
                  <div className="step-inbox-item">
                    <span className="step-check step-check-open" aria-hidden="true">
                      <MousePointer2 size={12} />
                    </span>
                    <div>
                      <p>Primary button: match the brand color</p>
                      <span>Open · in your inbox</span>
                    </div>
                  </div>
                </div>
                <div className="step-delivery">
                  <Send size={12} aria-hidden="true" />
                  Delivered · email + Slack
                </div>
              </div>
            </div>
          </article>
        </div>
      </Container>
    </section>
  )
}

export function BenefitSection() {
  return (
    <section id="features" className="section benefits-section" aria-labelledby="benefits-title">
      <Container>
        <div className="center-head">
          <p className="eyebrow">Why studios like it</p>
          <h2 id="benefits-title" className="section-title">
            Everything lands ready to fix.
          </h2>
          <p className="section-lede">
            From the first pin to the final fix, every note keeps its context and travels with your
            team, your tools, and your AI agent.
          </p>
        </div>

        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <MousePointer2 size={19} />
            </span>
            <h3>Every note knows where it lives.</h3>
            <p>
              The page, the element, and your client’s words travel together. No more guessing which
              button they meant.
            </p>
            <div className="feature-visual" aria-hidden="true">
              <div className="context-chips">
                <span className="ctx-chip ctx-chip-active">h1.ds-title</span>
                <span className="ctx-chip">page /</span>
                <span className="ctx-chip">1440 × 900</span>
                <span className="ctx-chip">Chrome · macOS</span>
              </div>
              <div className="context-quote">“Gardens that feel like somewhere.”</div>
            </div>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <Link2 size={19} />
            </span>
            <h3>Clients just click.</h3>
            <p>Send one private link. They point, type, and send. No accounts, no walkthrough.</p>
            <div className="feature-visual" aria-hidden="true">
              <div className="link-mock">
                <Link2 size={15} />
                <span>pinloom.morrowoodstudio.dev/r/marlow-7k2</span>
              </div>
              <div className="link-meta">
                <span className="link-tag">No login</span>
                <span className="link-tag">Works on any device</span>
              </div>
            </div>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <InboxIcon size={19} />
            </span>
            <h3>One calm inbox.</h3>
            <p>
              Every note from every project sits in one place. Reply, resolve, and copy a fix packet
              without digging through chat.
            </p>
            <div className="feature-visual" aria-hidden="true">
              <div className="mini-note-row">
                <span className="mini-note-dot" />
                <div>
                  <b>Headline feels warmer</b>
                  <span>h1.ds-title · Open</span>
                </div>
              </div>
              <div className="mini-note-row is-done">
                <Check size={13} />
                <div>
                  <b>Button matches the brand</b>
                  <span>a.ds-cta · Resolved</span>
                </div>
              </div>
            </div>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <Send size={19} />
            </span>
            <h3>Lands where you work.</h3>
            <p>
              One tidy summary per review in email, Slack, or Google Chat. Not a ping for every
              note.
            </p>
            <div className="feature-visual" aria-hidden="true">
              <div className="channel-row">
                <span className="channel-icon">
                  <img src="/integrations/email.svg" alt="" width={17} height={17} />
                </span>
                <div>
                  <b>Email</b>
                  <span>Your studio inbox</span>
                </div>
              </div>
              <div className="channel-row">
                <span className="channel-icon">
                  <img src="/integrations/slack.svg" alt="" width={17} height={17} />
                </span>
                <div>
                  <b>Slack</b>
                  <span>#client-review</span>
                </div>
              </div>
              <div className="channel-row">
                <span className="channel-icon">
                  <img src="/integrations/google-chat.svg" alt="" width={17} height={17} />
                </span>
                <div>
                  <b>Google Chat</b>
                  <span>A space you already watch</span>
                </div>
              </div>
            </div>
          </article>

          <article className="feature-card" id="ai-agents">
            <span className="feature-icon" aria-hidden="true">
              <FileCode2 size={19} />
            </span>
            <h3>Hand it to your agent.</h3>
            <p>
              Copy one fix packet with every note, selector, and page detail. Paste it into Claude
              Code, Codex, Cursor, or any agent. Pro adds MCP.
            </p>
            <div className="feature-visual" aria-hidden="true">
              <div className="packet-mini">
                <span className="packet-mini-bar">
                  <FileCode2 size={12} />
                  fix-packet.md
                </span>
                <code>
                  <span className="tok-comment">## Hero heading · Design change</span>
                  {'\n'}
                  <span className="tok-attr">selector:</span> h1.ds-title{'\n'}
                  <span className="tok-attr">page:</span> /{'\n'}
                  <span className="tok-attr">note:</span> “Lead with the garden.”
                </code>
                <span className="packet-mini-btn">
                  <Copy size={12} />
                  Copy packet
                </span>
              </div>
            </div>
          </article>

          <article className="feature-card">
            <span className="feature-icon" aria-hidden="true">
              <CheckCheck size={19} />
            </span>
            <h3>Close the loop.</h3>
            <p>
              Resolve a note and your client sees it marked done on the same link. Fixed, and
              everyone knows.
            </p>
            <div className="feature-visual" aria-hidden="true">
              <div className="status-track">
                <div className="status-line is-live">
                  <b>Open</b>
                  <span>Maya · 2 min ago</span>
                </div>
                <div className="status-line is-done">
                  <b>Resolved</b>
                  <span>Client can see it</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </Container>
    </section>
  )
}

export function IntegrationsSection() {
  return (
    <section id="integrations" className="section integrations" aria-labelledby="integrations-title">
      <Container>
        <div className="center-head">
          <p className="eyebrow">Integrations</p>
          <h2 id="integrations-title" className="section-title">
            Connected to the tools you already use.
          </h2>
          <p className="section-lede">
            Email, Slack, and Google Chat are built in. Linear, GitHub, Jira, Notion, and Gmail
            connect through Composio. Each new review round lands in the tools your team checks
            every day.
          </p>
        </div>

        <IntegrationRow />

        <p className="integration-note">
          <Check size={15} aria-hidden="true" />
          <span>
            Direct channels need no OAuth. Paste a Slack or Google Chat webhook URL and you are
            set.
          </span>
        </p>
      </Container>
    </section>
  )
}

const faqs = [
  {
    q: 'Do my clients need an account?',
    a: 'No. You send a private review link. They open it, point at what they mean, type a note, and send. They leave a name once so you know who left the note.',
  },
  {
    q: 'Will it work on my client’s site?',
    a: 'Yes, if it renders HTML. WordPress, Webflow, Shopify, Squarespace, Next.js, Astro, or plain HTML. It is one deferred script tag, with no browser extension and no framework requirement.',
  },
  {
    q: 'How do notes reach my studio?',
    a: 'Notes land in your Pinloom inbox. You can also send each review to email, Slack, or Google Chat. One tidy message per review, not one per note.',
  },
  {
    q: 'How does the fix packet work?',
    a: 'Pinloom turns every open note into one markdown packet with its selector, element, status, and your client’s words. Copy it into Claude Code, Codex, Cursor, or any agent. Pro adds Composio connections, so email and updates can go through your own apps.',
  },
  {
    q: 'What does the free plan include?',
    a: 'One active site, 20 notes a month, one integration, and unlimited client reviewers. No card needed. Pro is $10 a month, or $70 a year.',
  },
  {
    q: 'Is Pinloom open source?',
    a: 'Yes, under the MIT License. Use Pinloom Cloud for the managed version, or self-host it on your own Cloudflare account.',
  },
]

export function FaqSection() {
  return (
    <section className="section faq-section" aria-labelledby="faq-title">
      <Container className="faq-grid">
        <div className="faq-intro">
          <p className="eyebrow">Good questions</p>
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
          {faqs.map((faq, index) => (
            <details className="faq-item" key={faq.q} open={index === 0}>
              <summary>
                {faq.q}
                <span className="faq-plus" aria-hidden="true">
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                    <path d="M6 1.5V10.5M1.5 6H10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                  </svg>
                </span>
              </summary>
              <p className="faq-answer">{faq.a}</p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  )
}

export function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="final-cta-title">
      <Container className="final-cta-inner">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          Start this week
        </p>
        <h2 id="final-cta-title">Give your next client review a happier ending.</h2>
        <p>Put Pinloom on one live project this week. Start free, or try the demo first.</p>
        <div className="final-cta-actions">
          <a href="/signup" className="btn btn-primary btn-lg">
            Start free
            <ArrowUpRight size={18} aria-hidden="true" />
          </a>
          <a href="#demo" className="btn btn-secondary btn-lg">
            <MousePointer2 size={17} aria-hidden="true" />
            Try the live demo
          </a>
        </div>
        <ul className="final-cta-checks">
          <li>
            <Check size={15} aria-hidden="true" /> No credit card
          </li>
          <li>
            <Check size={15} aria-hidden="true" /> No client accounts
          </li>
          <li>
            <Check size={15} aria-hidden="true" /> Set up in two minutes
          </li>
        </ul>
      </Container>
    </section>
  )
}
