import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { PLATFORM_RECIPES } from '../lib/install-recipes'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'

const TITLE = 'Install Pinloom on Any Site · Platform Guides'
const DESCRIPTION =
  'Step-by-step Pinloom widget install guides for WordPress, Webflow, Framer, Shopify, Squarespace, Wix, Next.js, and custom HTML.'

export const Route = createFileRoute('/guides/')({
  head: () =>
    buildHead({
      title: TITLE,
      description: DESCRIPTION,
      path: '/guides',
      jsonLd: graphSchema([
        webPageSchema({ name: TITLE, description: DESCRIPTION, path: '/guides' }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Guides', path: '/guides' },
        ]),
      ]),
    }),
  component: GuidesIndexPage,
})

function GuidesIndexPage() {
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
            Install guides
          </p>
          <h1>Add Pinloom to any site.</h1>
          <p className="legal-updated">One script tag. Pick your platform and follow the steps.</p>
          <div className="legal-body">
            <ul>
              {PLATFORM_RECIPES.map((recipe) => (
                <li key={recipe.id}>
                  <Link to="/guides/$slug" params={{ slug: recipe.id }} className="text-link">
                    Install on {recipe.label}
                  </Link>{' '}
                  — {recipe.where}
                </li>
              ))}
            </ul>
            <p>
              After installing, create a project in Pinloom, copy your script tag, and share a private review link
              with your client. The project setup screen includes an install check that tells you whether the
              widget was detected.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
