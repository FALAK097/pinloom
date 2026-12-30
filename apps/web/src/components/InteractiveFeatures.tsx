import { Link } from '@tanstack/react-router'
import { ArrowRight, Camera, Check, ClipboardCopy, Monitor, Smartphone } from 'lucide-react'
import { useState } from 'react'

import { AsciiBadge } from './asciicn/ascii-badge'
import { SectionBand } from './Container'
import { DitherGlow } from './dithercn/dither-glow'

const PIN_TARGETS = [
  {
    id: 'heading',
    selector: 'h1.hero-title',
    path: '/',
    viewport: '1440×900',
    note: 'Tighten spacing above heading',
  },
  {
    id: 'cta',
    selector: 'a.cta-primary',
    path: '/pricing',
    viewport: '1440×900',
    note: 'Make CTA button warmer',
  },
  {
    id: 'nav',
    selector: 'nav.header-links',
    path: '/about',
    viewport: '1280×800',
    note: 'Align links vertically',
  },
] as const

const DIGEST_CHANNELS = {
  slack: {
    label: 'Slack',
    icon: '/integrations/slack.svg',
    title: '#design-reviews · Pinloom Bot',
    subtitle: 'Kova Studio · 3 new notes from Maya',
    items: [
      { id: '#1', text: 'Tighten hero spacing on mobile' },
      { id: '#2', text: 'Update pricing button label' },
    ],
  },
  email: {
    label: 'Email',
    icon: '/integrations/email.svg',
    title: 'Review round ready · Kova Studio',
    subtitle: 'One digest instead of 3 separate emails',
    items: [
      { id: '#1', text: 'h1.hero-title · Spacing adjustment' },
      { id: '#2', text: 'a.pricing-cta · Copy update' },
    ],
  },
  chat: {
    label: 'Google Chat',
    icon: '/integrations/google-chat.svg',
    title: 'Studio Space · Pinloom',
    subtitle: 'Maya finished reviewing kova-studio.co',
    items: [
      { id: '#1', text: 'Hero spacing tightened check' },
      { id: '#2', text: 'Footer contact email swap' },
    ],
  },
} as const

const AGENT_OPTIONS = {
  cursor: {
    label: 'Cursor',
    icon: '/integrations/cursor.svg',
    cmd: 'Fix open Pinloom notes via MCP',
    status: 'Connected · .cursor/mcp.json',
  },
  claude: {
    label: 'Claude',
    icon: '/integrations/claude.svg',
    cmd: 'claude mcp add --transport http pinloom /api/mcp',
    status: 'Connected · Claude Code HTTP',
  },
  openai: {
    label: 'Codex',
    icon: '/integrations/openai.svg',
    cmd: 'codex --mcp pinloom "resolve #14"',
    status: 'Connected · Codex MCP',
  },
} as const

export function InteractiveFeatures() {
  const [selectedPin, setSelectedPin] = useState(0)
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [snapCount, setSnapCount] = useState(0)
  const [flashing, setFlashing] = useState(false)
  const [channel, setChannel] = useState<'slack' | 'email' | 'chat'>('slack')
  const [replied, setReplied] = useState(false)
  const [resolved, setResolved] = useState(false)
  const [hostMode, setHostMode] = useState<'cloud' | 'self'>('cloud')
  const [copiedCmd, setCopiedCmd] = useState(false)
  const [agent, setAgent] = useState<'cursor' | 'claude' | 'openai'>('claude')

  const activePin = PIN_TARGETS[selectedPin]!
  const activeDigest = DIGEST_CHANNELS[channel]
  const activeAgent = AGENT_OPTIONS[agent]

  function triggerSnap() {
    setFlashing(true)
    setSnapCount((c) => c + 1)
    window.setTimeout(() => setFlashing(false), 380)
  }

  function handleCopySelfHost() {
    const cmd = 'curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash'
    navigator.clipboard?.writeText(cmd).catch(() => {})
    setCopiedCmd(true)
    window.setTimeout(() => setCopiedCmd(false), 1800)
  }

  return (
    <SectionBand id="features" className="six-section" aria-labelledby="six-title">
      <div className="center-head">
        <span className="section-pill">Features</span>
        <h2 id="six-title" className="section-title">
          Six ways Pinloom keeps client reviews moving.
        </h2>
        <p className="section-lede">
          Click inside any card below to try how a Pinloom review round feels in real time.
        </p>
      </div>

      <div className="six-grid">
        {/* Card 1: Interactive Pin Selector */}
        <article className="six-card six-card-interactive">
          <DitherGlow
            className="effect-layer six-dither"
            position="top-right"
            palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
            intensity={0.14}
            radius={0.5}
            speed={0.12}
          />
          <div className="six-stage">
            <div className="if-panel">
              <div className="if-mini-site" role="group" aria-label="Click an element to pin">
                {PIN_TARGETS.map((target, idx) => (
                  <button
                    key={target.id}
                    type="button"
                    className={`if-target ${selectedPin === idx ? 'is-selected' : ''}`}
                    onClick={() => setSelectedPin(idx)}
                  >
                    <span className="if-target-label">
                      {idx === 0 ? 'Headline' : idx === 1 ? 'CTA button' : 'Nav bar'}
                    </span>
                    {selectedPin === idx ? <span className="if-target-pin">#{idx + 1}</span> : null}
                  </button>
                ))}
              </div>
              <div className="if-selector-pill">
                <span className="hero-pin-dot" />
                <code>{activePin.selector}</code>
                <span className="micro-sep">·</span>
                <code>{activePin.path}</code>
                <span className="micro-sep">·</span>
                <span>{activePin.viewport}</span>
              </div>
            </div>
          </div>
          <div className="six-copy">
            <h3>Pin the exact element</h3>
            <p>Click any element above — every note captures its selector, route, and screen size.</p>
          </div>
        </article>

        {/* Card 2: Interactive Screenshot Capture */}
        <article className="six-card six-card-interactive">
          <DitherGlow
            className="effect-layer six-dither"
            position="top-right"
            palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
            intensity={0.14}
            radius={0.5}
            speed={0.12}
          />
          <div className="six-stage">
            <div className="if-panel">
              <div className="if-shot-controls">
                <div className="if-seg" role="group" aria-label="Preview viewport">
                  <button
                    type="button"
                    className={device === 'desktop' ? 'is-active' : ''}
                    onClick={() => setDevice('desktop')}
                  >
                    <Monitor size={12} />
                    Desktop
                  </button>
                  <button
                    type="button"
                    className={device === 'mobile' ? 'is-active' : ''}
                    onClick={() => setDevice('mobile')}
                  >
                    <Smartphone size={12} />
                    Mobile
                  </button>
                </div>
                <button type="button" className="if-snap-btn" onClick={triggerSnap}>
                  <Camera size={12} />
                  {snapCount > 0 ? `Snapped (${snapCount})` : 'Snap'}
                </button>
              </div>

              <div className={`if-shot-frame ${device === 'mobile' ? 'is-mobile' : ''} ${flashing ? 'is-flashing' : ''}`}>
                <div className="shot-mini-bar">
                  <i />
                  <i />
                  <i />
                  <span>kova-studio.co</span>
                </div>
                <div className="shot-mini-canvas">
                  <div className="shot-mini-headline" />
                  <div className="shot-mini-block" />
                  <span className="shot-mini-pin">#2</span>
                </div>
                <div className="shot-mini-cap">
                  <span>{device === 'desktop' ? '1440×900' : '390×844'} · PNG</span>
                  <span className="shot-mini-open">
                    {snapCount > 0 ? 'CAPTURED ✓' : 'READY'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="six-copy">
            <h3>Capture page screenshots</h3>
            <p>Pro attaches a screenshot automatically so you see exactly what your client saw.</p>
          </div>
        </article>

        {/* Card 3: Interactive Round Summary Switcher */}
        <article className="six-card six-card-interactive">
          <DitherGlow
            className="effect-layer six-dither"
            position="top-right"
            palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
            intensity={0.14}
            radius={0.5}
            speed={0.12}
          />
          <div className="six-stage">
            <div className="if-panel">
              <div className="if-seg if-seg-center" role="tablist" aria-label="Notification channel">
                {(Object.keys(DIGEST_CHANNELS) as Array<'slack' | 'email' | 'chat'>).map((key) => {
                  const item = DIGEST_CHANNELS[key]
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={channel === key}
                      className={channel === key ? 'is-active' : ''}
                      onClick={() => setChannel(key)}
                    >
                      <img src={item.icon} alt="" width={13} height={13} />
                      {item.label}
                    </button>
                  )
                })}
              </div>

              <div className="micro-card digest-mini">
                <div className="digest-mini-head">
                  <img src={activeDigest.icon} alt="" width={16} height={16} />
                  <div className="digest-mini-title-wrap">
                    <strong>{activeDigest.title}</strong>
                    <span>{activeDigest.subtitle}</span>
                  </div>
                </div>
                <ol className="digest-mini-list">
                  {activeDigest.items.map((row) => (
                    <li key={row.id}>
                      <span>{row.id}</span> {row.text}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
          <div className="six-copy">
            <h3>One tidy summary per round</h3>
            <p>Switch channels to preview how Pinloom batches feedback into one calm recap.</p>
          </div>
        </article>

        {/* Card 4: Interactive Thread & Resolve */}
        <article className="six-card six-card-interactive">
          <DitherGlow
            className="effect-layer six-dither"
            position="top-right"
            palette={resolved ? ['#FFFFFF', '#ECFDF3', '#12A150'] : ['#FFFFFF', '#FDEAE3', '#E54D2E']}
            intensity={0.16}
            radius={0.5}
            speed={0.12}
          />
          <div className="six-stage">
            <div className="if-panel">
              <div className="micro-card thread-mini">
                <div className="thread-mini-msg is-client">Can we tighten the top padding?</div>
                {replied ? (
                  <div className="thread-mini-msg is-studio">Tightened — live now.</div>
                ) : null}
                <div className="thread-mini-actions">
                  <button
                    type="button"
                    className="if-mini-btn"
                    onClick={() => setReplied((v) => !v)}
                  >
                    {replied ? 'Undo reply' : 'Send reply'}
                  </button>
                  <button
                    type="button"
                    className={`if-resolve-btn ${resolved ? 'is-resolved' : ''}`}
                    onClick={() => setResolved((v) => !v)}
                  >
                    <Check size={11} strokeWidth={2.8} />
                    {resolved ? 'Resolved' : 'Mark resolved'}
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div className="six-copy">
            <h3>Reply and resolve in one place</h3>
            <p>Reply right on the pin and flip status — clients see live progress on the same link.</p>
          </div>
        </article>

        {/* Card 5: Interactive Open Source / Self-host */}
        <article className="six-card six-card-interactive">
          <DitherGlow
            className="effect-layer six-dither"
            position="top-right"
            palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
            intensity={0.14}
            radius={0.5}
            speed={0.12}
          />
          <div className="six-stage">
            <div className="if-panel">
              <div className="if-seg if-seg-center" role="tablist" aria-label="Hosting mode">
                <button
                  type="button"
                  role="tab"
                  aria-selected={hostMode === 'cloud'}
                  className={hostMode === 'cloud' ? 'is-active' : ''}
                  onClick={() => setHostMode('cloud')}
                >
                  Cloud
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={hostMode === 'self'}
                  className={hostMode === 'self' ? 'is-active' : ''}
                  onClick={() => setHostMode('self')}
                >
                  Self-host
                </button>
              </div>

              {hostMode === 'cloud' ? (
                <div className="micro-card if-oss-box">
                  <img src="/integrations/github.svg" alt="" width={22} height={22} />
                  <AsciiBadge shape="square" size="sm" color="orange">
                    PRO · 7-DAY REFUND
                  </AsciiBadge>
                  <span className="if-oss-meta">$10/mo or $70/yr · Managed edge DB</span>
                </div>
              ) : (
                <div className="micro-card if-oss-cmd">
                  <code>curl -fsSL pinloom.morrowoodstudio.dev/install.sh | bash</code>
                  <button
                    type="button"
                    className="if-copy-btn"
                    onClick={handleCopySelfHost}
                    aria-label={copiedCmd ? 'Copied install command' : 'Copy install command'}
                    title={copiedCmd ? 'Copied' : 'Copy install command'}
                  >
                    {copiedCmd ? <Check size={13} /> : <ClipboardCopy size={13} />}
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="six-copy six-copy-link">
            <div>
              <h3>Open source &amp; self-hostable</h3>
              <p>Use Pinloom Cloud or self-host the full MIT stack with one curl command — no Docker, every Pro feature unlocked.</p>
            </div>
            <Link to="/self-host" className="six-agents-cta">
              Self-hosting guide
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </article>

        {/* Card 6: Interactive AI Agents Card linking to /agents */}
        <article id="ai-agents" className="six-card six-card-interactive six-card-ai">
          <DitherGlow
            className="effect-layer six-dither"
            position="bottom-right"
            palette={['#FFFFFF', '#FDEAE3', '#E54D2E']}
            intensity={0.22}
            radius={0.58}
            speed={0.14}
          />
          <div className="six-stage">
            <div className="if-panel">
              <div className="if-agent-tabs" role="tablist" aria-label="AI coding agent">
                {(Object.keys(AGENT_OPTIONS) as Array<'cursor' | 'claude' | 'openai'>).map((key) => {
                  const opt = AGENT_OPTIONS[key]
                  return (
                    <button
                      key={key}
                      type="button"
                      role="tab"
                      aria-selected={agent === key}
                      className={`if-agent-tab ${agent === key ? 'is-active' : ''}`}
                      onClick={() => setAgent(key)}
                    >
                      <img src={opt.icon} alt="" width={16} height={16} />
                      <span>{opt.label}</span>
                    </button>
                  )
                })}
              </div>

              <div className="micro-card if-agent-box">
                <div className="if-agent-status">
                  <i />
                  <span>{activeAgent.status}</span>
                </div>
                <code className="if-agent-cmd">$ {activeAgent.cmd}</code>
              </div>
            </div>
          </div>
          <div className="six-copy six-copy-link">
            <div>
              <h3>Pinloom for AI agents</h3>
              <p>
                Copy a markdown fix packet or connect MCP so Cursor, Claude, or Codex can fix notes
                directly.
              </p>
            </div>
            <Link to="/agents" className="six-agents-cta">
              Explore Pinloom for Agents
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
    </SectionBand>
  )
}
