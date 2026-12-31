import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import type { ReactNode } from 'react'

import { NotFoundPage, RouteErrorPage } from '../components/ErrorPages'
import { site } from '../lib/site'
import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { name: 'theme-color', content: '#FFFFFF' },
      { name: 'color-scheme', content: 'light' },
      { name: 'application-name', content: site.name },
      { name: 'author', content: site.studioName },
      { title: site.title },
      { name: 'description', content: site.description },
      { property: 'og:type', content: 'website' },
      { property: 'og:site_name', content: site.name },
      { property: 'og:locale', content: site.locale },
      { property: 'og:title', content: site.title },
      { property: 'og:description', content: site.description },
      { property: 'og:url', content: `${site.url}/` },
      { property: 'og:image', content: site.ogImage },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: site.ogImageAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:site', content: site.twitter },
      { name: 'twitter:creator', content: site.twitter },
      { name: 'twitter:title', content: site.title },
      { name: 'twitter:description', content: site.description },
      { name: 'twitter:image', content: site.ogImage },
      { name: 'twitter:image:alt', content: site.ogImageAlt },
    ],
    links: [
      { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
      { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/favicon-32x32.png' },
      { rel: 'icon', type: 'image/png', sizes: '16x16', href: '/favicon-16x16.png' },
      { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: '/site.webmanifest' },
      { rel: 'alternate', type: 'text/markdown', title: 'Pinloom LLMs Index', href: '/llms.txt' },
      {
        rel: 'alternate',
        type: 'text/markdown',
        title: 'Pinloom Full Documentation for AI Agents',
        href: '/llms-full.txt',
      },
      { rel: 'alternate', type: 'text/markdown', title: 'Pinloom Agent Skill', href: '/SKILL.md' },
      {
        rel: 'alternate',
        type: 'text/markdown',
        title: 'Pinloom Agent Instructions',
        href: '/agent-instructions.md',
      },
      { rel: 'alternate', type: 'application/json', title: 'Pinloom OpenAPI Spec', href: '/openapi.json' },
      { rel: 'alternate', type: 'application/json', title: 'Pinloom Agent API Catalog', href: '/api/agent' },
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
        <script
          type="module"
          async
          src="https://cdn.userjot.com/sdk/v3/uj.js"
          data-project="cmybcwg5601uq0ksov8y54onr"
        />
      </body>
    </html>
  )
}
