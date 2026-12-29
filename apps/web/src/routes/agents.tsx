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

import { AsciiBadge } from '../components/asciicn/ascii-badge'
import { LandingContainer, SectionBand } from '../components/Container'
import { DitherGlow } from '../components/dithercn/dither-glow'
import { GrainGradient } from '../components/gradients/grain-gradient'
import { RadialGlow } from '../components/gradients/radial-glow'
import { AiAgentTerminalMockup } from '../components/ProductMockups'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { site } from '../lib/site'

const MCP_URL = `${site.url}/api/mcp`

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
  { name: 'list_projects', desc: 'List every active client site in your studio workspace.' },
  { name: 'list_notes', desc: 'Filter open or resolved pinned notes by project and status.' },
  { name: 'get_fix_packet', desc: 'Return a structured markdown fix packet with selectors and context.' },
  { name: 'reply_note', desc: 'Post a clear studio reply straight onto the shared client link.' },
  { name: 'resolve_note', desc: 'Mark a pinned note resolved once your diff is shipped.' },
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
    title: 'Fix packets on every plan',
    body: 'Copy a markdown fix packet on Free or Pro. Connect the live remote MCP server on Pro for direct agent actions.',
  },
  {
    icon: ShieldCheck,
    title: 'Human in the loop',
    body: 'Your agent never changes anything silently. Create scoped workspace tokens and revoke them in one click.',
  },
] as const

const AGENT_FAQS = [
  {
    q: 'Do clients need an account or AI tool?',
    a: 'No. Clients open one private review link, click an element, and leave a note in plain language. All agent workflows stay strictly inside your studio.',
  },
  {
    q: 'Which coding agents work with Pinloom?',
    a: 'Any agent that accepts markdown or MCP: Claude Code, Cursor, Codex, and custom HTTP MCP clients. You can also copy the markdown fix packet into any chat.',
  },
  {
    q: 'How does authentication work for MCP?',
    a: 'Generate a scoped API token in Settings → Agent access. Tokens belong to a single workspace, are stored hashed, and can be revoked anytime.',
  },
  {
    q: 'Can I try fix packets on the Free plan?',
    a: 'Yes. Structured markdown fix packets are included on Free forever. Remote MCP access and API tokens are included on Pro ($10/mo or $70/yr).',
  },
  {
    q: 'Does my agent deploy or resolve notes without me?',
    a: 'Only when you ask it to. You decide when to pull open notes, review the diff, reply to your client, and mark items resolved.',
  },
  {
    q: 'Can I self-host the MCP server too?',
    a: 'Yes. The entire Pinloom app and remote MCP endpoint are MIT open source and deploy directly to your own Cloudflare account.',
  },
] as const

export const Route = createFileRoute('/agents')({
  head: () => ({
    meta: [
      { title: 'Pinloom for AI Agents · Feedback your coding agent can act on' },
      {
        name: 'description',
        content:
          'Collect client feedback on live websites with zero client logins, then hand structured fix packets or connect Claude Code, Cursor, and Codex directly over MCP.',
      },
      { property: 'og:title', content: 'Pinloom for AI Agents' },
      {
        property: 'og:description',
        content: 'Share one link, get pinned client notes, and let your coding agent fix them over MCP.',
      },
      { property: 'og:url', content: `${site.url}/agents` },
    ],
    links: [{ rel: 'canonical', href: `${site.url}/agents` }],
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
              <p>Toggle between the structured markdown fix packet and the five live MCP tools.</p>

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
                  MCP tools (5)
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
                      <span>{tool.desc}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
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
        </SectionBand>
      </LandingContainer>

      <SiteFooter />
    </div>
  )
}
