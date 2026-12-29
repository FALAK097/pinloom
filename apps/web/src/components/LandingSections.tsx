import {
  ArrowUpRight,
  Check,
  CheckCheck,
  Copy,
  FileCode2,
  MousePointer2,
  Send,
  Sparkles,
} from 'lucide-react'

import { site } from '../lib/site'
import { IntegrationRow } from './marketing/IntegrationRow'

export function ProblemSection() {
  return (
    <section className="problem" aria-labelledby="problem-title">
      <div className="wrap problem-grid">
        <div className="problem-copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            The usual mess
          </p>
          <h2 id="problem-title">“Quick thing, can you make the hero pop?”</h2>
          <p>
            It arrives with a screenshot and no page, no button, no clue. Pinloom turns that into a
            pin on the exact spot.
          </p>
        </div>

        <div className="chaos" aria-label="Example of scattered client feedback">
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
          <div className="chaos-fix">
            <b aria-hidden="true">
              <MousePointer2 size={14} />
            </b>
            One pin. All the context. Sent.
          </div>
        </div>
      </div>
    </section>
  )
}

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="section" aria-labelledby="how-title">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            How it works
          </p>
          <h2 id="how-title" className="section-title mt-5">
            Three tiny steps.
          </h2>
          <p className="section-lede mt-5">
            No client accounts. No new tool for them to learn.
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
                  <span>·</span>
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
                client sees it done.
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
                    <span
                      className="step-check step-check-open"
                      aria-hidden="true"
                    >
                      <MousePointer2 size={12} />
                    </span>
                    <div>
                      <p>Primary button: match the logo coral</p>
                      <span>Open · in your inbox</span>
                    </div>
                  </div>
                </div>
                <div className="step-delivery">
                  <Send size={12} aria-hidden="true" />
                  Delivered · email + Slack #client-review
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

export function BenefitSection() {
  return (
    <section className="section bento-section" aria-labelledby="benefits-title">
      <div className="wrap">
        <div className="section-head">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Why studios like it
          </p>
          <h2 id="benefits-title" className="section-title mt-5">
            Everything lands ready to fix.
          </h2>
        </div>

        <div className="bento">
          <article className="bento-card bento-7 bento-butter">
            <span className="bento-pin" aria-hidden="true" />
            <div className="bento-copy">
              <h3>Every note knows where it lives.</h3>
              <p>
                The page, the element, and your client’s words travel together. No more guessing
                which button they meant.
              </p>
            </div>
            <div className="bento-art">
              <div className="bento-context" aria-label="Example captured context">
                <span className="ctx-chip ctx-chip-active">
                  <MousePointer2 size={12} aria-hidden="true" />
                  h1.ds-title
                </span>
                <span className="ctx-chip">page /</span>
                <span className="ctx-chip">1440 × 900</span>
                <span className="ctx-chip">Chrome · macOS</span>
                <span className="ctx-chip">&ldquo;Gardens that feel like somewhere.&rdquo;</span>
              </div>
            </div>
          </article>

          <article className="bento-card bento-5 bento-mint">
            <div className="bento-copy">
              <h3>Clients just click.</h3>
              <p>Send one private link. They point, type, and send. No accounts, no walkthrough.</p>
            </div>
            <div className="bento-art">
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <Sparkles size={15} />
                </span>
                <div>
                  <b>pinloom.morrowoodstudio.dev/r/marlow-7k2</b>
                  <span>Private link, expires when you say</span>
                </div>
                <em>No login</em>
              </div>
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <CheckCheck size={15} />
                </span>
                <div>
                  <b>Point, comment, send</b>
                  <span>Works in any browser, on any device</span>
                </div>
                <em>0 setup</em>
              </div>
            </div>
          </article>

          <article className="bento-card bento-4 bento-sky">
            <div className="bento-copy">
              <h3>Lands where you work.</h3>
              <p>One tidy message per review in email, Slack, or Google Chat. Not a ping for every note.</p>
            </div>
            <div className="bento-art">
              <div className="bento-link">
                <span className="bento-link-icon">
                  <img src="/integrations/slack.svg" alt="" width={18} height={18} loading="lazy" />
                </span>
                <div>
                  <b>Slack</b>
                  <span>#client-review</span>
                </div>
              </div>
              <div className="bento-link">
                <span className="bento-link-icon">
                  <img
                    src="/integrations/google-chat.svg"
                    alt=""
                    width={18}
                    height={18}
                    loading="lazy"
                  />
                </span>
                <div>
                  <b>Google Chat</b>
                  <span>A space you already watch</span>
                </div>
              </div>
              <div className="bento-link">
                <span className="bento-link-icon">
                  <img src="/integrations/email.svg" alt="" width={18} height={18} loading="lazy" />
                </span>
                <div>
                  <b>Email</b>
                  <span>Straight to your studio inbox</span>
                </div>
              </div>
            </div>
          </article>

          <article className="bento-card bento-4 bento-lilac">
            <div className="bento-copy">
              <h3>Hand it to your agent.</h3>
              <p>
                Copy a fix packet with every note, selector, and page detail. Paste it into Claude
                Code, Codex, Cursor, or any agent.
              </p>
            </div>
            <div className="bento-art">
              <div className="bento-packet" aria-hidden="true">
                <span className="coral">## Hero heading · Design change</span>
                {'\n'}
                <span className="dim">selector:</span> h1.ds-title{'\n'}
                <span className="dim">page:</span> /{'\n'}
                <span className="dim">note:</span>{' '}
                <span className="butter">&ldquo;Lead with the garden.&rdquo;</span>
              </div>
              <div className="bento-copy-pill">
                <Copy size={12} aria-hidden="true" />
                Copy packet
              </div>
            </div>
          </article>

          <article className="bento-card bento-4 bento-surface">
            <div className="bento-copy">
              <h3>Close the loop.</h3>
              <p>
                Resolve a note and your client sees it marked done on the same link. Fixed, and
                everyone knows.
              </p>
            </div>
            <div className="bento-art">
              <div className="status-track" aria-hidden="true">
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
      </div>
    </section>
  )
}

export function IntegrationsSection() {
  return (
    <section id="integrations" className="section integrations" aria-labelledby="integrations-title">
      <div className="wrap">
        <div className="integrations-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Integrations
            </p>
            <h2 id="integrations-title" className="section-title mt-5">
              Works where your studio works.
            </h2>
          </div>
          <p className="section-lede">
            Email, Slack, and Google Chat are built in. Linear, GitHub, Jira, Notion, and Gmail
            connect through Composio.
          </p>
        </div>

        <div className="integration-card">
          <IntegrationRow />
        </div>

        <p className="integration-note">
          <FileCode2 size={15} aria-hidden="true" />
          <span>
            Direct channels need no OAuth. Paste a Slack or Google Chat webhook URL and you are
            set.
          </span>
        </p>
      </div>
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
    a: 'Pinloom turns every open note into one markdown packet with its selector, element, status, and your client’s words. Copy it into Claude Code, Codex, Cursor, or any agent. Agency adds Composio connections, so email and updates can go through your own apps.',
  },
  {
    q: 'What does the free plan include?',
    a: 'One active site, about 20 notes a month, one integration, and unlimited client reviewers. No card needed. Paid plans start at $19 a month, or $15 a month billed yearly.',
  },
  {
    q: 'Is Pinloom open source?',
    a: 'Yes, under the MIT License. Use Pinloom Cloud for the managed version, or self-host it on your own Cloudflare account.',
  },
]

export function FaqSection() {
  return (
    <section className="section faq-section" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="faq-intro">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Good questions
          </p>
          <h2 id="faq-title" className="section-title mt-5">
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
      </div>
    </section>
  )
}

export function FinalCta() {
  return (
    <section className="final-cta" aria-labelledby="final-cta-title">
      <div className="wrap final-cta-inner">
        <div>
          <h2 id="final-cta-title">Give your next review a happier ending.</h2>
          <p>Put Pinloom on one live project this week. Start free, or try the demo first.</p>
          <div className="final-cta-actions">
            <a href="/signup" className="btn btn-dark btn-lg">
              Start free
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a href="#demo" className="btn btn-secondary btn-lg">
              <MousePointer2 size={17} aria-hidden="true" />
              Try the live demo
            </a>
          </div>
        </div>
        <div className="final-cta-card" aria-hidden="true">
          <span className="final-cta-card-icon">
            <CheckCheck size={20} />
          </span>
          <div>
            <b>One loop. Closed.</b>
            <span>point · pin · fix · approve</span>
          </div>
        </div>
      </div>
    </section>
  )
}
