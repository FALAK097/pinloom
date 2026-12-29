import {
  HeadContent,
  Link,
  Scripts,
  createRootRoute,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'

import appCss from '../styles.css?url'
import { Logo } from '../components/Brand'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#F7F3EB' },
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
    <main className="wrap flex min-h-[70vh] flex-col items-start justify-center py-24">
      <p className="eyebrow">404 · Lost in the loom</p>
      <h1 className="mt-6 max-w-3xl font-display text-5xl font-bold leading-[0.95] tracking-[-0.05em] text-ink md:text-7xl">
        This page slipped off the pinboard.
      </h1>
      <p className="mt-5 max-w-md text-lg text-ink-soft">
        The link is broken or the page has moved. Let’s get you back to something solid.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link to="/" className="btn btn-primary">
          Back to Pinloom
        </Link>
        <a href="/signup" className="btn btn-secondary">
          Start free
        </a>
      </div>
      <div className="mt-16">
        <Logo />
      </div>
    </main>
  )
}
