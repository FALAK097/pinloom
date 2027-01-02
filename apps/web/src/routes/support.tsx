import { Link, createFileRoute } from '@tanstack/react-router'
import { Mail } from 'lucide-react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const SUPPORT_TITLE = 'Support · Pinloom'
const SUPPORT_DESCRIPTION =
  'Get help with Pinloom Cloud, self-hosted installs, billing and refunds, review links, and the MCP server. Plus an honest list of when Pinloom is not the right fit.'

export const Route = createFileRoute('/support')({
  head: () =>
    buildHead({
      title: SUPPORT_TITLE,
      description: SUPPORT_DESCRIPTION,
      path: '/support',
      jsonLd: graphSchema([
        webPageSchema({ name: SUPPORT_TITLE, description: SUPPORT_DESCRIPTION, path: '/support' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Support', path: '/support' },
        ]),
      ]),
    }),
  component: SupportPage,
})

function SupportPage() {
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
            Help
          </p>
          <h1>Support without a ticket maze.</h1>
          <p className="legal-updated">Pinloom is made by a small team. Email is the fastest way to reach us.</p>

          <div className="legal-body">
            <h2>Email support</h2>
            <p>
              <a href={`mailto:${site.email}`}>
                <Mail size={14} aria-hidden="true" /> {site.email}
              </a>
            </p>
            <p>Include your workspace name and, where relevant, the project name, review link, or screenshot. We aim to reply within one business day.</p>
            <ul>
              <li><strong>Billing or refunds:</strong> email with your workspace name or Dodo Payments receipt ID. Refunds are covered by the 7-day full refund policy.</li>
              <li><strong>Install help:</strong> open the project setup screen, use the platform recipes, and run the install check.</li>
              <li><strong>Self-hosting:</strong> use the curl installer and check the <Link to="/self-host" className="text-link">self-hosting guide</Link>; logs live at <code>~/.pinloom/pinloom.log</code>.</li>
              <li><strong>MCP or API:</strong> check <Link to="/agents" className="text-link">the agent guide</Link> and <code>/openapi.json</code>; never send us a live token.</li>
              <li><strong>Service updates:</strong> recent changes are on the <Link to="/changelog" className="text-link">changelog</Link>.</li>
            </ul>

            <h2>When Pinloom is not the right fit</h2>
            <p>Pinloom is deliberately focused on visual website feedback and client sign-off. It may not be the right tool if you need:</p>
            <ul>
              <li>Session replay, heatmaps, or product analytics.</li>
              <li>Full project management, kanban boards, sprints, or billing for client projects.</li>
              <li>PDF, print, or Figma file proofing parity.</li>
              <li>Enterprise SSO/SAML, custom data residency, or a dedicated deployment with a signed SLA. Those are Enterprise conversations, not self-serve.</li>
            </ul>
            <p>
              For teams that want full control, Pinloom is MIT open source and self-hosts free with one curl command. For everyone else, we would rather be honest about fit than sell a plan you will not use.
            </p>

            <h2>Security and privacy</h2>
            <p>
              Read the <Link to="/security" className="text-link">Security &amp; data page</Link>,{' '}
              <Link to="/privacy" className="text-link">Privacy Policy</Link>, and{' '}
              <Link to="/terms" className="text-link">Terms</Link>. Report vulnerabilities to{' '}
              <a href={`mailto:${site.email}?subject=Security%20report`}>{site.email}</a>.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
