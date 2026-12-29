import { type FaqItem } from './faqs'
import { site } from './site'

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'

const ORGANIZATION_ID = `${site.url}/#organization`
const WEBSITE_ID = `${site.url}/#website`
const SOFTWARE_ID = `${site.url}/#software`

export function absoluteUrl(path: string): string {
  const trimmed = path.trim()
  if (!trimmed || trimmed === '/') {
    return `${site.url}/`
  }

  if (/^https?:\/\//i.test(trimmed)) {
    const parsed = new URL(trimmed)
    const normalizedPath = parsed.pathname === '/' ? '/' : parsed.pathname.replace(/\/+$/, '')
    return `${parsed.origin}${normalizedPath}${parsed.search}${parsed.hash}`
  }

  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`
  const match = normalized.match(/^([^?#]*)([?#].*)?$/)
  const pathname = match?.[1] ?? normalized
  const suffix = match?.[2] ?? ''
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '')
  return `${site.url}${cleanPath}${suffix}`
}

export type BuildHeadOptions = {
  title: string
  description: string
  path: string
  robots?: string
  ogType?: 'website' | 'article'
  omitCanonical?: boolean
  jsonLd?: Record<string, unknown>
}

export function buildHead(options: BuildHeadOptions) {
  const url = absoluteUrl(options.path)
  const robots = options.robots ?? DEFAULT_ROBOTS
  const ogType = options.ogType ?? 'website'

  return {
    meta: [
      { title: options.title },
      { name: 'description', content: options.description },
      { name: 'robots', content: robots },
      { property: 'og:type', content: ogType },
      { property: 'og:site_name', content: site.name },
      { property: 'og:locale', content: site.locale },
      { property: 'og:title', content: options.title },
      { property: 'og:description', content: options.description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: site.ogImage },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: site.ogImageAlt },
      { name: 'twitter:card', content: 'summary_large_image' },
      { name: 'twitter:site', content: site.twitter },
      { name: 'twitter:creator', content: site.twitter },
      { name: 'twitter:title', content: options.title },
      { name: 'twitter:description', content: options.description },
      { name: 'twitter:image', content: site.ogImage },
      { name: 'twitter:image:alt', content: site.ogImageAlt },
    ],
    links: options.omitCanonical ? [] : [{ rel: 'canonical', href: url }],
    scripts: options.jsonLd
      ? [
          {
            type: 'application/ld+json',
            children: JSON.stringify(options.jsonLd).replace(/</g, '\\u003c'),
          },
        ]
      : [],
  }
}

export function organizationSchema(): Record<string, unknown> {
  return {
    '@type': 'Organization',
    '@id': ORGANIZATION_ID,
    name: site.studioName,
    url: site.studio,
    email: site.email,
    logo: `${site.url}/logo-mark.svg`,
    sameAs: [site.github, 'https://x.com/FalakGala097'],
  }
}

export function websiteSchema(): Record<string, unknown> {
  return {
    '@type': 'WebSite',
    '@id': WEBSITE_ID,
    name: site.name,
    url: `${site.url}/`,
    publisher: { '@id': ORGANIZATION_ID },
    inLanguage: 'en-US',
  }
}

export function softwareApplicationSchema(): Record<string, unknown> {
  return {
    '@type': 'SoftwareApplication',
    '@id': SOFTWARE_ID,
    name: site.name,
    applicationCategory: 'DeveloperApplication',
    applicationSubCategory: 'Visual Website Feedback & Client Review Software',
    operatingSystem: 'Web, Cross-Platform',
    url: `${site.url}/`,
    description: site.description,
    image: site.ogImage,
    screenshot: site.ogImage,
    isAccessibleForFree: true,
    license: 'https://opensource.org/license/mit',
    codeRepository: site.github,
    featureList: [
      'Zero-login client review links',
      '15.2 KB gzipped Shadow DOM script tag',
      'CSS selector and element HTML capture',
      'Automatic page screenshots on Pro',
      'Slack, email, and Google Chat round summaries',
      'Composio integrations for Linear, GitHub, Jira, Notion, and Gmail',
      'Structured Markdown fix packets on every plan',
      'Remote Streamable HTTP MCP server for AI coding agents',
      'Shared studio inbox and live client status links',
      'MIT open source and self-hostable on Cloudflare',
    ],
    offers: [
      {
        '@type': 'Offer',
        name: 'Free',
        price: '0',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: `${site.url}/signup`,
        description:
          '1 active site, 20 notes per month, 1 integration, unlimited client reviewers, and Markdown fix packets.',
      },
      {
        '@type': 'Offer',
        name: 'Pro Monthly',
        price: '10',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: `${site.url}/signup?plan=pro&interval=monthly`,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: '10',
          priceCurrency: 'USD',
          unitText: 'MONTH',
        },
        description:
          'Unlimited sites, notes, screenshots, team members, Composio integrations, and remote MCP server access.',
      },
      {
        '@type': 'Offer',
        name: 'Pro Annual',
        price: '70',
        priceCurrency: 'USD',
        availability: 'https://schema.org/InStock',
        url: `${site.url}/signup?plan=pro&interval=annual`,
        priceSpecification: {
          '@type': 'UnitPriceSpecification',
          price: '70',
          priceCurrency: 'USD',
          unitText: 'YEAR',
        },
        description:
          'Annual Pro plan for studios at $70 per year with unlimited sites, notes, screenshots, team members, and remote MCP access.',
      },
    ],
    author: { '@id': ORGANIZATION_ID },
    publisher: { '@id': ORGANIZATION_ID },
  }
}

export function faqPageSchema(items: readonly FaqItem[], pageUrl: string): Record<string, unknown> {
  return {
    '@type': 'FAQPage',
    '@id': `${absoluteUrl(pageUrl)}#faq`,
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }
}

export function breadcrumbSchema(
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function howToSchema(options: {
  name: string
  description: string
  steps: Array<{ name: string; text: string }>
}): Record<string, unknown> {
  return {
    '@type': 'HowTo',
    name: options.name,
    description: options.description,
    step: options.steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.name,
      text: step.text,
    })),
  }
}

export function itemListSchema(
  name: string,
  items: Array<{ name: string; path: string; description?: string }>,
): Record<string, unknown> {
  return {
    '@type': 'ItemList',
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      url: absoluteUrl(item.path),
      ...(item.description ? { description: item.description } : {}),
    })),
  }
}

export function webPageSchema(options: {
  type?: 'WebPage' | 'CollectionPage' | 'TechArticle'
  name: string
  description: string
  path: string
  dateModified?: string
  about?: unknown[]
}): Record<string, unknown> {
  const url = absoluteUrl(options.path)
  return {
    '@type': options.type ?? 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: options.name,
    description: options.description,
    isPartOf: { '@id': WEBSITE_ID },
    publisher: { '@id': ORGANIZATION_ID },
    dateModified: options.dateModified ?? site.lastmod,
    inLanguage: 'en-US',
    ...(options.about ? { about: options.about } : {}),
  }
}

export function graphSchema(nodes: Record<string, unknown>[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@graph': nodes,
  }
}
