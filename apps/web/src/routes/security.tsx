import { Link, createFileRoute } from '@tanstack/react-router'
import { ShieldCheck } from 'lucide-react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const SECURITY_TITLE = 'Security & Data · Pinloom'
const SECURITY_DESCRIPTION =
  'What Pinloom collects, what the widget never reads, how review links and tokens are protected, where data lives, and how to report a vulnerability.'

export const Route = createFileRoute('/security')({
  head: () =>
    buildHead({
      title: SECURITY_TITLE,
      description: SECURITY_DESCRIPTION,
      path: '/security',
      jsonLd: graphSchema([
        webPageSchema({ name: SECURITY_TITLE, description: SECURITY_DESCRIPTION, path: '/security' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Security & data', path: '/security' },
        ]),
      ]),
    }),
  component: SecurityPage,
})

function SecurityPage() {
  return (
    <div className="subpage">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content">
        <Container size="narrow" className="legal-page">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Trust · plain English
          </p>
          <h1>Security and data, spelled out.</h1>
          <p className="legal-updated">Last updated: 2 January 2027</p>

          <aside className="aeo-summary-card" aria-label="Security summary">
            <span className="aeo-summary-label">
              <ShieldCheck size={13} aria-hidden="true" /> Summary
            </span>
            <p>
              Pinloom Cloud runs on Cloudflare. Client notes stay private to your workspace, review
              links are tokenized and revocable, and the widget never reads input values,
              passwords, payment fields, cookies, local storage, or keystrokes.
            </p>
          </aside>

          <div className="legal-body">
            <h2>What the widget reads</h2>
            <p>
              When a client pins a note, the widget captures what is needed to locate the element
              again: the CSS selector, element text and HTML snippet, page URL, viewport size,
              browser user agent, and optional context. It also captures the note text and the
              reviewer name or email if the client enters one.
            </p>

            <h2>What the widget never reads</h2>
            <ul>
              <li>Form input values, passwords, or payment fields.</li>
              <li>Cookies, local storage, session storage, or other site data.</li>
              <li>Keystrokes outside the note composer.</li>
              <li>Anything on pages where the Pinloom script is not installed.</li>
            </ul>

            <h2>Screenshots</h2>
            <p>
              Screenshots are captured only on Pro review links, and the reviewer can uncheck the
              screenshot checkbox before pinning. Capture excludes Pinloom's own widget elements,
              <code>noscript</code> tags, and script tags marked{' '}
              <code>data-pinloom-capture</code>. Screenshots are stored in private object storage and
              served through token-scoped endpoints, not public buckets.
            </p>

            <h2>Review links and tokens</h2>
            <ul>
              <li>Review links use long random tokens and can be revoked or expired at any time.</li>
              <li>Workspace agent tokens use the <code>plm_</code> prefix, are stored as SHA-256 hashes, are bound to one workspace, and are revocable in one click.</li>
              <li>Bearer tokens act as the workspace owner for MCP and REST routes while the workspace has an active paid plan. Unpaid and churned workspaces are locked out of review links, screenshots, REST, and MCP.</li>
              <li>Public review endpoints are rate-limited, and mutations use strict schema validation and workspace-scoped queries.</li>
              <li>Token management, onboarding, billing, and account settings require a browser session cookie and are rejected for bearer tokens.</li>
            </ul>

            <h2>Where data lives and how long we keep it</h2>
            <p>
              Pinloom Cloud data is stored on Cloudflare (D1 database, R2 object storage, and KV
              cache). Projects, notes, rounds, screenshots, and workspace settings stay until you
              delete them or ask us to delete them. Audit events and email delivery logs are kept
              for workspace security and troubleshooting. See the{' '}
              <Link to="/privacy" className="text-link">
                Privacy Policy
              </Link>{' '}
              for the full list.
            </p>

            <h2>Subprocessors</h2>
            <ul>
              <li>Cloudflare: hosting, D1, R2, KV, and platform security.</li>
              <li>Dodo Payments: checkout, one-time and subscription payments, tax, invoicing, and refunds.</li>
              <li>Composio: optional OAuth app connections and delivery to connected apps.</li>
              <li>Resend: optional transactional email fallback for self-hosted deployments.</li>
            </ul>

            <h2>Self-hosting</h2>
            <p>
              Pinloom is MIT open source. Self-hosted deployments run in your own Cloudflare account
              (or local workerd during development) and use your own storage, email, and billing
              configuration. You control retention and access end to end.{' '}
              <Link to="/self-host" className="text-link">
                Read the self-hosting guide
              </Link>
              .
            </p>

            <h2>Reporting a vulnerability</h2>
            <p>
              Please email <a href={`mailto:${site.email}?subject=Security%20report`}>{site.email}</a>{' '}
              with a description and reproduction steps. We do not run a paid bounty program, but we
              will acknowledge reports and keep you updated on fixes. The repository also documents
              the process in{' '}
              <a href={`${site.github}/blob/main/SECURITY.md`}>SECURITY.md</a>.
            </p>

            <h2>DPA and questionnaires</h2>
            <p>
              Enterprise agreements can include a DPA, custom terms, and security questionnaire
              support. Email <a href={`mailto:${site.email}`}>{site.email}</a> and we will work
              through your requirements.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
