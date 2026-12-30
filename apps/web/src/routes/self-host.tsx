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

const SELF_HOST_TITLE = 'Self-Host Pinloom Free on Cloudflare (MIT Guide)'
const SELF_HOST_DESCRIPTION =
  'Step-by-step guide to self-hosting Pinloom free under the MIT License on Cloudflare Workers, D1, R2, KV, and Email Service — all Pro features unlocked.'

const SELF_HOST_STEPS = [
  {
    name: 'Clone the repository & install dependencies',
    text: 'Clone github.com/FALAK097/pinloom with git, install packages with pnpm, and authenticate the Cloudflare CLI (`cf auth login`).',
    code: `git clone https://github.com/FALAK097/pinloom.git
cd pinloom
pnpm install
cf auth login`,
  },
  {
    name: 'Run the interactive one-command setup wizard',
    text: 'Run `pnpm run self-host` to create D1, R2, and KV resources, write cloudflare.config.ts with SELF_HOSTED="true", apply all SQL migrations, configure optional Google OAuth / Email / Composio secrets, build, and deploy.',
    code: `pnpm run self-host`,
  },
  {
    name: 'Or configure Cloudflare resources manually',
    text: 'Prefer manual control? Provision D1, R2, and KV via `cf` CLI, copy apps/web/cloudflare.selfhost.example.ts to apps/web/cloudflare.config.ts, and fill in your IDs and domain.',
    code: `cf d1 create pinloom-db
cf r2 buckets create pinloom-screenshots
cf kv namespaces create pinloom-cache
cp apps/web/cloudflare.selfhost.example.ts apps/web/cloudflare.config.ts`,
  },
  {
    name: 'Apply D1 database migrations',
    text: 'Apply migrations 0001 through 0006 to your new D1 database using your database ID from step 3.',
    code: `cd apps/web
cf d1 migrations apply <YOUR_D1_DATABASE_ID> --dir ./migrations`,
  },
  {
    name: 'Enable Email OTP, Google OAuth & optional secrets',
    text: 'Email OTP works automatically once you bind `EMAIL: bindings.sendEmail()` to a verified Cloudflare Email Service domain — or set `RESEND_API_KEY`. Add Google OAuth keys for one-click sign-in.',
    code: `cf workers secrets update GOOGLE_CLIENT_ID --worker pinloom
cf workers secrets update GOOGLE_CLIENT_SECRET --worker pinloom
cf workers secrets update UNSUBSCRIBE_SECRET --worker pinloom
# Optional if not using Cloudflare Email Service:
cf workers secrets update RESEND_API_KEY --worker pinloom`,
  },
  {
    name: 'Build and deploy to your Cloudflare account',
    text: 'Build the 15.2 KB widget and TanStack Start Worker bundle, then deploy live with `cf deploy --prebuilt`.',
    code: `cd ../..
pnpm deploy`,
  },
] as const

const SELF_HOST_FAQS = [
  {
    q: 'Is self-hosted Pinloom really free forever?',
    a: 'Yes. Pinloom is MIT licensed. Setting SELF_HOSTED="true" unlocks every Pro feature — unlimited sites, notes, automatic screenshots, team members, Composio apps, badge removal, and the remote MCP server — with no license key or billing required. Small studios generally fit within Cloudflare’s free tiers.',
  },
  {
    q: 'What Cloudflare resources do I need?',
    a: 'One Worker (with hourly cron for the 3 onboarding emails), one D1 SQLite database, one R2 bucket for screenshots, one KV namespace for OAuth/sync state, and either Cloudflare Email Service (`send_email` binding) or a Resend API key for OTP and notification emails.',
  },
  {
    q: 'Do I need Dodo Payments to self-host?',
    a: 'No. Dodo Payments is only used by managed Pinloom Cloud. When SELF_HOSTED="true", checkout prompts and paywalls are disabled automatically.',
  },
  {
    q: 'Can I migrate from Pinloom Cloud or upgrade later?',
    a: 'Yes. Run `git pull`, `pnpm install`, apply any new SQL migration under `apps/web/migrations/`, and run `pnpm deploy` to upgrade your deployment in under a minute.',
  },
]

const STACK_CARDS = [
  {
    icon: Server,
    title: 'Cloudflare Workers',
    desc: 'Runs TanStack Start SSR, APIs, widget serving, and the stateless MCP server at the edge.',
  },
  {
    icon: Database,
    title: 'Cloudflare D1',
    desc: 'Zero-ops serverless SQLite for accounts, projects, pinned notes, OTPs, and email logs.',
  },
  {
    icon: HardDrive,
    title: 'Cloudflare R2',
    desc: 'Private object storage with zero egress fees for automatic client page screenshots.',
  },
  {
    icon: Mail,
    title: 'Cloudflare Email / Resend',
    desc: 'Native `send_email` binding for OTP verification, resets, invites, and onboarding emails.',
  },
  {
    icon: Globe,
    title: 'Custom Domain',
    desc: 'Serve the dashboard and 15.2 KB widget under your own studio domain with automatic TLS.',
  },
  {
    icon: ShieldCheck,
    title: 'MIT Licensed',
    desc: 'Full data residency, auditable source, and zero telemetry phoning home to Morrowood Studio.',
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
        <button type="button" className="if-copy-btn" onClick={handleCopy}>
          {copied ? <Check size={12} aria-hidden="true" /> : <ClipboardCopy size={12} aria-hidden="true" />}
          {copied ? 'Copied' : 'Copy'}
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
          name: 'How to self-host Pinloom on Cloudflare',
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
              Self-host Pinloom for free on Cloudflare.
            </h1>
            <p className="uc-detail-lede">
              Deploy the full studio dashboard, 15.2 KB Shadow DOM widget, email OTP auth, and
              remote MCP server on your own Cloudflare account in five minutes — with every Pro
              feature unlocked.
            </p>
            <div className="uc-hero-ctas">
              <a href="#wizard" className="btn btn-primary btn-lg">
                <Terminal size={17} aria-hidden="true" />
                One-command setup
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
              Pinloom is MIT open source and self-hosts on <strong>Cloudflare Workers</strong>,{' '}
              <strong>D1</strong>, <strong>R2</strong>, <strong>KV</strong>, and{' '}
              <strong>Cloudflare Email Service</strong> (or Resend). Run{' '}
              <code>pnpm run self-host</code> after cloning{' '}
              <strong>github.com/FALAK097/pinloom</strong> to auto-configure{' '}
              <code>SELF_HOSTED=&quot;true&quot;</code>, unlock every Pro feature for $0, apply
              migrations, and deploy.
            </p>
          </aside>
        </SectionBand>

        <SectionBand id="stack" className="uc-benefits-section" aria-labelledby="selfhost-stack-title">
          <div className="center-head">
            <span className="section-pill">Architecture</span>
            <h2 id="selfhost-stack-title" className="section-title">
              Everything you need runs inside one Cloudflare account.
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
              Up and running in 5 minutes.
            </h2>
            <p className="section-lede">
              Use the interactive wizard in step 2, or follow steps 3–6 manually with the{' '}
              <code>cf</code> CLI.
            </p>
          </div>

          <div className="selfhost-steps-list">
            {SELF_HOST_STEPS.map((step, idx) => (
              <article key={step.name} className="uc-install-card selfhost-step-row">
                <div className="uc-install-copy">
                  <div className="selfhost-step-badge-line">
                    <span className="hero-inbox-pin">Step {idx + 1}</span>
                    {idx === 1 ? (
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
                  Clone on GitHub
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
