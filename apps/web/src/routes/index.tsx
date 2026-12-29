import { createFileRoute } from '@tanstack/react-router'

import { LandingContainer } from '../components/Container'
import { Hero } from '../components/Hero'
import { InteractiveDemo } from '../components/InteractiveDemo'
import {
  FaqSection,
  FinalCta,
  HowItWorksSection,
  ProblemSection,
  SixWaysSection,
  StackShowcaseBand,
  WorkflowSplitsSection,
} from '../components/LandingSections'
import { PricingSection } from '../components/PricingSection'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { site } from '../lib/site'

const structuredData = {
  '@context': 'https://schema.org',
  '@type': 'SoftwareApplication',
  name: 'Pinloom',
  applicationCategory: 'BusinessApplication',
  operatingSystem: 'Web',
  url: site.url,
  description: site.description,
  license: 'https://opensource.org/license/mit',
  sameAs: [site.github],
  publisher: {
    '@type': 'Organization',
    name: 'Morrowood Studio',
    url: site.studio,
  },
  offers: [
    {
      '@type': 'Offer',
      name: 'Free',
      price: '0',
      priceCurrency: 'USD',
      description: 'One active site, about 20 notes a month, one integration.',
    },
    {
      '@type': 'Offer',
      name: 'Pro',
      price: '10',
      priceCurrency: 'USD',
      description:
        'Unlimited sites and notes, screenshots, every integration, team members, and AI agent access. $70 a year.',
    },
  ],
}

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: site.title },
      { name: 'description', content: site.description },
      { property: 'og:title', content: 'Pinloom · Client feedback, pinned to the spot' },
      { property: 'og:description', content: site.shortDescription },
      { property: 'og:url', content: site.url },
    ],
    links: [{ rel: 'canonical', href: site.url }],
    scripts: [
      {
        type: 'application/ld+json',
        children: JSON.stringify(structuredData),
      },
    ],
  }),
  component: HomePage,
})

function HomePage() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <LandingContainer id="main-content">
        <Hero />
        <StackShowcaseBand />
        <InteractiveDemo />
        <ProblemSection />
        <HowItWorksSection />
        <SixWaysSection />
        <WorkflowSplitsSection />
        <PricingSection />
        <FaqSection />
        <FinalCta />
      </LandingContainer>
      <SiteFooter />
      <CheckoutReturnNotice />
    </>
  )
}

function CheckoutReturnNotice() {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `(() => {
          const params = new URLSearchParams(window.location.search);
          const state = params.get('checkout');
          if (!state) return;
          const messages = {
            success: 'Payment received. Dodo is confirming your subscription. We will email your workspace link shortly.',
            cancelled: 'Checkout cancelled. No charge was made.'
          };
          const message = messages[state];
          if (!message) return;
          const el = document.createElement('div');
          el.setAttribute('role', 'status');
          el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:130;max-width:min(92vw,560px);padding:12px 16px;border:1px solid #E5E2DF;border-radius:12px;background:#FFFFFF;box-shadow:0 12px 32px rgba(20,19,18,.14);font:500 14px/1.4 system-ui,sans-serif;color:#141312;text-align:center';
          el.textContent = message;
          document.body.appendChild(el);
          window.setTimeout(() => el.remove(), 9000);
          params.delete('checkout');
          const next = window.location.pathname + (params.toString() ? '?' + params.toString() : '') + window.location.hash;
          window.history.replaceState({}, '', next);
        })();`,
      }}
    />
  )
}
