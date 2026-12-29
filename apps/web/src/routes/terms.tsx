import { createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const TERMS_TITLE = 'Terms of Service · Pinloom Cloud & MIT License'
const TERMS_DESCRIPTION =
  'Plain-English terms for Pinloom Cloud subscriptions, Free and Pro billing through Dodo Payments, acceptable use, and the MIT open-source license.'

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
      <SiteHeader />
      <main>
        <Container size="narrow" className="legal-page">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Legal · plain English
          </p>
          <h1>Terms that fit on one page.</h1>
          <p className="legal-updated">Last updated: 29 December 2026</p>

          <div className="legal-body">
            <h2>Open-source code</h2>
            <p>
              The Pinloom repository is licensed under the MIT License. You may use, modify and
              self-host it under that license. The code is provided “as is,” without warranties.
              Self-hosted deployments are operated by you, not by {site.studioName}.
            </p>

            <h2>Pinloom Cloud</h2>
            <p>
              Pinloom Cloud is the managed version of the product. By creating a subscription you
              agree to use it for lawful client-review work, keep your account credentials secure,
              and respect the limits of your plan. You retain ownership of your content and grant
              us the limited permission needed to host, process and deliver it.
            </p>

            <h2>Plans, billing and cancellation</h2>
            <ul>
              <li>Free: $0, one active site, about 20 notes a month, one integration, and a Pinloom badge.</li>
              <li>Pro: $10 per month, or $70 per year.</li>
              <li>
                Prices are in USD. Dodo Payments is the merchant of record and calculates taxes
                and local currency at checkout. Subscriptions renew until cancelled. Cancel from
                the customer portal; access continues to the end of the paid period.
              </li>
            </ul>

            <h2>Acceptable use</h2>
            <p>
              Do not use Pinloom to send spam, malware, unlawful content, or feedback you have no
              right to collect. Do not attempt to bypass plan limits, probe other studios’ data,
              or overload the ingest service. We may suspend accounts that put the service or its
              users at risk.
            </p>

            <h2>Availability and changes</h2>
            <p>
              The hosted service is provided on a best-effort basis while in beta. Features may
              change, and we may introduce or adjust usage limits with notice on this page or by
              email. We aim to give reasonable notice before any material change to a paid plan.
            </p>

            <h2>Liability</h2>
            <p>
              To the maximum extent permitted by law, {site.studioName} is not liable for indirect
              or consequential loss, or for loss of profits, revenue or data. Our total liability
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
