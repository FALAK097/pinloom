import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import appCss from '../styles.css?url'
import { Logo } from '../components/Brand'
import { Container } from '../components/Container'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#FFFFFF' },
      { name: 'color-scheme', content: 'light' },
      { title: 'Pinloom · Client feedback, pinned to the exact spot' },
      {
        name: 'description',
        content:
          'Open-source client feedback for web studios. Point at the exact element, send a fix-ready note, and close the loop by email, Slack, Google Chat, or your coding agent.',
      },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: 'Pinloom' },
      { property: 'og:title', content: 'Pinloom · Client feedback, pinned to the exact spot' },
      {
        property: 'og:description',
        content:
          'Client feedback for web studios, pinned to the exact spot.',
      },
      { property: 'og:url', content: 'https://pinloom.morrowoodstudio.dev' },
      { property: 'og:image', content: 'https://pinloom.morrowoodstudio.dev/og.png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:title', content: 'Pinloom · Client feedback, pinned to the exact spot' },
      {
        name: 'twitter:description',
        content: 'Client feedback for web studios, pinned to the exact spot.',
      },
      { name: 'twitter:image', content: 'https://pinloom.morrowoodstudio.dev/og.png' },
    ],
    links: [
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'preconnect', href: 'https://github.com' },
      { rel: 'stylesheet', href: appCss },
    ],
  }),
  shellComponent: RootDocument,
  notFoundComponent: NotFound,
})

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

function NotFound() {
  return (
    <main className="not-found">
      <Container size="narrow" className="not-found-inner">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          404 · Lost in the loom
        </p>
        <h1>This page slipped off the pinboard.</h1>
        <p className="not-found-lede">
          The link is broken or the page has moved. Let’s get you back to something solid.
        </p>
        <div className="not-found-actions">
          <Link to="/" className="btn btn-primary">
            Back to Pinloom
          </Link>
          <a href="/signup" className="btn btn-secondary">
            Start free
          </a>
        </div>
        <div className="not-found-logo">
          <Logo />
        </div>
      </Container>
    </main>
  )
}
