import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  Check,
  ClipboardCopy,
  Database,
  Globe,
  HardDrive,
  Mail,
  Server,
  ShieldCheck,
  Terminal,
} from 'lucide-react'
import { useState } from 'react'

import { AskAiSection } from '../components/AskAiSection'
import { AsciiBadge } from '../components/asciicn/ascii-badge'
import { LandingContainer, SectionBand } from '../components/Container'
import { DitherGlow } from '../components/dithercn/dither-glow'
import { RadialGlow } from '../components/gradients/radial-glow'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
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

const SELF_HOST_TITLE = 'Self-Host Pinloom Free with One curl Command (MIT Guide)'
const SELF_HOST_DESCRIPTION =
  'Run Pinloom free under the MIT License with one curl command — no Docker, no git clone, no Cloudflare account, every Pro feature, the full MCP server, and the REST API unlocked.'

const CURL_INSTALL = `curl -fsSL ${site.url}/install.sh | bash`

const SELF_HOST_STEPS = [
  {
    name: 'Run the one-line curl installer',
    text: 'Installs Pinloom natively into ~/.pinloom — no Docker, no git clone, no Cloudflare account, and no sudo. It downloads Node.js 22.12+ into ~/.pinloom/node if your machine needs it, builds the app, applies migrations, and starts in the background on port 3000 with SELF_HOSTED=true.',
    code: CURL_INSTALL,
  },
  {
    name: 'Open the app and create your workspace',
    text: 'Open http://localhost:3000 and sign up. SELF_HOSTED=true is the default, so every Pro feature is unlocked with no billing, license key, or seat limit. Without Resend configured, the 6-digit signup OTP is printed in the Pinloom log.',
    code: `~/.pinloom/bin/pinloom logs`,
  },
  {
    name: 'Manage it with the pinloom CLI',
    text: 'The installer adds a CLI at ~/.pinloom/bin/pinloom (also symlinked to ~/.local/bin/pinloom). Start, stop, restart, check health, follow logs, print the URL, edit config, or upgrade — config lives in ~/.pinloom/pinloom.env and data persists in ~/.pinloom/data.',
    code: `pinloom status
pinloom logs
pinloom restart
pinloom env`,
  },
  {
    name: 'Add real email delivery (optional)',
    text: 'Set RESEND_API_KEY and EMAIL_FROM on a verified sending domain in ~/.pinloom/pinloom.env, then restart. Without these, OTP, login, password reset, invite, and digest codes are written to ~/.pinloom/pinloom.log for local use.',
    code: `# edit ~/.pinloom/pinloom.env:
# RESEND_API_KEY="re_your_key"
# EMAIL_FROM="Pinloom <pinloom@yourdomain.com>"
pinloom restart`,
  },
  {
    name: 'Put it behind HTTPS on your domain',
    text: 'Point Caddy, Nginx, Traefik, or your platform ingress at 127.0.0.1:3000, set APP_URL to the public https URL in ~/.pinloom/pinloom.env, and run pinloom restart. For Google sign-in, add https://<your-domain>/api/auth/google/callback as an authorized redirect URI.',
    code: `# Caddyfile example
feedback.yourdomain.com {
  reverse_proxy 127.0.0.1:3000
}
# then set APP_URL=https://feedback.yourdomain.com and run:
pinloom restart`,
  },
  {
    name: 'Connect your AI agent (MCP + REST)',
    text: 'Create a workspace token in Settings → Agent access. Point Claude Code, Cursor, Codex, or any MCP client at /api/mcp. The same bearer token authenticates every REST route under /api/app/*; discover everything at /agent-instructions.md, /openapi.json, and /api/agent.',
    code: `claude mcp add --transport http pinloom \\
  https://feedback.yourdomain.com/api/mcp \\
  --header "Authorization: Bearer plm_your_token"`,
  },
  {
    name: 'Upgrade in one command',
    text: 'Re-run the curl installer or run pinloom upgrade. It rebuilds the latest source, keeps ~/.pinloom/data and ~/.pinloom/pinloom.env untouched, applies new migrations automatically, and restarts.',
    code: `pinloom upgrade
# or:
${CURL_INSTALL}`,
  },
  {
    name: 'Or deploy to your own Cloudflare account',
    text: 'Prefer edge hosting? Clone the MIT repository, run the interactive wizard with the cf CLI, and deploy Workers, D1, R2, and KV with the same unlocked Pro features.',
    code: `git clone https://github.com/FALAK097/pinloom.git
cd pinloom
pnpm install
cf auth login
pnpm run self-host`,
  },
] as const

const SELF_HOST_FAQS = [
  {
    q: 'Is self-hosted Pinloom really free forever?',
    a: 'Yes. Pinloom is MIT licensed. Setting SELF_HOSTED="true" unlocks every Pro feature — unlimited sites, notes, automatic screenshots, team members, Composio apps, badge removal, the 23-tool MCP server, and the full REST API — with no license key or billing required.',
  },
  {
    q: 'Do I need Docker or a Cloudflare account to self-host?',
    a: 'No. The recommended way is one curl command on macOS or Linux. The installer downloads Pinloom and a local Node.js 22.12+ if needed, builds it into ~/.pinloom, applies migrations, and starts it in the background — no Docker, no git clone, no sudo, and no Cloudflare account. Cloudflare edge hosting remains an optional alternative.',
  },
  {
    q: 'What does the installer create on my machine?',
    a: 'Everything stays inside ~/.pinloom: app (built source), data (SQLite D1 database, R2 screenshots, KV state), node (portable Node.js if your system lacks 22.12+), tools (pnpm), pinloom.env (configuration), pinloom.log (logs and OTP codes), and bin/pinloom (CLI). A symlink is also created at ~/.local/bin/pinloom.',
  },
  {
    q: 'How do signup OTP and email work without Resend?',
    a: 'Email OTP verification is required. With no email provider configured, every email — including the 6-digit OTP code in the subject — is printed to ~/.pinloom/pinloom.log. Run pinloom logs to read it. Set RESEND_API_KEY and EMAIL_FROM in ~/.pinloom/pinloom.env and restart to send real email.',
  },
  {
    q: 'How do I change the port or public URL?',
    a: 'Edit ~/.pinloom/pinloom.env and set PORT and APP_URL, then run pinloom restart. You can also set PINLOOM_PORT and PINLOOM_APP_URL on the first install: curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | PINLOOM_PORT=8080 bash.',
  },
  {
    q: 'Do I need Dodo Payments to self-host?',
    a: 'No. Dodo Payments is only used by managed Pinloom Cloud. When SELF_HOSTED="true" (the installer default), checkout prompts and paywalls are disabled automatically.',
  },
  {
    q: 'Can I use MCP and the REST API on a self-hosted instance?',
    a: 'Yes. Create a workspace token in Settings → Agent access and pass it as Authorization: Bearer plm_* to https://your-domain/api/mcp or any /api/app/* route. Discovery files (/agent-instructions.md, /openapi.json, /api/agent, /.well-known/mcp.json) are served from your own domain.',
  },
  {
    q: 'How do I upgrade a self-hosted deployment?',
    a: 'Run pinloom upgrade or re-run the curl installer. It rebuilds the latest source, preserves ~/.pinloom/data and ~/.pinloom/pinloom.env, applies new migrations automatically, and restarts. For Cloudflare, git pull, pnpm install, apply new migrations under apps/web/migrations, and run pnpm deploy.',
  },
]

const STACK_CARDS = [
  {
    icon: Server,
    title: 'One curl command',
    desc: 'Installs natively into ~/.pinloom and starts the app, 23-tool MCP server, and REST API in one step. No Docker, no git clone, no sudo.',
  },
  {
    icon: Database,
    title: 'Data in ~/.pinloom/data',
    desc: 'Local D1 SQLite, R2 screenshot storage, and KV state persist safely across restarts and upgrades.',
  },
  {
    icon: HardDrive,
    title: 'Automatic migrations',
    desc: 'Every start applies pending SQL migrations before serving traffic, so upgrades stay a single command.',
  },
  {
    icon: Mail,
    title: 'Email OTP · Resend or logs',
    desc: 'Optional Resend delivery for OTP, login, resets, invites, and digests. With no provider, codes are printed to the log.',
  },
  {
    icon: Globe,
    title: 'Your domain & HTTPS',
    desc: 'Set APP_URL and put any reverse proxy in front of 127.0.0.1:3000 for automatic TLS and cookie-safe auth callbacks.',
  },
  {
    icon: ShieldCheck,
    title: 'MIT · Pro + Agent unlocked',
    desc: 'Full source, auditable runtime, zero telemetry, every Pro feature unlocked, and full MCP + REST access for agents.',
  },
] as const

function CopySnippet({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false)
  function handleCopy() {
    navigator.clipboard?.writeText(code).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }
  return (
    <div className="uc-code-box">
      <div className="uc-code-head">
        <span>{label}</span>
        <button
          type="button"
          className="if-copy-btn"
          onClick={handleCopy}
          aria-label={copied ? 'Copied' : `Copy ${label}`}
          title={copied ? 'Copied' : `Copy ${label}`}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <ClipboardCopy size={13} aria-hidden="true" />}
        </button>
      </div>
      <pre>
        <code>{code}</code>
      </pre>
    </div>
  )
}

export const Route = createFileRoute('/self-host')({
  head: () =>
    buildHead({
      title: SELF_HOST_TITLE,
      description: SELF_HOST_DESCRIPTION,
      path: '/self-host',
      jsonLd: graphSchema([
        webPageSchema({
          type: 'TechArticle',
          name: SELF_HOST_TITLE,
          description: SELF_HOST_DESCRIPTION,
          path: '/self-host',
        }),
        howToSchema({
          name: 'How to self-host Pinloom with one curl command',
          description: SELF_HOST_DESCRIPTION,
          steps: SELF_HOST_STEPS.map((s) => ({ name: s.name, text: s.text })),
        }),
        faqPageSchema(SELF_HOST_FAQS, absoluteUrl('/self-host')),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Self-hosting guide', path: '/self-host' },
        ]),
      ]),
    }),
  component: SelfHostPage,
})

function SelfHostPage() {
  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />

      <LandingContainer id="main-content">
        <SectionBand spacing="hero" className="uc-detail-hero" aria-labelledby="selfhost-title">
          <nav className="crumbs" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">Self-host</span>
          </nav>

          <div className="center-head">
            <span className="section-pill">MIT Open Source · $0/mo</span>
            <h1 id="selfhost-title" className="uc-detail-title">
              Self-host Pinloom with one curl command.
            </h1>
            <p className="uc-detail-lede">
              Run the full studio dashboard, 15.2 KB Shadow DOM widget, 23-tool MCP server, and
              REST API natively on your own machine. No Docker, no git clone, no Cloudflare
              account, every Pro feature unlocked.
            </p>
            <div className="uc-hero-ctas">
              <a href="#wizard" className="btn btn-primary btn-lg">
                <Terminal size={17} aria-hidden="true" />
                Quick start
              </a>
              <a href={site.github} target="_blank" rel="noopener" className="btn btn-secondary btn-lg">
                View source on GitHub
                <ArrowRight size={17} aria-hidden="true" />
              </a>
            </div>
          </div>

          <aside className="aeo-summary-card uc-quick-answer" aria-label="Quick answer">
            <span className="aeo-summary-label">Quick answer</span>
            <p>
              Run <code>curl -fsSL {site.url}/install.sh | bash</code>. No Docker, git clone, sudo,
              or Cloudflare account is required on macOS or Linux. The installer sets up
              <code>~/.pinloom</code>, starts the server on port 3000, and enables{' '}
              <code>SELF_HOSTED=true</code> so every Pro feature plus the full MCP server and REST
              API are unlocked. Data persists in <code>~/.pinloom/data</code>, migrations run
              automatically, and OTP codes print to <code>pinloom logs</code> until Resend is
              configured.
            </p>
          </aside>
        </SectionBand>

        <SectionBand id="stack" className="uc-benefits-section" aria-labelledby="selfhost-stack-title">
          <div className="center-head">
            <span className="section-pill">Architecture</span>
            <h2 id="selfhost-stack-title" className="section-title">
              Everything runs natively in ~/.pinloom on your own machine.
            </h2>
          </div>

          <div className="agents-cap-grid">
            {STACK_CARDS.map((card) => {
              const Icon = card.icon
              return (
                <article key={card.title} className="agents-cap-card">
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
                    <h3>{card.title}</h3>
                    <p>{card.desc}</p>
                  </div>
                </article>
              )
            })}
          </div>
        </SectionBand>

        <SectionBand id="wizard" className="uc-install-section" aria-labelledby="selfhost-steps-title">
          <div className="center-head">
            <span className="section-pill">Step-by-step</span>
            <h2 id="selfhost-steps-title" className="section-title">
              Up and running in 30 seconds.
            </h2>
            <p className="section-lede">
              Step 1 gives you a working self-hosted studio. Steps 2–7 cover day-to-day management,
              email, domain, agent, and upgrade setup — plus an optional Cloudflare deploy in step 8.
            </p>
          </div>

          <div className="selfhost-steps-list">
            {SELF_HOST_STEPS.map((step, idx) => (
              <article key={step.name} className="uc-install-card selfhost-step-row">
                <div className="uc-install-copy">
                  <div className="selfhost-step-badge-line">
                    <span className="hero-inbox-pin">Step {idx + 1}</span>
                    {idx === 0 ? (
                      <AsciiBadge shape="square" size="sm" color="orange">
                        RECOMMENDED
                      </AsciiBadge>
                    ) : null}
                  </div>
                  <h3 className="uc-section-heading">{step.name}</h3>
                  <p>{step.text}</p>
                </div>
                <CopySnippet code={step.code} label={`Step ${idx + 1} commands`} />
              </article>
            ))}
          </div>
        </SectionBand>

        <AskAiSection />

        <SectionBand className="faq-section" aria-labelledby="selfhost-faq-title">
          <div className="faq-grid">
            <div className="faq-intro">
              <span className="section-pill">Questions</span>
              <h2 id="selfhost-faq-title" className="section-title">
                Self-hosting FAQ.
              </h2>
              <p className="section-lede">
                Prefer managed hosting with automatic updates, backups, and support?{' '}
                <Link to="/" hash="pricing" className="text-link">
                  See Pinloom Cloud Pro ($10/mo)
                </Link>
                .
              </p>
            </div>
            <div className="faq-list">
              {SELF_HOST_FAQS.map((faq, idx) => (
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

        <SectionBand className="final-cta" aria-labelledby="selfhost-cta-title">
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
              <h2 id="selfhost-cta-title" className="final-cta-title">
                Own your feedback loop, or let us host it for you.
              </h2>
              <div className="final-cta-actions">
                <a href={site.github} target="_blank" rel="noopener" className="btn btn-primary btn-lg">
                  Star on GitHub
                </a>
                <Link to="/signup" search={{ plan: 'pro', interval: 'annual' }} className="btn btn-secondary btn-lg">
                  Use Pinloom Cloud ($10/mo)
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
