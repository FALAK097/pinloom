import { Camera, Check, ClipboardCopy, MousePointer2, ShoppingBag } from 'lucide-react'

import { TerminalWindow, type TerminalStep } from './asciicn/terminal-window'
import { LogoMark } from './Brand'
import { GrainGradient } from './gradients/grain-gradient'

const AI_AGENT_SCRIPT: readonly TerminalStep[] = [
  {
    kind: 'command',
    text: 'claude mcp add --transport http pinloom https://pinloom.morrowoodstudio.dev/api/mcp',
  },
  {
    kind: 'output',
    tone: 'ok',
    text: 'Connected to pinloom (Kova Studio · 3 open notes)',
  },
  { kind: 'wait', duration: 0.45 },
  {
    kind: 'command',
    text: 'pinloom fix --note #14',
  },
  {
    kind: 'output',
    tone: 'muted',
    text: 'Target: h1.hero-title ("Spaces built for daylight")',
  },
  {
    kind: 'output',
    tone: 'info',
    text: 'Note: Tighten spacing above heading on desktop',
  },
  {
    kind: 'task',
    text: 'Updating Hero.tsx & verifying layout...',
    duration: 1.0,
    result: 'ok',
    done: 'Updated Hero.tsx · Marked #14 resolved',
  },
]

export function HeroProductMockup() {
  return (
    <div className="hero-mockup-frame" aria-hidden="true">
      <GrainGradient
        className="hero-mockup-bg"
        colors={['#FFFFFF', '#FFF1EB', '#F7ECE6', '#FDE2D7']}
        background="#FAF8F6"
        speed={0.18}
        scale={0.85}
        grain={0.07}
        blur={0.85}
        maxDpr={1.25}
      />
      <div className="hero-mockup-scrim" aria-hidden="true" />

      <div className="hero-browser">
        <div className="hero-browser-bar">
          <div className="hero-browser-dots">
            <i />
            <i />
            <i />
          </div>
          <div className="hero-browser-url">
            <span className="hero-browser-lock" />
            <span>kova-studio.co</span>
          </div>
          <span className="hero-browser-review-pill">Review mode</span>
        </div>

        <div className="hero-browser-viewport">
          <div className="hero-site-nav">
            <span className="hero-site-brand">
              <i />
              Kova Studio
            </span>
            <span className="hero-site-links">
              <span>Projects</span>
              <span>Practice</span>
              <span>Contact</span>
            </span>
          </div>

          <div className="hero-site-content">
            <div className="hero-site-copy">
              <span className="hero-site-kicker">Architecture · Zurich</span>
              <div className="hero-target-box">
                <span className="hero-target-tag">h1.hero-title · 640×96</span>
                <span className="hero-site-headline">
                  Spaces built for daylight and quiet work.
                </span>
                <span className="hero-pin-badge">#14</span>
              </div>
              <p className="hero-site-sub">
                Residential and cultural buildings shaped by natural light and warm stone.
              </p>
              <span className="hero-site-cta">Book a consult</span>
            </div>

            <div className="hero-site-elev">
              <div className="hero-elev-grid">
                <div className="hero-elev-roof" />
                <div className="hero-elev-wall" />
                <div className="hero-elev-win" />
                <div className="hero-elev-col" />
                <div className="hero-elev-slab" />
              </div>
              <div className="hero-elev-meta">
                <span>ELEV. 01</span>
                <span>1:50</span>
              </div>
            </div>
          </div>

          {/* Authentic Pinloom Composer Popover */}
          <div className="hero-composer-card">
            <div className="hero-composer-head">
              <span className="hero-pin-badge is-inline">#14</span>
              <div className="hero-composer-types">
                <span className="is-active">Change</span>
                <span>Copy</span>
                <span>Bug</span>
              </div>
            </div>
            <p className="hero-composer-text">
              Tighten the line-height above this heading on desktop.
            </p>
            <div className="hero-composer-foot">
              <span className="hero-composer-shot">
                <Camera size={11} strokeWidth={2.2} />
                Screenshot attached
              </span>
              <span className="hero-composer-submit">Pin note</span>
            </div>
          </div>

          {/* Authentic Pinloom Floating Launcher */}
          <div className="hero-widget-launcher">
            <LogoMark size={20} interactive={false} />
            <span>Leave feedback</span>
            <span className="hero-widget-count">3</span>
          </div>
        </div>
      </div>

      {/* Overlapping real Studio Inbox mini-card */}
      <div className="hero-inbox-float">
        <div className="hero-inbox-float-top">
          <span className="hero-inbox-pin">#14</span>
          <span className="hero-inbox-project">Kova Studio</span>
          <span className="hero-inbox-type">Change</span>
          <span className="hero-inbox-status">
            <i />
            Open
          </span>
        </div>
        <div className="hero-inbox-float-meta">
          <code>h1.hero-title</code>
          <span>1440×900</span>
          <span className="hero-inbox-copy">
            <ClipboardCopy size={11} />
            Copy fix packet
          </span>
        </div>
      </div>
    </div>
  )
}

export function ShowcaseSiteMockups() {
  return (
    <div className="showcase-strip" aria-hidden="true">
      {/* 1. Next.js SaaS */}
      <div className="showcase-card">
        <div className="showcase-preview site-mini site-mini--nextjs">
          <div className="site-mini-bar">
            <span className="site-mini-domain">app.acme.dev</span>
            <span className="site-mini-dots">
              <i />
              <i />
            </span>
          </div>
          <div className="site-mini-body">
            <div className="site-mini-kpis">
              <div className="site-mini-kpi">
                <span>MRR</span>
                <strong>$48.2k</strong>
              </div>
              <div className="site-mini-kpi">
                <span>Growth</span>
                <strong className="is-up">+18%</strong>
              </div>
            </div>
            <div className="site-mini-bars">
              <span style={{ height: '38%' }} />
              <span style={{ height: '56%' }} />
              <span style={{ height: '48%' }} />
              <span style={{ height: '74%' }} />
              <span style={{ height: '62%' }} />
              <span style={{ height: '90%' }} className="is-hi" />
            </div>
          </div>
          <div className="showcase-pin">
            <span className="showcase-pin-num">#1</span>
            <span className="showcase-bubble">Swap hero CTA copy</span>
          </div>
        </div>
        <span className="showcase-card-label">Next.js SaaS</span>
      </div>

      {/* 2. Shopify Store */}
      <div className="showcase-card">
        <div className="showcase-preview site-mini site-mini--shopify">
          <div className="site-mini-bar">
            <span className="site-mini-domain">kinto.shop</span>
            <ShoppingBag size={11} strokeWidth={2} />
          </div>
          <div className="site-mini-body">
            <div className="site-mini-product-img">
              <div className="site-mini-vessel" />
            </div>
            <div className="site-mini-product-row">
              <strong>Stone Carafe</strong>
              <span>$64</span>
            </div>
            <div className="site-mini-swatches">
              <i style={{ background: '#141312' }} />
              <i style={{ background: '#C7B8A6' }} />
              <i style={{ background: '#E54D2E' }} />
              <span className="site-mini-buy">Add</span>
            </div>
          </div>
          <div className="showcase-pin">
            <span className="showcase-pin-num">#2</span>
            <span className="showcase-bubble">Update price tier</span>
          </div>
        </div>
        <span className="showcase-card-label">Shopify Store</span>
      </div>

      {/* 3. Webflow Studio */}
      <div className="showcase-card">
        <div className="showcase-preview site-mini site-mini--webflow">
          <div className="site-mini-bar">
            <span className="site-mini-domain">atelier-nord.co</span>
            <span className="site-mini-dots">
              <i />
              <i />
            </span>
          </div>
          <div className="site-mini-body">
            <span className="site-mini-eyebrow">SELECTED WORK</span>
            <div className="site-mini-case-grid">
              <div className="site-mini-case is-dark">
                <span>01</span>
                <strong>Sora</strong>
              </div>
              <div className="site-mini-case is-warm">
                <span>02</span>
                <strong>Milo</strong>
              </div>
            </div>
          </div>
          <div className="showcase-pin">
            <span className="showcase-pin-num">#3</span>
            <span className="showcase-bubble">Check mobile padding</span>
          </div>
        </div>
        <span className="showcase-card-label">Webflow Studio</span>
      </div>

      {/* 4. WordPress Site */}
      <div className="showcase-card">
        <div className="showcase-preview site-mini site-mini--wordpress">
          <div className="site-mini-bar">
            <span className="site-mini-domain">fieldnotes.press</span>
            <span className="site-mini-dots">
              <i />
              <i />
            </span>
          </div>
          <div className="site-mini-body">
            <span className="site-mini-date">ISSUE 14 · DEC 2026</span>
            <strong className="site-mini-article-title">
              Designing quiet client review rooms.
            </strong>
            <div className="site-mini-article-lines">
              <span />
              <span />
              <span className="is-short" />
            </div>
          </div>
          <div className="showcase-pin">
            <span className="showcase-pin-num">#4</span>
            <span className="showcase-bubble">Fix nav alignment</span>
          </div>
        </div>
        <span className="showcase-card-label">WordPress Site</span>
      </div>

      {/* 5. Marketing Page */}
      <div className="showcase-card">
        <div className="showcase-preview site-mini site-mini--marketing">
          <div className="site-mini-bar">
            <span className="site-mini-domain">launch.verge.io</span>
            <MousePointer2 size={11} strokeWidth={2} />
          </div>
          <div className="site-mini-body">
            <div className="site-mini-launch">
              <span className="site-mini-launch-pill">v2.0 Live</span>
              <strong>Ship pages faster</strong>
              <span className="site-mini-launch-cta">Get started</span>
            </div>
          </div>
          <div className="showcase-pin">
            <span className="showcase-pin-num is-resolved">
              <Check size={10} strokeWidth={3} />
            </span>
            <span className="showcase-bubble">Looks ready to ship</span>
          </div>
        </div>
        <span className="showcase-card-label">Marketing Page</span>
      </div>
    </div>
  )
}

export function AiAgentTerminalMockup() {
  return (
    <div className="ai-terminal-wrap ascii-terminal-dark">
      <TerminalWindow
        title="claude-code · pinloom-mcp"
        size="sm"
        rows={6}
        speed={1.15}
        loop
        frame="rounded"
        script={AI_AGENT_SCRIPT}
        className="ai-terminal-window"
      />
    </div>
  )
}
