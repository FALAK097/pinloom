import { Link, createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { getBlogPost } from '../lib/blog'
import { absoluteUrl, breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'

export const Route = createFileRoute('/blog/$slug')({
  loader: ({ params }) => {
    const post = getBlogPost(params.slug)
    if (!post) throw new Error('Post not found')
    return { post }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const { post } = loaderData
    const path = `/blog/${post.slug}`
    return buildHead({
      title: `${post.title} · Pinloom`,
      description: post.description,
      path,
      ogType: 'article',
      jsonLd: graphSchema([
        {
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.description,
          datePublished: post.published,
          mainEntityOfPage: absoluteUrl(path),
          author: { '@type': 'Organization', name: 'Pinloom' },
        },
        webPageSchema({ name: post.title, description: post.description, path }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path },
        ]),
      ]),
    })
  },
  component: BlogPostPage,
})

function BlogPostPage() {
  const { slug } = Route.useParams()
  const post = getBlogPost(slug)
  if (!post) {
    return (
      <div className="subpage">
        <SiteHeader />
        <main id="main-content">
          <Container size="narrow" className="legal-page">
            <h1>Post not found</h1>
            <p>
              <Link to="/blog" className="text-link">
                Back to the blog
              </Link>
            </p>
          </Container>
        </main>
        <SiteFooter />
      </div>
    )
  }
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
            Pinloom blog
          </p>
          <h1>{post.title}</h1>
          <p className="legal-updated">
            {post.published} · {post.readingTime}
          </p>
          <div className="legal-body">
            {post.sections.map((section) => (
              <section key={section.heading}>
                <h2>{section.heading}</h2>
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.bullets ? (
                  <ul>
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ))}
            <p>
              Try Pinloom on your next review:{' '}
              <Link to="/signup" className="text-link">
                create an account
              </Link>{' '}
              or{' '}
              <Link to="/self-host" className="text-link">
                self-host free under MIT
              </Link>
              . More guides: <Link to="/tools" className="text-link">free tools</Link> and{' '}
              <Link to="/blog" className="text-link">the blog</Link>.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
