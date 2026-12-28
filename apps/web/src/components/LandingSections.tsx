import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCheck,
  Code2,
  FileText,
  Gauge,
  Hash,
  Layers,
  ListTodo,
  Lock,
  Mail,
  MessageSquare,
  MousePointer2,
  Plug,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react'

import { site } from '../lib/site'
import { GithubIcon } from './icons'

export function ProblemSection() {
  return (
    <section className="section-tight problem" aria-labelledby="problem-title">
      <div className="wrap problem-grid">
        <div>
          <p className="eyebrow eyebrow-on-dark">
            <span className="eyebrow-dot" />
            The part nobody bills for
          </p>
          <h2 id="problem-title" className="mt-5">
            You know the message. <em>“Quick thing…”</em>
          </h2>
          <p className="problem-copy">
            It arrives with a screenshot, a voice note, or a vague memory of a page. You spend the
            next twenty minutes working out which page, which button, and what “pop more” means.
            That is not a feedback problem. It is a context problem.
          </p>
        </div>

        <div className="chaos" aria-label="Example of scattered client feedback">
          <div className="chaos-bubble">
            <span className="chaos-avatar" aria-hidden="true">
              WA
            </span>
            <div>
              <p>“Hey! Quick thing — can we make the hero pop more?”</p>
              <span>WhatsApp · 9:42 PM</span>
            </div>
          </div>
          <div className="chaos-bubble">
            <span className="chaos-avatar" aria-hidden="true">
              EM
            </span>
            <div>
              <p>“Which button do you mean? Sending a screenshot…”</p>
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
        <div className="max-w-3xl">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            How it works
          </p>
          <h2 id="how-title" className="section-title mt-5">
            From “can you change this?” to “done.”
          </h2>
          <p className="section-lede mt-5">
            Three moves. No client onboarding call, no browser extension, and no new place for your
            studio to check every morning.
          </p>
        </div>

        <div className="steps">
          <article className="step">
            <div className="step-copy">
              <span className="step-label">
                <b>1</b>
                Add the script
              </span>
              <h3>One script tag. That is the whole install.</h3>
              <p>
                Drop Pinloom into any site — WordPress, Webflow, Shopify, plain HTML, or your
                Next.js app. No framework requirement, no build step, and no changes to your
                client’s site until you turn review mode on.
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
                      <span className="tok-val">&quot;https://pinloom.dev/widget.js&quot;</span>
                      {'\n        '}
                      <span className="tok-attr">data-pinloom-key</span>=
                      <span className="tok-val">&quot;pk_live_••••••&quot;</span>
                      {' '}
                      <span className="tok-attr">defer</span>
                      <span className="tok-tag">&gt;&lt;/script&gt;</span>
                    </code>
                  </pre>
                </div>
                <div className="step-note">
                  <b>
                    <i />
                    No dependencies
                  </b>
                  <span>·</span>
                  <span>Shadow DOM isolated</span>
                  <span>·</span>
                  <span>loads after your page is ready</span>
                </div>
              </div>
            </div>
          </article>

          <article className="step step-reverse">
            <div className="step-copy">
              <span className="step-label">
                <b>2</b>
                Client points
              </span>
              <h3>They click. You get the whole picture.</h3>
              <p>
                Your client opens a private review link and clicks the thing they mean. Pinloom
                captures the selector, element text, page URL, viewport and an optional screenshot
                — so “make this pop” arrives attached to the exact headline, button, or card.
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
                    <div className="mini-label">h1.hero-title</div>
                    <div className="step-popover">
                      <p>“Could the headline feel warmer? Lead with the garden.”</p>
                      <div className="step-popover-meta">
                        <span className="pin-dot" aria-hidden="true" />
                        Maya · Design change · captured with context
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
                Close the loop
              </span>
              <h3>You fix it. The client sees it’s done.</h3>
              <p>
                Notes land as one tidy message in email, Slack or Google Chat. Fix the item, mark
                it resolved, and your client sees the status on the same review link. No “did you
                get my note?” follow-up. No screenshot archaeology.
              </p>
            </div>
            <div className="step-art">
              <div className="step-panel step-panel-lilac">
                <div className="step-inbox">
                  <div className="step-inbox-head">
                    <b>Marlow &amp; Moss · Round 2</b>
                    <span>3 notes · 1 resolved</span>
                  </div>
                  <div className="step-inbox-item">
                    <span className="step-check" aria-hidden="true">
                      <Check size={13} strokeWidth={2.5} />
                    </span>
                    <div>
                      <p>Hero heading — lead with the garden</p>
                      <span>Resolved · client notified</span>
                    </div>
                  </div>
                  <div className="step-inbox-item">
                    <span
                      className="step-check"
                      style={{ background: 'var(--color-butter)' }}
                      aria-hidden="true"
                    >
                      <MousePointer2 size={12} />
                    </span>
                    <div>
                      <p>Primary button — match logo coral</p>
                      <span>Open · assigned to Falak</span>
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

export function FeatureBento() {
  return (
    <section className="section bento-section" aria-labelledby="features-title">
      <div className="wrap">
        <div className="max-w-3xl">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            What you get
          </p>
          <h2 id="features-title" className="section-title mt-5">
            Small widget. Whole lot of closure.
          </h2>
          <p className="section-lede mt-5">
            Most tools stop at collecting comments. Pinloom is designed around what has to happen
            next: the fix, the approval, and the paper trail in between.
          </p>
        </div>

        <div className="bento">
          <article className="bento-card bento-7 bento-butter">
            <span className="bento-pin" aria-hidden="true" />
            <div className="bento-copy">
              <h3>Context, not a mystery message.</h3>
              <p>
                Every note carries the page, selector, element, viewport and an optional redacted
                screenshot. Your developer stops guessing — and your client stops repeating
                themselves.
              </p>
            </div>
            <div className="bento-art">
              <div className="bento-context" aria-label="Example captured context">
                <span className="ctx-chip ctx-chip-active">
                  <MousePointer2 size={12} aria-hidden="true" />
                  h1.hero-title
                </span>
                <span className="ctx-chip">/</span>
                <span className="ctx-chip">1440×900</span>
                <span className="ctx-chip">Chrome · macOS</span>
                <span className="ctx-chip">
                  <FileText size={12} aria-hidden="true" />
                  screenshot.png (optional)
                </span>
                <span className="ctx-chip">
                  <Code2 size={12} aria-hidden="true" />
                  element HTML
                </span>
              </div>
            </div>
          </article>

          <article className="bento-card bento-5 bento-mint">
            <div className="bento-copy">
              <h3>No account for the client.</h3>
              <p>
                Send one private link. They open it, point and type. You get their name once.
                That is the whole onboarding.
              </p>
            </div>
            <div className="bento-art">
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <Sparkles size={15} />
                </span>
                <div>
                  <b>pinloom.dev/r/marlow-7k2</b>
                  <span>Private review link · expires when you say</span>
                </div>
                <em>no login</em>
              </div>
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <CheckCheck size={15} />
                </span>
                <div>
                  <b>Client view</b>
                  <span>Point → comment → send. Works on any browser.</span>
                </div>
                <em>0 setup</em>
              </div>
            </div>
          </article>

          <article className="bento-card bento-4">
            <div className="bento-copy">
              <h3>Sends where you already work.</h3>
              <p>One message per review round. Not three pings for every note.</p>
            </div>
            <div className="bento-art">
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <Mail size={15} />
                </span>
                <div>
                  <b>Email</b>
                  <span>Studio inbox · instant</span>
                </div>
              </div>
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <Hash size={15} />
                </span>
                <div>
                  <b>Slack</b>
                  <span>#client-review · instant</span>
                </div>
              </div>
              <div className="bento-link">
                <span className="bento-link-icon" aria-hidden="true">
                  <MessageSquare size={15} />
                </span>
                <div>
                  <b>Google Chat</b>
                  <span>A space you already watch</span>
                </div>
              </div>
            </div>
          </article>

          <article className="bento-card bento-4 bento-lilac">
            <div className="bento-copy">
              <h3>A fix packet for your agent.</h3>
              <p>Every note becomes structured markdown an agent can actually act on.</p>
            </div>
            <div className="bento-art">
              <div className="bento-packet" aria-hidden="true">
                <span className="coral">## Hero heading</span>
                {'\n'}
                <span className="dim">selector:</span> h1.ds-title{'\n'}
                <span className="dim">page:</span> /{'\n'}
                <span className="dim">note:</span>{' '}
                <span className="butter">&quot;Lead with the garden.&quot;</span>
                {'\n'}
                <span className="mint">→ copy as markdown / MCP</span>
              </div>
            </div>
          </article>

          <article className="bento-card bento-4 bento-sky">
            <div className="bento-copy">
              <h3>A loop the client can see.</h3>
              <p>They watch each note move from open to resolved on the same link.</p>
            </div>
            <div className="bento-art">
              <div className="status-track" aria-hidden="true">
                <div className="status-line">
                  <b>● Open</b>
                  <span>Maya · 2 min ago</span>
                </div>
                <div className="status-line is-live">
                  <b>● In progress</b>
                  <span>assigned to Falak</span>
                </div>
                <div className="status-line is-done">
                  <b>✓ Resolved</b>
                  <span>client notified</span>
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}

export function AgentSection() {
  return (
    <section className="section agent-section" id="agent-handoff" aria-labelledby="agent-title">
      <div className="wrap agent-grid">
        <div>
          <p className="eyebrow eyebrow-on-dark">
            <span className="eyebrow-dot" />
            Built for the agent era
          </p>
          <h2 id="agent-title" className="section-title mt-5">
            From client note to mergeable fix.
          </h2>
          <p className="section-lede mt-5">
            Pinloom does not just notify you. It packages each note with the context an agent needs
            to find the component and make the change — then gets out of the way.
          </p>

          <ul className="agent-points">
            <li>
              <Check size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>
                Structured markdown and MCP: selector, element snippet, page, viewport and your
                client’s own words.
              </span>
            </li>
            <li>
              <Check size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>Batch a whole review round into one fix packet instead of ten prompts.</span>
            </li>
            <li>
              <Check size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>Works with Claude Code, Codex, Cursor, or any MCP-capable agent.</span>
            </li>
            <li>
              <Check size={16} strokeWidth={2.4} aria-hidden="true" />
              <span>Your agent never runs until you ask. You review the diff and approve the fix.</span>
            </li>
          </ul>

          <div className="agent-actions">
            <a href="/docs#agent-handoff" className="btn btn-paper">
              Read the agent design
              <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a href={site.github} target="_blank" rel="noreferrer" className="btn btn-secondary">
              <GithubIcon size={16} />
              Star on GitHub
            </a>
          </div>
        </div>

        <div className="agent-terminals" aria-label="Example fix packet">
          <div className="agent-window">
            <div className="agent-window-bar">
              <div className="browser-dots" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
              <span className="agent-tab is-active">
                <span className="tab-dot" aria-hidden="true" />
                fix-packet.md
              </span>
              <span className="agent-tab">slack</span>
              <span className="agent-tab">email</span>
            </div>
            <pre>
              <code>
                <span className="md-dim"># Pinloom fix packet</span>
                {'\n\n'}
                <span className="md-key">project:</span> Marlow &amp; Moss{'\n'}
                <span className="md-key">page:</span> /{'\n'}
                <span className="md-key">viewport:</span> 1440 × 900{'\n'}
                <span className="md-key">notes:</span> 2{'\n\n'}
                <span className="md-h">## 1. Hero heading — Design change</span>
                {'\n'}
                <span className="md-key">- selector:</span> h1.ds-title{'\n'}
                <span className="md-key">- element:</span>{' '}
                <span className="md-iris">&lt;h1 class=&quot;ds-title&quot;&gt;</span>
                {'\n'}
                <span className="md-key">- client note:</span>{' '}
                <span className="md-str">
                  &quot;Could the headline feel warmer? Lead with the garden.&quot;
                </span>
                {'\n\n'}
                <span className="md-h">## 2. Primary button — Copy change</span>
                {'\n'}
                <span className="md-key">- selector:</span> a.ds-cta{'\n'}
                <span className="md-key">- client note:</span>{' '}
                <span className="md-str">&quot;Match the logo coral. Say ‘Book a visit’.&quot;</span>
                {'\n\n'}
                <span className="md-dim"># Ask your agent: fix these notes. Keep everything else unchanged.</span>
              </code>
            </pre>
          </div>
          <div className="agent-float">
            <b aria-hidden="true">
              <Terminal size={15} />
            </b>
            <div>
              Copied to clipboard
              <span>Paste into Claude Code · Codex · Cursor</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

const perfRules = [
  {
    icon: Layers,
    title: 'Shadow DOM isolation',
    copy: 'Styles stay inside the widget and host-page CSS stays outside it. No resets, no leaked selectors, no z-index wars.',
  },
  {
    icon: Gauge,
    title: 'Lazy by default',
    copy: 'The launcher and picker are tiny. The composer, screenshot capture and review tray load only when someone is actually writing a note.',
  },
  {
    icon: Lock,
    title: 'Privacy is the default',
    copy: 'No input values, no cookies, no session replay. Screenshots are opt-in and redactable, and selectors on sensitive elements can be blocked.',
  },
  {
    icon: ShieldCheck,
    title: 'Scoped and rate-limited',
    copy: 'The public key can only submit. Domain allowlists, origin checks, Turnstile and layered rate limits guard the ingest endpoint.',
  },
  {
    icon: Code2,
    title: 'Open by default',
    copy: 'The widget, MCP server and web app are MIT licensed. Audit every line, self-host on your own Cloudflare account, or let us run it for you.',
  },
]

export function PerformanceSection() {
  return (
    <section className="section" aria-labelledby="perf-title">
      <div className="wrap perf-grid">
        <div>
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            A strict guest policy
          </p>
          <h2 id="perf-title" className="section-title mt-5">
            A guest on your site. Never the host.
          </h2>
          <p className="section-lede mt-5">
            The widget runs on your client’s website, so it has to behave better than a guest.
            Pinloom is built around a hard performance and privacy budget — not a “lightweight”
            claim on a landing page.
          </p>

          <div className="perf-meter">
            <div className="perf-number">
              15 kB <span>gzipped · hard ceiling</span>
            </div>
            <p className="perf-meter-label">Initial widget budget, before any interaction.</p>
            <div className="perf-track" aria-hidden="true" />
            <div className="perf-scale" aria-hidden="true">
              <span>0</span>
              <span>15 kB budget</span>
            </div>
            <p className="perf-budget-note">
              The first bundle is capped at 15 kB gzipped. The build fails if it grows past its
              budget, so “lightweight” stays a constraint instead of a slogan.
            </p>
          </div>
        </div>

        <div className="perf-rules">
          {perfRules.map((rule) => (
            <article className="perf-rule" key={rule.title}>
              <span className="perf-rule-icon" aria-hidden="true">
                <rule.icon size={17} strokeWidth={1.8} />
              </span>
              <div>
                <h3>{rule.title}</h3>
                <p>{rule.copy}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

const integrations = [
  { name: 'Email', detail: 'Direct · Resend', icon: Mail, primary: true },
  { name: 'Slack', detail: 'Direct webhook + Composio', icon: Hash, primary: true },
  { name: 'Google Chat', detail: 'Direct webhook + Composio', icon: MessageSquare, primary: true },
  { name: 'Gmail', detail: 'Via Composio', icon: Mail },
  { name: 'Linear', detail: 'Via Composio', icon: ListTodo },
  { name: 'GitHub', detail: 'Via Composio', icon: GithubIcon },
  { name: 'Jira', detail: 'Via Composio', icon: Plug },
  { name: 'Notion', detail: 'Via Composio', icon: FileText },
]

export function IntegrationsSection() {
  return (
    <section className="section integrations" aria-labelledby="integrations-title">
      <div className="wrap">
        <div className="integrations-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Integrations
            </p>
            <h2 id="integrations-title" className="section-title mt-5">
              Lands where your studio already works.
            </h2>
          </div>
          <p className="section-lede">
            Email and chat first, because that is where you will actually see it. Composio for the
            rest of your stack, because you should not have to rebuild OAuth for every app.
          </p>
        </div>

        <div className="integration-grid">
          {integrations.map((tool) => (
            <div
              className={`integration-tile ${tool.primary ? 'integration-tile-primary' : ''}`}
              key={tool.name}
            >
              <span className="integration-icon" aria-hidden="true">
                <tool.icon size={18} strokeWidth={1.8} />
              </span>
              <div>
                <b>{tool.name}</b>
                <span>{tool.detail}</span>
              </div>
            </div>
          ))}
        </div>

        <p className="integration-note">
          <ShieldCheck size={17} aria-hidden="true" />
          <span>
            Direct inbound webhooks need no OAuth — paste a Slack or Google Chat webhook URL and you
            are done. Composio handles token storage and allow-listed actions for connected apps, so
            Pinloom never sees your users’ OAuth tokens. Self-hosters can skip Composio and keep
            the direct email + webhook channels.
          </span>
        </p>
      </div>
    </section>
  )
}

function Cell({ value, kind = 'text' }: { value: string; kind?: 'yes' | 'no' | 'text' }) {
  if (kind === 'yes') return <td className="yes">{value}</td>
  if (kind === 'no') return <td className="no">{value}</td>
  return <td>{value}</td>
}

export function ComparisonSection() {
  return (
    <section className="section" aria-labelledby="compare-title">
      <div className="wrap">
        <div className="comparison-head">
          <div>
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              How Pinloom fits
            </p>
            <h2 id="compare-title" className="section-title mt-5">
              Pastel is brilliant at review. Pinloom is built for the handoff.
            </h2>
          </div>
          <p className="section-lede">
            If your week is mostly PDFs, images, video and multi-format approvals, Pastel is
            excellent. Pinloom is for the studio whose work lives on a live website — and wants
            open-source control plus an agent-ready output.
          </p>
        </div>

        <div className="comparison-scroll" tabIndex={0} aria-label="Competitor comparison table">
          <table className="compare-table">
            <thead>
              <tr>
                <th scope="col"> </th>
                <th scope="col">Pinloom</th>
                <th scope="col">Pastel</th>
                <th scope="col">Marker.io / BugHerd</th>
                <th scope="col">Agentation / React Grab</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Best for</th>
                <Cell value="Live client sites + fix handoff" kind="yes" />
                <Cell value="Websites, PDFs, images, video and approvals" />
                <Cell value="Product teams & agencies routing issues to trackers" />
                <Cell value="Developers annotating their local app" />
              </tr>
              <tr>
                <th scope="row">Client review without an account</th>
                <Cell value="Yes" kind="yes" />
                <Cell value="Yes" kind="yes" />
                <Cell value="Yes" kind="yes" />
                <Cell value="No — developer tool" kind="no" />
              </tr>
              <tr>
                <th scope="row">Review on a live or staging website</th>
                <Cell value="Yes" kind="yes" />
                <Cell value="Yes" kind="yes" />
                <Cell value="Yes" kind="yes" />
                <Cell value="Local development only" kind="no" />
              </tr>
              <tr>
                <th scope="row">PDFs, images & video review</th>
                <Cell value="Not the focus" kind="no" />
                <Cell value="Yes — a core strength" kind="yes" />
                <Cell value="Screenshots & images" />
                <Cell value="No" kind="no" />
              </tr>
              <tr>
                <th scope="row">Agent-ready output</th>
                <Cell value="Fix packet + MCP" kind="yes" />
                <Cell value="MCP + CLI" kind="yes" />
                <Cell value="MCP / integrations" />
                <Cell value="Clipboard / local MCP" />
              </tr>
              <tr>
                <th scope="row">Open source</th>
                <Cell value="Yes — MIT" kind="yes" />
                <Cell value="No" kind="no" />
                <Cell value="No" kind="no" />
                <Cell value="React Grab MIT · Agentation free for internal use" />
              </tr>
              <tr>
                <th scope="row">Self-hostable</th>
                <Cell value="Yes" kind="yes" />
                <Cell value="No" kind="no" />
                <Cell value="No" kind="no" />
                <Cell value="Runs locally by design" />
              </tr>
              <tr>
                <th scope="row">Starting price</th>
                <Cell value="Free · Studio $19/mo" kind="yes" />
                <Cell value="Free · Pro $35/mo" />
                <Cell value="Marker.io from $39/mo annual · BugHerd from $42/mo annual" />
                <Cell value="Free" />
              </tr>
            </tbody>
          </table>
        </div>
        <div className="compare-foot">
          <span>Competitor facts checked against public pages on 28 Dec 2026.</span>
          <span>Full source notes live in docs/research.</span>
        </div>
      </div>
    </section>
  )
}

const faqs = [
  {
    q: 'Is Pinloom really open source?',
    a: 'Yes. The widget, MCP server and web app are MIT licensed in one public repository. Use Pinloom Cloud for the managed version, or self-host the whole stack on your own Cloudflare account.',
  },
  {
    q: 'Do my clients need an account?',
    a: 'No. You send a private review link. They open it, point at what they mean, type a note and send. They only enter a name once so you know who left the note.',
  },
  {
    q: 'Will it work with my client’s website?',
    a: 'If it renders HTML, yes: WordPress, Webflow, Shopify, Squarespace, plain HTML, Next.js, Astro, or a custom stack. It is one deferred script tag. No browser extension and no framework requirement.',
  },
  {
    q: 'Could this slow down or break the site?',
    a: 'The initial widget is capped at 15 kB gzipped, loads after the page is interactive and lives in an open Shadow DOM so host CSS and widget CSS never touch. Composer, screenshots and the tray are lazy-loaded only when someone comments.',
  },
  {
    q: 'What data does Pinloom capture?',
    a: 'Page URL, selector, element text, viewport, browser, and an optional screenshot the client can see before sending. It does not capture input values, passwords, cookies or keystrokes. Screenshots are opt-in and redactable, and sensitive elements can be excluded with a selector rule.',
  },
  {
    q: 'How do Slack, Google Chat and other integrations work?',
    a: 'Email, Slack and Google Chat incoming webhooks are direct and need no OAuth. Other apps such as Linear, Jira, GitHub, Notion and Gmail connect through Composio with allow-listed actions — no LLM chooses what to run. Pinloom stores the connected-account reference, not your OAuth tokens.',
  },
  {
    q: 'How is this different from Pastel or Agentation?',
    a: 'Pastel is a brilliant multi-format review and approval tool. Agentation and React Grab are developer-side tools for annotating a local app. Pinloom is the open-source, embeddable layer for live client sites: the client points, the studio gets a complete note, and the output is ready for a human or an agent to fix.',
  },
  {
    q: 'What does the free plan actually include?',
    a: 'One active site, about 20 feedback items a month, one integration, unlimited client reviewers, and the “Powered by Pinloom” badge. No countdown. Paid plans start at $19/month, or $15/month billed annually.',
  },
  {
    q: 'Can I self-host it?',
    a: 'Yes. The repository is structured for a Cloudflare deployment: one Worker, D1 for app data, R2 for private screenshots, and Queues for delivery retries. Dodo Payments and Composio are optional modules — skip them and use direct email and webhooks.',
  },
]

export function FaqSection() {
  return (
    <section className="section" aria-labelledby="faq-title">
      <div className="wrap faq-grid">
        <div className="faq-intro">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Fair questions
          </p>
          <h2 id="faq-title" className="section-title mt-5">
            The short answers.
          </h2>
          <p className="section-lede">
            Still curious? The docs go deeper, and the source is public. If something is missing,
            open an issue on GitHub.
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
          <h2 id="final-cta-title">Give your next client something better than a WhatsApp thread.</h2>
          <p>
            Put Pinloom on one real project this week. Stay on the free plan if that is all you
            need — or upgrade when the review rounds start stacking up.
          </p>
          <div className="final-cta-actions">
            <a href="#pricing" className="btn btn-dark btn-lg">
              Start free
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a href={site.github} target="_blank" rel="noreferrer" className="btn btn-secondary btn-lg">
              <GithubIcon size={17} />
              Star on GitHub
            </a>
          </div>
        </div>
        <div className="hidden shrink-0 rotate-[-4deg] rounded-[26px] border-[1.5px] border-ink bg-surface px-5 py-4 shadow-[5px_5px_0_0_#14151A] md:block">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-ink bg-mint">
              <CheckCheck size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="!m-0 font-display text-[1.05rem] font-bold leading-none tracking-[-0.03em]">
                One loop. Closed.
              </p>
              <p className="!mt-1 font-mono text-[0.57rem] !leading-none text-ink-mute">
                point · pin · fix · approve
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
