export const site = {
  name: 'Pinloom',
  domain: 'pinloom.morrowoodstudio.dev',
  url: 'https://pinloom.morrowoodstudio.dev',
  title: 'Pinloom — Visual Website Feedback Tool for Studios & AI Agents',
  description:
    'Open-source visual website feedback tool for web studios. Cloud Pro ($19 one-time, 7-day refund) or free MIT self-hosting. Zero client logins; MCP-ready.',
  shortDescription: 'Client feedback, pinned to the exact spot.',
  ogImage: 'https://pinloom.morrowoodstudio.dev/og.png?v=2',
  ogImageAlt:
    'Pinloom open-source visual website feedback tool showing a pinned client note and MCP fix packet',
  locale: 'en_US',
  lastmod: '2026-12-31',
  github: 'https://github.com/FALAK097/pinloom',
  community: {
    feedback: 'https://pinloom.userjot.com/feedback',
    roadmap: 'https://pinloom.userjot.com/roadmap',
    changelog: 'https://pinloom.userjot.com/updates',
    help: 'https://pinloom.userjot.com/help',
  },
  studio: 'https://morrowoodstudio.dev',
  studioName: 'Morrowood Studio',
  email: 'hello@morrowoodstudio.dev',
  license: 'MIT',
  twitter: '@FalakGala097',
} as const

export const STUDIO_AVATAR_COLORS = ['#E54D2E', '#F59E0B', '#12A150', '#0EA5E9', '#141312']

export const navLinks = [
  { label: 'Live demo', href: '/#demo' },
  { label: 'How it works', href: '/#how-it-works' },
  { label: 'AI agents', href: '/agents' },
  { label: 'Self-host', href: '/self-host' },
  { label: 'Pricing', href: '/#pricing' },
] as const
