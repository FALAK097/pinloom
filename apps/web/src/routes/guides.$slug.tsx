import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { PLATFORM_RECIPES, recipeForPlatform } from '../lib/install-recipes'
import { breadcrumbSchema, buildHead, graphSchema, howToSchema } from '../lib/seo'

export const Route = createFileRoute('/guides/$slug')({
  loader: ({ params }) => ({ recipe: recipeForPlatform(params.slug) }),
  head: ({ loaderData }) => {
    const recipe = loaderData?.recipe
    if (!recipe) return {}
    const path = `/guides/${recipe.id}`
    const title = `Install Pinloom on ${recipe.label} · Setup Guide`
    const description = `How to add the Pinloom feedback widget to ${recipe.label}: ${recipe.where}. ${recipe.steps[0]}`
    return buildHead({
      title,
      description,
      path,
      jsonLd: graphSchema([
        howToSchema({
          name: `Install Pinloom on ${recipe.label}`,
          description,
          steps: recipe.steps.map((text, index) => ({ name: `Step ${index + 1}`, text })),
        }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Guides', path: '/guides' },
          { name: recipe.label, path },
        ]),
      ]),
    })
  },
  component: GuidePage,
})

function GuidePage() {
  const { slug } = Route.useParams()
  const recipe = recipeForPlatform(slug)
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
            Install guide
          </p>
          <h1>Install Pinloom on {recipe.label}.</h1>
          <p className="legal-updated">Where to paste it: {recipe.where}</p>
          <div className="legal-body">
            <h2>Steps</h2>
            <ol>
              {recipe.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            {recipe.id === 'wordpress' ? (
              <>
                <h2>WordPress plugin</h2>
                <p>
                  Prefer a plugin? Download the Pinloom WordPress plugin, upload it under Plugins → Add New → Upload
                  Plugin, activate it, then paste your project key in Settings → Pinloom.
                </p>
                <p>
                  <a className="btn btn-primary" href="/integrations/wordpress/pinloom-wordpress.zip" download>
                    Download WordPress plugin
                  </a>
                </p>
              </>
            ) : null}
            <h2>Script tag</h2>
            <p>Copy the script tag from your Pinloom project setup screen; it already includes your project key:</p>
            <pre>
              <code>{`<script src="https://pinloom.morrowoodstudio.dev/widget.js" data-pinloom-key="pk_live_..." defer></script>`}</code>
            </pre>
            <h2>Verify the install</h2>
            <p>
              Open the project in Pinloom and click <strong>Check installation</strong>. You can also open the review
              link in a private window and confirm the pin tool appears.
            </p>
            <h2>Other platforms</h2>
            <ul>
              {PLATFORM_RECIPES.filter((item) => item.id !== recipe.id).map((item) => (
                <li key={item.id}>
                  <Link to="/guides/$slug" params={{ slug: item.id }} className="text-link">
                    Install on {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p>
              Need a full walkthrough? Read the <Link to="/blog/$slug" params={{ slug: 'client-feedback-guide' }} className="text-link">client feedback guide</Link>.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
