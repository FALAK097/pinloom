import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowUpRight } from 'lucide-react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const CHANGELOG_TITLE = 'Changelog · Pinloom'
const CHANGELOG_DESCRIPTION =
  'Product updates for Pinloom: onboarding v2, client sign-off and fix verification, MCP tools, self-hosting, and trust pages.'

export const Route = createFileRoute('/changelog')({
  head: () =>
    buildHead({
      title: CHANGELOG_TITLE,
      description: CHANGELOG_DESCRIPTION,
      path: '/changelog',
      jsonLd: graphSchema([
        webPageSchema({ name: CHANGELOG_TITLE, description: CHANGELOG_DESCRIPTION, path: '/changelog' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Changelog', path: '/changelog' },
        ]),
      ]),
    }),
  component: ChangelogPage,
})

const RELEASES = [
  {
    date: '2 January 2027',
    title: 'Client sign-off and fix verification',
    bullets: [
      'Clients can approve a round or request changes from the private status page, with a stored receipt.',
      'Resolved notes now ask the client to confirm “Looks fixed” or “Still broken”; still-broken notes reopen for the studio.',
      'Studio inbox and project pages show confirmed-fixed, still-broken, and waiting-on-client counts.',
      'New MCP tools: approve_round, request_changes, and get_verification_status.',
    ],
  },
  {
    date: '2 January 2027',
    title: 'Trust and billing clarity',
    bullets: [
      'Added Security & data, Lifetime & fair use, This changelog, Support, and About pages.',
      'Removed the strikethrough “regularly $29” anchor in favor of an honest launch price, locked for life.',
      'Aligned refund wording around the 7-day full refund policy.',
    ],
  },
  {
    date: '2 January 2027',
    title: 'Onboarding v2 and light-only polish',
    bullets: [
      'Four-step onboarding: optional profile questions, studio setup, provisional agent key, plan choice.',
      'Paid-upfront activation with strict workspace gating and automatic first project creation.',
      'Removed dark surfaces from onboarding, code snippets, API key reveal, and setup UI.',
      'Refreshed onboarding walkthrough assets in the repository.',
    ],
  },
  {
    date: '1 January 2027',
    title: 'Pricing, billing, and agent surface',
    bullets: [
      'Cloud Pro is $19 one-time or $5/month with a 7-day full refund.',
      'Remote MCP server, bearer-authenticated REST API, fix packets, and install health checks.',
      'Native curl self-hosting under MIT with every Pro feature unlocked.',
    ],
  },
] as const

function ChangelogPage() {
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
            Product updates
          </p>
          <h1>What shipped on Pinloom.</h1>
          <p className="legal-updated">Updates are also posted in the public roadmap and feedback board.</p>

          <div className="legal-body">
            {RELEASES.map((release) => (
              <section key={release.title}>
                <p className="legal-updated">{release.date}</p>
                <h2>{release.title}</h2>
                <ul>
                  {release.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </section>
            ))}

            <h2>Roadmap and feedback</h2>
            <p>
              Vote on upcoming features or open a request on the{' '}
              <a href={site.community.roadmap} target="_blank" rel="noopener">
                roadmap
              </a>{' '}
              and{' '}
              <a href={site.community.feedback} target="_blank" rel="noopener">
                feedback board
                <ArrowUpRight size={12} aria-hidden="true" />
              </a>
              . For support, visit the{' '}
              <Link to="/support" className="text-link">
                support page
              </Link>
              .
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
