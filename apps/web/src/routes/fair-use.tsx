import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const FAIR_USE_TITLE = 'Lifetime Access & Fair Use · Pinloom'
const FAIR_USE_DESCRIPTION =
  'What Pinloom lifetime access includes, how fair-use guardrails work, what happens when a monthly plan cancels or refunds, and how free self-hosting fits in.'

export const Route = createFileRoute('/fair-use')({
  head: () =>
    buildHead({
      title: FAIR_USE_TITLE,
      description: FAIR_USE_DESCRIPTION,
      path: '/fair-use',
      jsonLd: graphSchema([
        webPageSchema({ name: FAIR_USE_TITLE, description: FAIR_USE_DESCRIPTION, path: '/fair-use' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Lifetime & fair use', path: '/fair-use' },
        ]),
      ]),
    }),
  component: FairUsePage,
})

function FairUsePage() {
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
            Billing · plain English
          </p>
          <h1>Lifetime access, fair use, no surprises.</h1>
          <p className="legal-updated">Last updated: 2 January 2027</p>

          <div className="legal-body">
            <h2>What “lifetime” means</h2>
            <p>
              The $19 one-time plan is a launch price locked for life. “Lifetime” means the lifetime
              of the Pinloom Cloud product, not your lifetime or a fixed number of years. It
              includes all Pro updates while Pinloom Cloud operates, has no renewal, and has no
              per-seat fees.
            </p>
            <p>
              If we ever discontinue Pinloom Cloud, we will give reasonable advance notice and
              publish a path to export your data and continue with the MIT-licensed self-hosted
              codebase. You can also self-host at any time for $0 under MIT.
            </p>

            <h2>What is included</h2>
            <ul>
              <li>Unlimited projects and client review links for normal studio client-review use.</li>
              <li>Unlimited notes, screenshots, client reviewers, and team members.</li>
              <li>Email, Slack, and Google Chat delivery, Composio app connections, fix packets, MCP, and the REST API.</li>
              <li>Badge removal and all Pro features on the same plan.</li>
            </ul>

            <h2>Fair-use guardrails</h2>
            <p>
              Unlimited is meant for real client reviews, not for reselling raw storage or running
              automated abuse. We may throttle, ask you to move to Enterprise, or suspend accounts
              that:
            </p>
            <ul>
              <li>Use Pinloom to store or serve unrelated bulk files, malware, or spam.</li>
              <li>Create large numbers of inactive sites solely to park content or bypass limits.</li>
              <li>Attempt to scrape, overload, or bypass access controls on the service.</li>
              <li>Resell Pinloom Cloud access as a competing hosted service.</li>
            </ul>
            <p>
              We will contact you before taking action where practical, and you can always self-host
              the same code under MIT.
            </p>

            <h2>Monthly plans, cancellation, and refunds</h2>
            <ul>
              <li>The $5/month plan renews monthly until cancelled and can be cancelled anytime from the billing portal.</li>
              <li>Access continues through the current billing period after cancellation.</li>
              <li>Every Cloud payment is covered by the 7-day full refund policy from the payment date.</li>
              <li>When a payment is refunded, the workspace is marked refunded and Cloud access is locked. Your project data stays stored; email us if you need help recovering it or moving to self-hosted.</li>
            </ul>

            <h2>Questions</h2>
            <p>
              Read the full{' '}
              <Link to="/refund-policy" className="text-link">
                Refund Policy
              </Link>{' '}
              and{' '}
              <Link to="/terms" className="text-link">
                Terms
              </Link>
              , or email <a href={`mailto:${site.email}`}>{site.email}</a>.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
