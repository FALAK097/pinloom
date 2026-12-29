import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { NotFoundPage, RouteErrorPage } from '../components/ErrorPages'
import appCss from '../styles.css?url'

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
        content: 'Client feedback for web studios, pinned to the exact spot.',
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
  notFoundComponent: NotFoundPage,
  errorComponent: RouteErrorPage,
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
