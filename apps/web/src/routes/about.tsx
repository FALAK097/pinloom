import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const ABOUT_TITLE = 'About Pinloom · Built by Morrowood Studio'
const ABOUT_DESCRIPTION =
  'Why Pinloom exists, what we are building for web studios, and why the core is open source under MIT.'

export const Route = createFileRoute('/about')({
  head: () =>
    buildHead({
      title: ABOUT_TITLE,
      description: ABOUT_DESCRIPTION,
      path: '/about',
      jsonLd: graphSchema([
        webPageSchema({ name: ABOUT_TITLE, description: ABOUT_DESCRIPTION, path: '/about' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]),
      ]),
    }),
  component: AboutPage,
})

function AboutPage() {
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
            About
          </p>
          <h1>Built for the messy middle of client reviews.</h1>
          <p className="legal-updated">Pinloom is an independent product from {site.studioName}.</p>

          <div className="legal-body">
            <h2>Why Pinloom exists</h2>
            <p>
              Client feedback usually arrives as a mix of screenshots, timestamped emails, and
              “can you move that button?” messages. By the time a studio turns those into a task
              list, the context is gone. Pinloom pins the note to the exact element on the live site,
              keeps the conversation with the note, and gives the studio a clean fix packet for the
              person or AI agent doing the work.
            </p>
            <p>
              We built it inside our own web studio work at {site.studioName}, then made the core
              open source so studios can self-host it and AI agents can operate it through MCP and
              the REST API.
            </p>

            <h2>What we believe</h2>
            <ul>
              <li>
                <strong>Clients should not need accounts.</strong> A private link and a name are
                enough to leave useful feedback.
              </li>
              <li>
                <strong>Context belongs with the note.</strong> Page, selector, viewport, browser,
                screenshot, and conversation stay attached.
              </li>
              <li>
                <strong>Pricing should be honest.</strong> $19 one-time or $5/month, a real 7-day
                refund policy, and a free MIT self-host path. No fake countdowns.
              </li>
              <li>
                <strong>Agent-first is not a bolt-on.</strong> Everything the dashboard can do is
                available to a workspace-scoped token.
              </li>
            </ul>

            <h2>Open source, but sustainable</h2>
            <p>
              The code lives on <a href={site.github}>GitHub</a> under the MIT license. Pinloom
              Cloud is the managed version for studios that want zero setup, automatic delivery, and
              backups; self-hosting stays free forever. If Cloud is not a fit, take the code and run
              it yourself.
            </p>

            <h2>Get in touch</h2>
            <p>
              Questions, feedback, or a bug? Email{' '}
              <a href={`mailto:${site.email}`}>{site.email}</a> or visit the{' '}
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
