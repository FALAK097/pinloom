import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'

const TOOLS_TITLE = 'Free Website QA Tools · Pinloom'
const TOOLS_DESCRIPTION =
  'Free browser-based tools for web studios: a pre-launch website QA checklist, client review brief templates, and self-hosting guides.'

export const Route = createFileRoute('/tools/')({
  head: () =>
    buildHead({
      title: TOOLS_TITLE,
      description: TOOLS_DESCRIPTION,
      path: '/tools',
      jsonLd: graphSchema([
        webPageSchema({ name: TOOLS_TITLE, description: TOOLS_DESCRIPTION, path: '/tools' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Tools', path: '/tools' },
        ]),
      ]),
    }),
  component: ToolsIndexPage,
})

function ToolsIndexPage() {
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
            Free tools
          </p>
          <h1>Check the site before the client does.</h1>
          <p className="legal-updated">Simple, private browser tools. Nothing you type is uploaded.</p>
          <div className="legal-body">
            <h2>Website QA checklist</h2>
            <p>
              Run through links, copy, responsive layout, forms, accessibility, and performance before launch.
              Your progress stays in your browser.
            </p>
            <p>
              <Link to="/tools/website-qa-checklist" className="text-link">
                Open the interactive QA checklist →
              </Link>
            </p>
            <h2>More helpful pages</h2>
            <ul>
              <li>
                <Link to="/blog/$slug" params={{ slug: 'website-qa-checklist' }} className="text-link">
                  Website QA checklist article
                </Link>
              </li>
              <li>
                <Link to="/blog/$slug" params={{ slug: 'client-feedback-guide' }} className="text-link">
                  Complete guide to getting client feedback
                </Link>
              </li>
              <li>
                <Link to="/guides" className="text-link">
                  Install guides for WordPress, Webflow, Shopify, Next.js, and more
                </Link>
              </li>
            </ul>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
