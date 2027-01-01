import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const TERMS_TITLE = 'Terms of Service · Pinloom Cloud & 7-Day Refunds'
const TERMS_DESCRIPTION =
  'Plain-English terms for Pinloom Cloud Pro and Enterprise billing through Dodo Payments, our 7-day refund policy, and the MIT open-source license.'

export const Route = createFileRoute('/terms')({
  head: () =>
    buildHead({
      title: TERMS_TITLE,
      description: TERMS_DESCRIPTION,
      path: '/terms',
      jsonLd: graphSchema([
        webPageSchema({
          name: TERMS_TITLE,
          description: TERMS_DESCRIPTION,
          path: '/terms',
        }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Terms', path: '/terms' },
        ]),
      ]),
    }),
  component: TermsPage,
})

function TermsPage() {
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
            Legal · plain English
          </p>
          <h1>Terms that fit on one page.</h1>
          <p className="legal-updated">Last updated: 1 January 2027</p>

          <div className="legal-body">
            <h2>Open-source code &amp; free self-hosting</h2>
            <p>
              The Pinloom repository is licensed under the MIT License. You may use, modify, and
              self-host it for free under that license, including all Pro features when{' '}
              <code>SELF_HOSTED=true</code>. The code is provided “as is,” without warranties.
              Self-hosted deployments are operated by you, not by {site.studioName}. See our{' '}
              <Link to="/self-host" className="text-link">
                self-hosting guide
              </Link>
              .
            </p>

            <h2>Pinloom Cloud</h2>
            <p>
              Pinloom Cloud is the managed version of the product. By creating a subscription you
              agree to use it for lawful client-review work, keep your account credentials and OTP
              codes secure, and respect your account terms. You retain ownership of your content and
              grant us the limited permission needed to host, process, and deliver it.
            </p>

            <h2>Plans, billing and cancellation</h2>
            <ul>
              <li>
                <strong>Pro:</strong> $19 one-time (USD, regularly $29) for lifetime Cloud access, or
                $5/month (USD, regularly $10) billed monthly. Includes unlimited sites, notes,
                screenshots, team members, Composio apps, badge removal, and MCP. The one-time plan
                has no renewals; monthly plans renew each month until cancelled and can be cancelled
                anytime from the billing portal.
              </li>
              <li>
                <strong>Enterprise:</strong> Custom contract pricing for dedicated deployments,
                custom invoicing, SLAs, and security review assistance.
              </li>
              <li>
                Pinloom Cloud does not offer a free tier. If you want to use Pinloom for free, you
                are welcome to self-host the MIT-licensed codebase with one curl command or on your own Cloudflare account.
              </li>
              <li>
                Prices are in USD. Dodo Payments is the merchant of record and calculates taxes and
                local currency at checkout. Pro is available as a single one-time payment or a
                monthly subscription until cancelled.
              </li>
            </ul>

            <h2>7-day refund policy</h2>
            <p>
              Every Pinloom Cloud payment is eligible for a full refund within{' '}
              <strong>7 calendar days</strong> of the payment date. Email{' '}
              <a href={`mailto:${site.email}?subject=Pinloom%20refund%20request`}>{site.email}</a>{' '}
              with your workspace name or receipt ID. Approved refunds are processed via Dodo
              Payments back to your original payment method. See the full{' '}
              <Link to="/refund-policy" className="text-link">
                Refund Policy
              </Link>
              .
            </p>

            <h2>Acceptable use</h2>
            <p>
              Do not use Pinloom to send spam, malware, unlawful content, or feedback you have no
              right to collect. Do not attempt to bypass access controls, probe other studios’ data,
              or overload the ingest service. We may suspend accounts that put the service or its
              users at risk.
            </p>

            <h2>Availability and changes</h2>
            <p>
              The hosted service is provided on a best-effort basis. Features may change, and we aim
              to give reasonable notice before any material change to a paid plan.
            </p>

            <h2>Liability</h2>
            <p>
              To the maximum extent permitted by law, {site.studioName} is not liable for indirect
              or consequential loss, or for loss of profits, revenue, or data. Our total liability
              for a paid plan is limited to the amount you paid us in the twelve months before the
              claim. Nothing here limits rights that cannot be limited by law.
            </p>

            <h2>Contact</h2>
            <p>
              Questions about these terms: <a href={`mailto:${site.email}`}>{site.email}</a>. This
              document is a clear starting point, not legal advice; have counsel review it before
              commercial launch in your jurisdiction.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
