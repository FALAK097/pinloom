import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  Camera,
  Check,
  ClipboardCopy,
  Code2,
  FileCode2,
  MessageSquare,
  Monitor,
  ShieldCheck,
} from 'lucide-react'
import { useState } from 'react'

import { AskAiSection } from '../components/AskAiSection'
import { AsciiBadge } from '../components/asciicn/ascii-badge'
import { LandingContainer, SectionBand } from '../components/Container'
import { DitherGlow } from '../components/dithercn/dither-glow'
import { GrainGradient } from '../components/gradients/grain-gradient'
import { RadialGlow } from '../components/gradients/radial-glow'
import { AiAgentTerminalMockup } from '../components/ProductMockups'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { AGENT_FAQS } from '../lib/faqs'
import {
  absoluteUrl,
  breadcrumbSchema,
  buildHead,
  faqPageSchema,
  graphSchema,
  howToSchema,
  webPageSchema,
} from '../lib/seo'
import { site } from '../lib/site'

const MCP_URL = `${site.url}/api/mcp`
const AGENTS_TITLE = 'Visual Website Feedback for AI Agents (MCP) · Pinloom'
const AGENTS_DESCRIPTION =
  'Connect Claude Code, Cursor, or Codex to live client website feedback over MCP. Clients pin notes with zero login; agents pull exact selectors and fix packets.'

const AGENT_PINS = [
  {
    id: 14,
    label: 'Headline spacing',
    selector: 'h1.hero-title',
    type: 'Change',
    note: 'Tighten the line-height above this heading on desktop.',
    agent: 'claude' as const,
  },
  {
    id: 15,
    label: 'Primary button copy',
    selector: 'a.hero-cta',
    type: 'Copy',
    note: 'Change the label to "Book a consult".',
    agent: 'cursor' as const,
  },
  {
    id: 16,
    label: 'Mobile nav gap',
    selector: 'nav.header-links',
    type: 'Bug',
    note: 'Links wrap awkwardly at 390px viewport width.',
    agent: 'codex' as const,
  },
] as const

const SETUP_SNIPPETS = {
  claude: {
    label: 'Claude Code',
    icon: '/integrations/claude.svg',
    code: `claude mcp add --transport http pinloom ${MCP_URL} --header "Authorization: Bearer plm_your_token"`,
  },
  cursor: {
    label: 'Cursor',
    icon: '/integrations/cursor.svg',
    code: `{
  "mcpServers": {
    "pinloom": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "Bearer plm_your_token" }
    }
  }
}`,
  },
  codex: {
    label: 'Codex',
    icon: '/integrations/openai.svg',
    code: `[mcp_servers.pinloom]
url = "${MCP_URL}"
http_headers = { Authorization = "Bearer plm_your_token" }`,
  },
} as const

const SAMPLE_FIX_PACKET = `# Fix packet: Kova Studio (pin #14)

- Type: Change
- Status: Open
- Page: https://kova-studio.co/
- Selector: \`h1.hero-title\`
- Viewport: 1440×900
- Client: Maya

## Client note
Tighten the line-height above this heading on desktop.

## Where to look
Find the element with \`document.querySelector("h1.hero-title")\`.`

const MCP_TOOLS = [
  {
    name: 'get_workspace',
    access: 'Read-only',
    params: 'No parameters',
    desc: 'Workspace id, name, plan, self-hosted flag, usage counts, limits, and canonical API endpoints.',
  },
  {
    name: 'list_projects',
    access: 'Read-only',
    params: 'No parameters',
    desc: 'List every active client site in your studio workspace with ids, site URLs, and note counts.',
  },
  {
    name: 'get_project',
    access: 'Read-only',
    params: 'projectId',
    desc: 'Project detail, embed public key, allowed origins, and every review link with shareable URLs.',
  },
  {
    name: 'create_project',
    access: 'Write',
    params: 'name, siteUrl',
    desc: 'Create a client site and return the public embed key plus a ready-to-paste script tag.',
  },
  {
    name: 'update_project',
    access: 'Write · Idempotent',
    params: 'projectId, name?, siteUrl?, allowedOrigins?, badgeVisible?, brandColor?',
    desc: 'Change only the provided project settings while keeping origin allowlists in sync.',
  },
  {
    name: 'delete_project',
    access: 'Write · Destructive',
    params: 'projectId',
    desc: 'Permanently remove a project with its review links, notes, messages, and screenshots.',
  },
  {
    name: 'create_review_link',
    access: 'Write',
    params: 'projectId, label?, clientName?, targetUrl?, expiresInDays?',
    desc: 'Create a private /r/<token> link a client can open without an account.',
  },
  {
    name: 'revoke_review_link',
    access: 'Write · Idempotent',
    params: 'reviewLinkId',
    desc: 'Revoke a client review link so it can no longer be opened.',
  },
  {
    name: 'list_notes',
    access: 'Read-only',
    params: 'projectId?, status?, limit?',
    desc: 'Filter open, resolved, or all pinned notes by project and status (up to 50 notes per call).',
  },
  {
    name: 'get_note',
    access: 'Read-only',
    params: 'noteId',
    desc: 'One note with full element HTML, selector, viewport, context, screenshot URL, and conversation.',
  },
  {
    name: 'get_fix_packet',
    access: 'Read-only',
    params: 'noteIds?, projectId?, status?',
    desc: 'Return a structured markdown fix packet with selectors, HTML, URLs, viewports, and threads.',
  },
  {
    name: 'reply_to_note',
    access: 'Write',
    params: 'noteId, body',
    desc: 'Post a clear studio reply straight onto the shared client review link conversation.',
  },
  {
    name: 'resolve_note',
    access: 'Write · Idempotent',
    params: 'noteId, summary?',
    desc: 'Mark a pinned note resolved and optionally record a short summary once your diff ships.',
  },
  {
    name: 'reopen_note',
    access: 'Write · Idempotent',
    params: 'noteId',
    desc: 'Reopen a resolved note when a regression or follow-up needs another pass.',
  },
  {
    name: 'list_integrations',
    access: 'Read-only',
    params: 'No parameters',
    desc: 'List connected Email, Slack, and Google Chat delivery channels with ids and details.',
  },
  {
    name: 'create_integration',
    access: 'Write',
    params: 'kind, email?, webhookUrl?',
    desc: 'Connect Email, Slack, or Google Chat so every new review round lands where the team works.',
  },
  {
    name: 'delete_integration',
    access: 'Write · Destructive',
    params: 'integrationId',
    desc: 'Remove a delivery integration from the workspace.',
  },
  {
    name: 'test_integration',
    access: 'Write',
    params: 'integrationId',
    desc: 'Send a test message to verify that delivery works.',
  },
  {
    name: 'list_team',
    access: 'Read-only',
    params: 'No parameters',
    desc: 'List workspace members and pending or past invites with roles, status, and invite URLs.',
  },
  {
    name: 'invite_team_member',
    access: 'Write',
    params: 'email, role?',
    desc: 'Invite a teammate as MEMBER or ADMIN and return a shareable invite link.',
  },
  {
    name: 'revoke_team_invite',
    access: 'Write · Idempotent',
    params: 'inviteId',
    desc: 'Revoke a pending workspace invite before it is accepted.',
  },
  {
    name: 'update_team_member_role',
    access: 'Write · Idempotent',
    params: 'memberId, role',
    desc: 'Promote or demote a non-owner teammate between ADMIN and MEMBER.',
  },
  {
    name: 'remove_team_member',
    access: 'Write · Destructive',
    params: 'memberId',
    desc: 'Remove a non-owner member from the workspace immediately.',
  },
] as const

const CAPABILITIES = [
  {
    icon: Code2,
    title: 'Exact CSS selector & HTML',
    body: 'Every pin carries a reliable selector and target snippet so your agent finds the right component immediately.',
  },
  {
    icon: Monitor,
    title: 'Page URL & viewport',
    body: 'No guessing whether the bug happened on mobile or desktop — URL, width, height, and browser come attached.',
  },
  {
    icon: Camera,
    title: 'Automatic screenshots on Pro',
    body: 'See the exact pixels your client saw alongside the structured DOM metadata.',
  },
  {
    icon: MessageSquare,
    title: 'Full client conversation',
    body: 'Replies stay attached to the note so your agent reads the final agreed decision, not half a thread.',
  },
  {
    icon: FileCode2,
    title: 'Fix packets & remote MCP',
    body: 'Copy a markdown fix packet or connect the live remote MCP server on Cloud Pro ($10/mo, 7-day refund) or MIT self-hosted ($0).',
  },
  {
    icon: ShieldCheck,
    title: 'Human in the loop',
    body: 'Your agent never changes anything silently. Create scoped workspace tokens and revoke them in one click.',
  },
] as const

export const Route = createFileRoute('/agents')({
  head: () =>
    buildHead({
      title: AGENTS_TITLE,
      description: AGENTS_DESCRIPTION,
      path: '/agents',
      jsonLd: graphSchema([
        webPageSchema({
          type: 'TechArticle',
          name: 'Visual Website Feedback for AI Agents (MCP)',
          description: AGENTS_DESCRIPTION,
          path: '/agents',
        }),
        howToSchema({
          name: 'Connect Claude Code, Cursor, or Codex to Pinloom MCP',
          description:
            'Connect your AI coding agent to Pinloom’s remote Streamable HTTP MCP server to read client pins, reply on the review link, and resolve items.',
          steps: [
            {
              name: 'Create a scoped API token',
              text: 'Open Settings → Agent access in your Pinloom workspace on Pro and generate a workspace-scoped Bearer token (plm_*).',
            },
            {
              name: 'Register the remote MCP endpoint',
              text: `Add ${MCP_URL} with your Authorization: Bearer plm_your_token header in Claude Code, Cursor, or Codex.`,
            },
            {
              name: 'Pull notes and fix packets',
              text: 'Call list_projects, list_notes, and get_fix_packet to inspect CSS selectors, element HTML, page URLs, viewports, and client notes.',
            },
            {
              name: 'Reply and resolve live',
              text: 'After shipping the fix, post an update with reply_to_note and mark the item done with resolve_note so the client sees live progress.',
            },
          ],
        }),
        faqPageSchema(AGENT_FAQS, absoluteUrl('/agents')),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'AI agents', path: '/agents' },
        ]),
      ]),
    }),
  component: AgentsPage,
})

function AgentsPage() {
  const [activePinIndex, setActivePinIndex] = useState(0)
  const [setupTab, setSetupTab] = useState<'claude' | 'cursor' | 'codex'>('claude')
  const [copiedSetup, setCopiedSetup] = useState(false)
  const [explorerTab, setExplorerTab] = useState<'packet' | 'tools'>('packet')

  const activePin = AGENT_PINS[activePinIndex]!
  const activeSnippet = SETUP_SNIPPETS[setupTab]

  function handleCopySetup() {
    navigator.clipboard?.writeText(activeSnippet.code).catch(() => {})
    setCopiedSetup(true)
    window.setTimeout(() => setCopiedSetup(false), 1800)
  }

  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <LandingContainer id="main-content">
        {/* Hero */}
        <SectionBand spacing="hero" className="agents-hero" aria-labelledby="agents-hero-title">
          <div className="agents-hero-head">
            <span className="section-pill">Pinloom for AI agents</span>
            <h1 id="agents-hero-title" className="agents-hero-title">
              Building with AI is fast. Client review shouldn’t slow you down.
            </h1>
            <p className="agents-hero-lede">
              Share one private review link, let clients pin notes right on the live site with no
              account needed, and hand the structured fix straight to Claude Code, Cursor, or Codex.
            </p>
            <div className="agents-hero-ctas">
              <Link to="/signup" className="btn btn-primary btn-lg">
                Connect your agent
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <a href="#agent-setup" className="btn btn-secondary btn-lg">
                See MCP setup
              </a>
            </div>
            <div className="agents-logo-strip" aria-label="Works with">
              <span>Works with</span>
              <div className="agents-logo-item">
                <img src="/integrations/cursor.svg" alt="" width={18} height={18} />
                Cursor
              </div>
              <div className="agents-logo-item">
                <img src="/integrations/claude.svg" alt="" width={18} height={18} />
                Claude Code
              </div>
              <div className="agents-logo-item">
                <img src="/integrations/openai.svg" alt="" width={18} height={18} />
                Codex
              </div>
            </div>
          </div>

          <div className="agents-stage">
            <GrainGradient
              className="effect-layer"
              colors={['#FFFFFF', '#FFF1EB', '#F9EBE4', '#FDE1D5']}
              background="#FAF8F6"
              speed={0.18}
              scale={0.85}
              grain={0.05}
              blur={0.86}
              maxDpr={1.25}
            />
            <div className="agents-stage-scrim" aria-hidden="true" />
            <div className="agents-stage-grid">
              <div className="agents-pin-picker">
                <div className="agents-picker-head">
                  <strong>kova-studio.co</strong>
                  <AsciiBadge shape="square" size="sm" color="orange">
                    LIVE PINS
                  </AsciiBadge>
                </div>
                <div className="agents-pin-list" role="tablist" aria-label="Select a client pin">
                  {AGENT_PINS.map((pin, idx) => (
                    <button
                      key={pin.id}
                      type="button"
                      role="tab"
                      aria-selected={activePinIndex === idx}
                      className={`agents-pin-row ${activePinIndex === idx ? 'is-active' : ''}`}
                      onClick={() => setActivePinIndex(idx)}
                    >
                      <span className="hero-inbox-pin">#{pin.id}</span>
                      <div className="agents-pin-row-text">
                        <div className="agents-pin-row-top">
                          <strong>{pin.label}</strong>
                          <code>{pin.selector}</code>
                        </div>
                        <span>{pin.note}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="agents-terminal-col">
                <AiAgentTerminalMockup agent={activePin.agent} rows={7} />
              </div>
            </div>
          </div>

          <aside className="aeo-summary-card" aria-label="Quick answer">
            <span className="aeo-summary-label">Quick answer</span>
            <p>
              Pinloom exposes a stateless remote Streamable HTTP MCP server at{' '}
              <strong>{MCP_URL}</strong> authenticated with a workspace-scoped Bearer token (
              <code>plm_*</code>). Coding agents like Claude Code, Cursor, and Codex get 23 tools,
              3 resources, and 3 prompts covering projects, review links, notes, fix packets,
              deliveries, and team — and the same token unlocks the full REST API at{' '}
              <code>/api/app/*</code>. Included on Cloud Pro ($10/mo or $70/yr, 7-day refund) or
              free forever when self-hosted under MIT with one curl command or on Cloudflare.
            </p>
          </aside>
        </SectionBand>

        {/* Problem */}
        <SectionBand className="problem-section" aria-labelledby="agents-problem-title">
          <div className="center-head">
            <span className="section-pill">Problem</span>
            <h2 id="agents-problem-title" className="section-title">
              Your agent builds in 5 minutes. Feedback still takes days.
            </h2>
            <p className="section-lede">
              Building stopped being the bottleneck. Translating vague screenshots and email threads
              into prompts is where hours disappear.
            </p>
          </div>

          <div className="problem-grid">
            <div className="problem-visual problem-visual-chaos">
              <DitherGlow
                className="effect-layer"
                position="bottom-right"
                palette={['#FAF7F5', '#FDE7DF', '#E54D2E']}
                intensity={0.22}
                radius={0.58}
                speed={0.14}
              />
              <span className="problem-tag">Manual prompt loop</span>
              <div className="calm-stack">
                <div className="chaos-pill chaos-pill-light">
                  <div>
                    <strong>1. Client sends a screenshot</strong>
                    <span>“Move this button slightly over” — no selector, no viewport.</span>
                  </div>
                </div>
                <div className="chaos-pill chaos-pill-light">
                  <div>
                    <strong>2. You translate it by hand</strong>
                    <span>Hunt down the file, describe the component, paste into chat.</span>
                  </div>
                </div>
                <div className="chaos-pill chaos-pill-light">
                  <div>
                    <strong>3. Email “done?” back and forth</strong>
                    <span>No shared checklist showing what shipped and what is left.</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="problem-visual problem-visual-light">
              <span className="problem-tag">With Pinloom + MCP</span>
              <div className="calm-stack">
                <div className="calm-row calm-row-real">
                  <span className="calm-num">1</span>
                  <div className="calm-row-text">
                    <strong>Client pins on the live site</strong>
                    <span>Exact selector, URL, viewport, and screenshot attached.</span>
                  </div>
                  <span className="calm-check">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                </div>
                <div className="calm-row calm-row-real">
                  <span className="calm-num">2</span>
                  <div className="calm-row-text">
                    <strong>Your agent pulls the note</strong>
                    <span>Reads the fix packet directly via MCP or one copy-paste.</span>
                  </div>
                  <span className="calm-check">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                </div>
                <div className="calm-row calm-row-real">
                  <span className="calm-num">3</span>
                  <div className="calm-row-text">
                    <strong>Resolved live on the same link</strong>
                    <span>Client checks progress immediately — no status emails.</span>
                  </div>
                  <span className="calm-check">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          <aside className="aeo-summary-card" aria-label="Quick answer">
            <span className="aeo-summary-label">Quick answer</span>
            <p>
              Pinloom exposes a stateless remote Streamable HTTP MCP server at{' '}
              <strong>{MCP_URL}</strong> authenticated with a workspace-scoped Bearer token (
              <code>plm_*</code>). Coding agents like Claude Code, Cursor, and Codex get 23 tools,
              3 resources, and 3 prompts covering projects, review links, notes, fix packets,
              deliveries, and team — and the same token unlocks the full REST API at{' '}
              <code>/api/app/*</code>. Included on Cloud Pro ($10/mo or $70/yr, 7-day refund) or
              free forever when self-hosted under MIT with one curl command or on Cloudflare.
            </p>
          </aside>
        </SectionBand>

        {/* Interactive MCP Setup & Fix Packet Explorer */}
        <SectionBand id="agent-setup" className="agents-setup-section" aria-labelledby="agents-setup-title">
          <div className="center-head">
            <span className="section-pill">How it works</span>
            <h2 id="agents-setup-title" className="section-title">
              Connect once. Pull notes directly into your repo.
            </h2>
          </div>

          <div className="agents-setup-grid">
            <article className="agents-setup-card">
              <div className="agents-setup-head">
                <span className="hero-inbox-pin">Step 1</span>
                <h3>Add Pinloom MCP</h3>
              </div>
              <p>Paste the snippet below with a scoped API token from Settings → Agent access.</p>

              <div className="if-seg" role="tablist" aria-label="Agent config format">
                {(Object.keys(SETUP_SNIPPETS) as Array<'claude' | 'cursor' | 'codex'>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={setupTab === key}
                    className={setupTab === key ? 'is-active' : ''}
                    onClick={() => setSetupTab(key)}
                  >
                    <img src={SETUP_SNIPPETS[key].icon} alt="" width={13} height={13} />
                    {SETUP_SNIPPETS[key].label}
                  </button>
                ))}
              </div>

              <div className="agents-code-box">
                <button type="button" className="if-copy-btn agents-copy-pos" onClick={handleCopySetup}>
                  {copiedSetup ? <Check size={12} /> : <ClipboardCopy size={12} />}
                  {copiedSetup ? 'Copied' : 'Copy'}
                </button>
                <pre>
                  <code>{activeSnippet.code}</code>
                </pre>
              </div>
            </article>

            <article className="agents-setup-card">
              <div className="agents-setup-head">
                <span className="hero-inbox-pin">Step 2</span>
                <h3>Inspect what your agent receives</h3>
              </div>
              <p>Toggle between the structured markdown fix packet and the full live MCP tool catalog.</p>

              <div className="if-seg" role="tablist" aria-label="Agent payload view">
                <button
                  type="button"
                  role="tab"
                  aria-selected={explorerTab === 'packet'}
                  className={explorerTab === 'packet' ? 'is-active' : ''}
                  onClick={() => setExplorerTab('packet')}
                >
                  Fix packet
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={explorerTab === 'tools'}
                  className={explorerTab === 'tools' ? 'is-active' : ''}
                  onClick={() => setExplorerTab('tools')}
                >
                  MCP tools ({MCP_TOOLS.length})
                </button>
              </div>

              {explorerTab === 'packet' ? (
                <div className="agents-code-box">
                  <pre>
                    <code>{SAMPLE_FIX_PACKET}</code>
                  </pre>
                </div>
              ) : (
                <ul className="agents-tools-list">
                  {MCP_TOOLS.map((tool) => (
                    <li key={tool.name}>
                      <code>{tool.name}</code>
                      <span>
                        {tool.access} · Params: {tool.params}
                      </span>
                      <span>{tool.desc}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          </div>
        </SectionBand>

        {/* SSR-visible MCP Tool Reference & Agent Discovery */}
        <SectionBand className="agents-mcp-ref" aria-labelledby="agents-mcp-ref-title">
          <div className="center-head">
            <span className="section-pill">MCP reference</span>
            <h2 id="agents-mcp-ref-title" className="section-title">
              MCP tool reference &amp; agent discovery
            </h2>
            <p className="section-lede">
              All 23 workspace-scoped Streamable HTTP tools exposed by Pinloom, with exact parameter
              names, read/write annotations, plus 3 resources, 3 prompts, and a full REST API.
            </p>
          </div>

          <div className="agents-mcp-grid">
            {MCP_TOOLS.map((tool) => (
              <article key={tool.name} className="agents-mcp-card">
                <div className="uc-card-top">
                  <code>{tool.name}</code>
                  <span className="uc-badge">{tool.access}</span>
                </div>
                <p>{tool.desc}</p>
                <p>
                  <strong>Params:</strong> {tool.params}
                </p>
              </article>
            ))}

            <article className="agents-mcp-card">
              <div className="uc-card-top">
                <code>POST /api/mcp</code>
                <span className="uc-badge">Streamable HTTP</span>
              </div>
              <p>
                Stateless JSON-RPC endpoint supporting MCP protocol 2025-06-18 with hashed,
                revocable workspace tokens.
              </p>
              <p>
                <strong>Auth:</strong> Authorization: Bearer plm_*
              </p>
            </article>

            <article className="agents-mcp-card">
              <div className="uc-card-top">
                <code>/api/app/*</code>
                <span className="uc-badge">Full REST API</span>
              </div>
              <p>
                The same bearer token authenticates every dashboard workflow: projects, review
                links, notes and replies, integrations, Composio, team, tokens, and screenshots.
              </p>
              <p>
                <strong>Spec:</strong> <a href="/openapi.json">/openapi.json</a> ·{' '}
                <a href="/api/agent">/api/agent</a>
              </p>
            </article>
          </div>

          <div className="agents-mcp-discovery" aria-label="Agent discovery files and guides">
            <span>Discovery &amp; guides</span>
            <a href="/agent-instructions.md">/agent-instructions.md</a>
            <a href="/openapi.json">/openapi.json</a>
            <a href="/api/agent">/api/agent</a>
            <a href="/SKILL.md">/SKILL.md</a>
            <a href="/.well-known/mcp.json">/.well-known/mcp.json</a>
            <a href="/llms.txt">/llms.txt</a>
            <a href="/llms-full.txt">/llms-full.txt</a>
            <Link to="/compare/$slug" params={{ slug: 'agentation' }}>
              Pinloom vs Agentation
            </Link>
            <Link to="/use-cases/$slug" params={{ slug: 'nextjs' }}>
              Next.js guide
            </Link>
          </div>
        </SectionBand>

        {/* 6 Capabilities */}
        <SectionBand className="six-section" aria-labelledby="agents-cap-title">
          <div className="center-head">
            <span className="section-pill">Context included</span>
            <h2 id="agents-cap-title" className="section-title">
              Everything your agent needs to nail the fix on the first try.
            </h2>
          </div>

          <div className="agents-cap-grid">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon
              return (
                <article key={cap.title} className="agents-cap-card">
                  <DitherGlow
                    className="effect-layer six-dither"
                    position="top-right"
                    palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
                    intensity={0.14}
                    radius={0.5}
                    speed={0.12}
                  />
                  <div className="agents-cap-content">
                    <span className="agents-cap-icon" aria-hidden="true">
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <h3>{cap.title}</h3>
                    <p>{cap.body}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </SectionBand>

        <AskAiSection />

        {/* FAQ */}
        <SectionBand className="faq-section" aria-labelledby="agents-faq-title">
          <div className="faq-grid">
            <div className="faq-intro">
              <span className="section-pill">Questions</span>
              <h2 id="agents-faq-title" className="section-title">
                Your questions, answered.
              </h2>
              <p className="section-lede">
                Need help connecting a custom client? Email{' '}
                <a className="text-link" href={`mailto:${site.email}`}>
                  {site.email}
                </a>
                .
              </p>
            </div>
            <div className="faq-list">
              {AGENT_FAQS.map((faq, idx) => (
                <details className="faq-item" key={faq.q} open={idx === 0}>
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

          <aside className="aeo-summary-card" aria-label="Quick answer">
            <span className="aeo-summary-label">Quick answer</span>
            <p>
              Pinloom exposes a stateless remote Streamable HTTP MCP server at{' '}
              <strong>{MCP_URL}</strong> authenticated with a workspace-scoped Bearer token (
              <code>plm_*</code>). Coding agents like Claude Code, Cursor, and Codex get 23 tools,
              3 resources, and 3 prompts covering projects, review links, notes, fix packets,
              deliveries, and team — and the same token unlocks the full REST API at{' '}
              <code>/api/app/*</code>. Included on Cloud Pro ($10/mo or $70/yr, 7-day refund) or
              free forever when self-hosted under MIT with one curl command or on Cloudflare.
            </p>
          </aside>
        </SectionBand>

        {/* Final CTA */}
        <SectionBand className="final-cta" aria-labelledby="agents-cta-title">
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
              <h2 id="agents-cta-title" className="final-cta-title">
                Turn live client pins into clean pull requests.
              </h2>
              <div className="final-cta-actions">
                <Link to="/signup" className="btn btn-primary btn-lg">
                  Connect your agent
                </Link>
                <Link to="/" hash="demo" className="btn btn-secondary btn-lg">
                  Try live demo
                </Link>
              </div>
            </div>
          </div>

          <aside className="aeo-summary-card" aria-label="Quick answer">
            <span className="aeo-summary-label">Quick answer</span>
            <p>
              Pinloom exposes a stateless remote Streamable HTTP MCP server at{' '}
              <strong>{MCP_URL}</strong> authenticated with a workspace-scoped Bearer token (
              <code>plm_*</code>). Coding agents like Claude Code, Cursor, and Codex get 23 tools,
              3 resources, and 3 prompts covering projects, review links, notes, fix packets,
              deliveries, and team — and the same token unlocks the full REST API at{' '}
              <code>/api/app/*</code>. Included on Cloud Pro ($10/mo or $70/yr, 7-day refund) or
              free forever when self-hosted under MIT with one curl command or on Cloudflare.
            </p>
          </aside>
        </SectionBand>
      </LandingContainer>

      <SiteFooter />
    </div>
  )
}
