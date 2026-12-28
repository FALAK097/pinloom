import { createFileRoute } from '@tanstack/react-router'
import { ArrowUpRight, CircleAlert, Info } from 'lucide-react'

import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { GithubIcon } from '../components/icons'
import { site } from '../lib/site'

const docTitle = 'Pinloom Docs — Quickstart, architecture, billing and integrations'
const docDescription =
  'How Pinloom works: the embed contract, fix packets, the 15 kB widget budget, Cloudflare architecture, Dodo Payments billing and Composio integrations.'

export const Route = createFileRoute('/docs')({
  head: () => ({
    meta: [
      { title: docTitle },
      { name: 'description', content: docDescription },
      { property: 'og:title', content: docTitle },
      { property: 'og:description', content: docDescription },
      { property: 'og:url', content: `${site.url}/docs` },
    ],
    links: [{ rel: 'canonical', href: `${site.url}/docs` }],
  }),
  component: DocsPage,
})

const toc = [
  { id: 'status', label: 'Project status' },
  { id: 'quickstart', label: 'Quickstart' },
  { id: 'concepts', label: 'Core concepts' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'agent-handoff', label: 'Agent handoff & MCP' },
  { id: 'performance', label: 'Performance & security' },
  { id: 'billing', label: 'Billing with Dodo' },
  { id: 'integrations', label: 'Integrations with Composio' },
  { id: 'roadmap', label: 'Roadmap' },
]

function DocsPage() {
  return (
    <div className="subpage">
      <a href="#docs-main" className="skip-link">
        Skip to docs
      </a>
      <SiteHeader />
      <main id="docs-main">
        <header className="subpage-hero">
          <div className="wrap">
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              Documentation · v0.1 contract
            </p>
            <h1>Everything between a note and a shipped fix.</h1>
            <p>
              Pinloom is small on purpose: one embeddable widget, one inbox, one fix packet. These
              docs describe the contract we are building against, what ships in each phase, and
              every place your data or your client’s site is touched.
            </p>
          </div>
        </header>

        <div className="wrap docs-layout">
          <aside className="docs-nav" aria-label="On this page">
            <p className="docs-nav-title">On this page</p>
            <ul>
              {toc.map((item) => (
                <li key={item.id}>
                  <a href={`#${item.id}`}>{item.label}</a>
                </li>
              ))}
            </ul>
            <p className="docs-nav-foot">
              Spotted something wrong?{' '}
              <a href={`${site.github}/issues`} target="_blank" rel="noreferrer">
                Open an issue
              </a>
              .
            </p>
          </aside>

          <div className="docs-body">
            <section id="status" className="docs-section">
              <p className="docs-kicker">01 · Status</p>
              <h2>Built in public, one loop at a time.</h2>
              <div className="docs-callout docs-callout-coral">
                <CircleAlert size={17} aria-hidden="true" />
                <div>
                  <strong>Phase 0 is live; the widget is next.</strong> This site, brand, pricing
                  contract and architecture are in the repository. The embeddable widget, ingest
                  API and dashboard land in Phase 1. Nothing on this page should be read as “already
                  running in production” until the roadmap marks it shipped.
                </div>
              </div>
              <p>
                The repo is split into <code>apps/web</code> (this TanStack Start landing and the
                future dashboard) and, from Phase 1, <code>packages/widget</code> (the vanilla
                TypeScript embed) and <code>packages/mcp</code> (the agent bridge). Every public
                behaviour is written down here before it is built, so the implementation has a
                contract to fail against.
              </p>
              <div className="docs-step-grid">
                <div className="docs-mini-card">
                  <span>Phase 0 · this repo</span>
                  <h3>Brand, site, contract</h3>
                  <p>Research, name, landing page, pricing, docs, Cloudflare deploy, Dodo checkout path.</p>
                </div>
                <div className="docs-mini-card">
                  <span>Phase 1 · next</span>
                  <h3>Widget + inbox</h3>
                  <p>Shadow DOM capture, private review links, context packets, email + Slack + Google Chat, dashboard.</p>
                </div>
              </div>
            </section>

            <section id="quickstart" className="docs-section">
              <p className="docs-kicker">02 · Quickstart</p>
              <h2>One script tag. One private link.</h2>
              <p>
                The embed is a deferred script. It needs no framework, no build step and no global
                CSS. Add it before the closing <code>&lt;/body&gt;</code> tag on the staging or
                live site you want reviewed.
              </p>
              <div className="docs-code">
                <div className="docs-code-head">
                  <span>index.html</span>
                  <span>embed contract · Phase 1</span>
                </div>
                <pre>
                  <code>{`<script
  src="https://pinloom.dev/widget.js"
  data-pinloom-key="pk_live_your_project_key"
  defer
></script>`}</code>
                </pre>
              </div>
              <h3>What happens next</h3>
              <ol>
                <li>
                  You create a project in the Pinloom app and copy its <strong>public project key</strong>.
                  The key can only submit feedback; it cannot read notes or change settings.
                </li>
                <li>
                  You generate a <strong>private review link</strong> for your client. The widget
                  stays dormant for everyone else, so you never show a feedback button to real
                  site visitors by accident.
                </li>
                <li>
                  Your client opens the link, clicks an element, writes a note and sends. Pinloom
                  captures context and delivers one tidy message to your studio.
                </li>
              </ol>
              <div className="docs-callout docs-callout-mint">
                <Info size={17} aria-hidden="true" />
                <div>
                  <strong>Content Security Policy:</strong> allow <code>https://pinloom.dev</code>{' '}
                  in <code>script-src</code> (and <code>connect-src</code> for the ingest call). The
                  widget injects no remote fonts, styles or images into the critical path.
                </div>
              </div>
            </section>

            <section id="concepts" className="docs-section">
              <p className="docs-kicker">03 · Core concepts</p>
              <h2>Six words that explain the whole product.</h2>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th scope="col">Concept</th>
                      <th scope="col">What it is</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Project</th>
                      <td>One website under review. Has an allowed domain list and a public key.</td>
                    </tr>
                    <tr>
                      <th scope="row">Review link</th>
                      <td>
                        A signed, expiring link that switches the widget on for one client. No
                        account is created for them.
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Note</th>
                      <td>
                        One client comment pinned to an element or text selection, typed as change,
                        copy, bug or question, with captured page context.
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Round</th>
                      <td>One batch of notes sent together. The studio receives one message per round.</td>
                    </tr>
                    <tr>
                      <th scope="row">Fix packet</th>
                      <td>
                        Structured markdown (and an MCP resource) containing each note plus the
                        selector, element snippet, page, viewport and status.
                      </td>
                    </tr>
                    <tr>
                      <th scope="row">Delivery</th>
                      <td>
                        An outbox attempt to email, Slack, Google Chat or a connected Composio app.
                        Retried safely; logged with a receipt.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section id="architecture" className="docs-section">
              <p className="docs-kicker">04 · Architecture</p>
              <h2>TanStack Start on Cloudflare, with a tiny guest.</h2>
              <p>
                One Cloudflare Worker serves this marketing site, the future dashboard and the
                public API. The widget is a separate static asset, cached at the edge and loaded by
                the host site. The hosted product uses D1 for relational state, private R2 for
                screenshots, Queues for delivery retries and Turnstile on public ingest.
              </p>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th scope="col">Layer</th>
                      <th scope="col">Choice</th>
                      <th scope="col">Why</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Web app</th>
                      <td>TanStack Start 1.170 on Vite 8</td>
                      <td>SSR landing + dashboard + server routes in one Worker. No Next.js.</td>
                    </tr>
                    <tr>
                      <th scope="row">Hosting</th>
                      <td>Cloudflare Workers + static assets</td>
                      <td>Cloudflare Vite plugin; assets are free and API runs close to reviewers.</td>
                    </tr>
                    <tr>
                      <th scope="row">Data</th>
                      <td>D1 · R2 · Queues</td>
                      <td>Simple relational state, private screenshot objects, retryable outbox.</td>
                    </tr>
                    <tr>
                      <th scope="row">Widget</th>
                      <td>Vanilla TypeScript · open Shadow DOM</td>
                      <td>No framework runtime, no style leaks, a hard 15 kB gzip budget.</td>
                    </tr>
                    <tr>
                      <th scope="row">Agent bridge</th>
                      <td>MCP server + markdown fix packets</td>
                      <td>Agents can read notes and post replies; they never run without the studio asking.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <h3>What is in this repository</h3>
              <div className="docs-code">
                <div className="docs-code-head">
                  <span>repository layout</span>
                  <span>main</span>
                </div>
                <pre>
                  <code>{`pinloom/
├─ apps/web/                 TanStack Start site + future dashboard/API
│  ├─ src/routes/            landing, docs, brand, legal, /api/checkout
│  ├─ src/components/        interactive demo, pricing, sections
│  └─ wrangler.jsonc         Cloudflare Worker config
├─ docs/                     research, brand, architecture, roadmap
└─ .github/workflows/        CI: typecheck + build`}</code>
                </pre>
              </div>
            </section>

            <section id="agent-handoff" className="docs-section">
              <p className="docs-kicker">05 · Agent handoff</p>
              <h2>A client note your coding agent can actually use.</h2>
              <p>
                Copying a screenshot into a chat window loses the connection to code. A Pinloom fix
                packet keeps that connection: the client’s exact words sit next to the selector,
                element snippet, page and viewport. Paste it into Claude Code, Codex, Cursor or any
                MCP-capable agent — or let the MCP server serve the same packet on request.
              </p>
              <div className="docs-code">
                <div className="docs-code-head">
                  <span>fix-packet.md · example</span>
                  <span>generated from one review round</span>
                </div>
                <pre>
                  <code>{`# Pinloom fix packet

project: Marlow & Moss
page: /
viewport: 1440 × 900
notes: 2

## 1. Hero heading — Design change
- selector: h1.ds-title
- element: <h1 class="ds-title">
- client note: "Could the headline feel warmer? Lead with the garden."

## 2. Primary button — Copy change
- selector: a.ds-cta
- client note: "Match the logo coral. Say 'Book a visit'."

# Ask your agent: fix these notes. Keep everything else unchanged.`}</code>
                </pre>
              </div>
              <h3>MCP tools (Phase 2 contract)</h3>
              <ul>
                <li>
                  <code>list_pending_notes(project_id, status?)</code> — read open notes for a project.
                </li>
                <li>
                  <code>get_fix_packet(note_ids[])</code> — return the structured markdown packet above.
                </li>
                <li>
                  <code>reply_to_note(note_id, message)</code> — post a studio reply onto the client thread.
                </li>
                <li>
                  <code>resolve_note(note_id, summary)</code> — mark a note resolved and notify the client.
                </li>
              </ul>
              <div className="docs-callout">
                <Info size={17} aria-hidden="true" />
                <div>
                  <strong>Human in the loop by default.</strong> Pinloom never starts an agent, opens
                  a pull request or edits a codebase on its own. An agent acts only after a person
                  on the studio side asks it to, with the scopes they granted.
                </div>
              </div>
            </section>

            <section id="performance" className="docs-section">
              <p className="docs-kicker">06 · Performance & security</p>
              <h2>The widget is a guest. It behaves like one.</h2>
              <h3>The budget</h3>
              <ul>
                <li>
                  <strong>15 kB gzipped</strong> is the hard ceiling for the initial widget bundle
                  (launcher + element picker). CI fails if the bundle grows past budget.
                </li>
                <li>
                  <strong>No framework runtime</strong> in the critical path. The composer,
                  screenshot helper and review tray are separate lazy chunks.
                </li>
                <li>
                  <strong>No render-blocking work.</strong> The script is deferred and never
                  hydrates, rewrites or wraps the host application.
                </li>
              </ul>
              <h3>Isolation and privacy</h3>
              <ul>
                <li>
                  <strong>Open Shadow DOM</strong> keeps widget styles in and host styles out.
                  Nothing is injected into the page’s cascade.
                </li>
                <li>
                  <strong>No input values, passwords, cookies or keystrokes.</strong> Sensitive
                  elements can be excluded with a selector rule; screenshot capture is opt-in and
                  previewed with redaction before sending.
                </li>
                <li>
                  <strong>Submit-only public key.</strong> The project key in the script tag cannot
                  read notes, list projects or change settings.
                </li>
                <li>
                  <strong>Ingest defenses:</strong> origin/domain allowlist, strict schema validation
                  and size caps, Turnstile on abuse-prone endpoints, layered rate limits and
                  parameterized D1 queries. Client text is rendered as text, never as HTML.
                </li>
              </ul>
              <div className="docs-callout docs-callout-mint">
                <Info size={17} aria-hidden="true" />
                <div>
                  <strong>Screenshots are optional by design.</strong> Cross-origin images, iframes
                  and fonts break many DOM-to-image captures. A note is still useful without a
                  screenshot because the selector, element text, page and viewport travel with it.
                </div>
              </div>
            </section>

            <section id="billing" className="docs-section">
              <p className="docs-kicker">07 · Billing</p>
              <h2>Dodo Payments, optional for self-hosters.</h2>
              <p>
                Pinloom Cloud uses Dodo Payments as merchant of record for subscriptions, tax,
                invoicing, customer portal and purchasing-power parity. Checkout is wired on this
                site: pricing buttons call <code>POST /api/checkout</code>, which creates a hosted
                Dodo checkout session for the chosen product. Without Dodo credentials the route
                returns <code>503</code> and the UI shows the founding-studios dialog.
              </p>
              <div className="docs-code">
                <div className="docs-code-head">
                  <span>Cloudflare secrets + vars</span>
                  <span>wrangler secret put · .dev.vars locally</span>
                </div>
                <pre>
                  <code>{`DODO_PAYMENTS_ENVIRONMENT=test_mode
DODO_PAYMENTS_API_KEY=dodo_test_...
DODO_PAYMENTS_WEBHOOK_KEY=whsec_...
DODO_STUDIO_MONTHLY_PRODUCT_ID=pdt_...
DODO_STUDIO_ANNUAL_PRODUCT_ID=pdt_...
DODO_AGENCY_MONTHLY_PRODUCT_ID=pdt_...
DODO_AGENCY_ANNUAL_PRODUCT_ID=pdt_...
APP_URL=https://pinloom.dev`}</code>
                </pre>
              </div>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th scope="col">Plan</th>
                      <th scope="col">Monthly</th>
                      <th scope="col">Annual equivalent</th>
                      <th scope="col">Limits</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">Free</th>
                      <td>$0</td>
                      <td>—</td>
                      <td>1 site · ~20 items/mo · 1 integration · badge</td>
                    </tr>
                    <tr>
                      <th scope="row">Studio</th>
                      <td>$19/mo</td>
                      <td>$15/mo ($180/yr)</td>
                      <td>5 sites · unlimited feedback · white-label · email + Slack + Google Chat</td>
                    </tr>
                    <tr>
                      <th scope="row">Agency</th>
                      <td>$49/mo</td>
                      <td>$41/mo ($490/yr)</td>
                      <td>Unlimited sites · team · MCP + agent handoff · priority support</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p>
                <strong>Phase 2 adds the webhook.</strong> Raw-body signature verification with the
                Dodo SDK, an idempotent webhook receipt table, and code-side entitlements keyed to
                the subscription — never to query-string success params. Create two Studio products
                and two Agency products in one Dodo Product Collection; enable Adaptive Currency
                and per-product purchasing-power parity in the Dodo dashboard.
              </p>
            </section>

            <section id="integrations" className="docs-section">
              <p className="docs-kicker">08 · Integrations</p>
              <h2>Direct where it is simple. Composio where OAuth gets old.</h2>
              <p>
                <strong>Direct channels:</strong> email via Resend, plus Slack and Google Chat
                incoming webhooks. A webhook URL is pasted once by the studio owner; no OAuth app,
                no token refresh, no approval queue.
              </p>
              <p>
                <strong>Composio channels:</strong> Gmail, Slack, Google Chat, Linear, Jira, GitHub,
                Notion and the rest of the catalog. Composio stores the OAuth tokens; Pinloom stores
                only the connected-account reference. Every action is an allow-listed preset for a
                known event — no LLM picks the tool or fills free-form arguments.
              </p>
              <div className="docs-code">
                <div className="docs-code-head">
                  <span>delivery pipeline · Phase 2</span>
                  <span>deterministic, auditable</span>
                </div>
                <pre>
                  <code>{`feedback.sent
  → action rule (workspace, event, toolkit, tool slug)
  → outbox row (idempotency key = ruleId:eventId)
  → Cloudflare Queue consumer
  → Composio session scoped to one connected account
  → session.execute(allow-listed tool, mapped args)
  → delivery receipt (resultType, logId)`}</code>
                </pre>
              </div>
              <p>
                The connector uses <code>@composio/core</code> with{' '}
                <code>manageConnections: false</code>, blocks tools tagged{' '}
                <code>destructiveHint</code>, resolves every tool slug at runtime and fails closed
                when a slug or scope is missing. Logs contain error codes and request IDs, never
                credentials or action inputs.
              </p>
            </section>

            <section id="roadmap" className="docs-section">
              <p className="docs-kicker">09 · Roadmap</p>
              <h2>Five phases. Each one useful on its own.</h2>
              <div className="docs-table-wrap">
                <table className="docs-table">
                  <thead>
                    <tr>
                      <th scope="col">Phase</th>
                      <th scope="col">Outcome</th>
                      <th scope="col">Ships</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">0 · Foundation</th>
                      <td>We can explain and sell the loop.</td>
                      <td>Research, brand, this site, pricing, docs, Cloudflare deploy, Dodo checkout.</td>
                    </tr>
                    <tr>
                      <th scope="row">1 · Core loop</th>
                      <td>A real client review works end to end.</td>
                      <td>Widget, picker, ingest API, private links, studio inbox, email + Slack + Google Chat, screenshots, resolve.</td>
                    </tr>
                    <tr>
                      <th scope="row">2 · Accounts & billing</th>
                      <td>Other studios can self-serve and pay.</td>
                      <td>Auth, workspaces, projects, Dodo webhooks + entitlements, customer portal, white-label.</td>
                    </tr>
                    <tr>
                      <th scope="row">3 · Agent bridge</th>
                      <td>Feedback becomes faster fixes.</td>
                      <td>Markdown fix packets, MCP server, Composio allow-listed actions, client status page.</td>
                    </tr>
                    <tr>
                      <th scope="row">4 · Scale & hardening</th>
                      <td>Ready for steady agency volume.</td>
                      <td>Turnstile, queue retries, audit log, export, usage limits, load/perf budgets, self-host guide.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="brand-downloads">
                <a
                  href={`${site.github}/blob/main/docs/roadmap.md`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Full roadmap & acceptance criteria
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a
                  href={`${site.github}/blob/main/docs/research/00-market-research-synthesis.md`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Market research synthesis
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
                <a href={site.github} target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm">
                  <GithubIcon size={14} />
                  Source on GitHub
                </a>
              </div>
            </section>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
