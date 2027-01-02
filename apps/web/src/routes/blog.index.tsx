import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { blogPosts } from '../lib/blog'
import { breadcrumbSchema, buildHead, graphSchema, itemListSchema, webPageSchema } from '../lib/seo'

const BLOG_TITLE = 'Pinloom Blog · Client Feedback & Website QA Guides'
const BLOG_DESCRIPTION =
  'Practical guides for web studios: collecting client feedback, running website QA, and switching from tools like BugHerd and Marker.io.'

export const Route = createFileRoute('/blog/')({
  head: () =>
    buildHead({
      title: BLOG_TITLE,
      description: BLOG_DESCRIPTION,
      path: '/blog',
      jsonLd: graphSchema([
        webPageSchema({ type: 'CollectionPage', name: BLOG_TITLE, description: BLOG_DESCRIPTION, path: '/blog' }),
        itemListSchema(
          'Pinloom blog articles',
          blogPosts.map((post) => ({
            name: post.title,
            path: `/blog/${post.slug}`,
            description: post.description,
          })),
        ),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]),
      ]),
    }),
  component: BlogIndexPage,
})

function BlogIndexPage() {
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
            Guides for web studios
          </p>
          <h1>Client feedback, without the chaos.</h1>
          <p className="legal-updated">Practical playbooks for collecting, fixing, and signing off website feedback.</p>
          <div className="legal-body">
            {blogPosts.map((post) => (
              <article key={post.slug} style={{ paddingBottom: '28px', marginBottom: '28px', borderBottom: '1px solid var(--border-subtle, #EFECE9)' }}>
                <p className="legal-updated">
                  {post.published} · {post.readingTime}
                </p>
                <h2>
                  <Link to="/blog/$slug" params={{ slug: post.slug }} className="text-link">
                    {post.title}
                  </Link>
                </h2>
                <p>{post.description}</p>
                <p>
                  <Link to="/blog/$slug" params={{ slug: post.slug }} className="text-link">
                    Read the guide →
                  </Link>
                </p>
              </article>
            ))}
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
