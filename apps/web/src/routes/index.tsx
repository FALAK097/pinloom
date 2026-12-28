import { createFileRoute } from '@tanstack/react-router'

import { Hero } from '../components/Hero'
import { InteractiveDemo } from '../components/InteractiveDemo'
import {
  AgentSection,
  ComparisonSection,
  FaqSection,
  FeatureBento,
  FinalCta,
  HowItWorksSection,
  IntegrationsSection,
  PerformanceSection,
  ProblemSection,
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
      description: 'One active site, about 20 feedback items a month, one integration.',
    },
    {
      '@type': 'Offer',
      name: 'Studio',
      price: '19',
      priceCurrency: 'USD',
      description: 'Five active sites, unlimited feedback, white-label, email + Slack + Google Chat.',
    },
    {
      '@type': 'Offer',
      name: 'Agency',
      price: '49',
      priceCurrency: 'USD',
      description: 'Unlimited sites, team members, MCP and agent handoff, priority support.',
    },
  ],
}

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: site.title },
      { name: 'description', content: site.description },
      { property: 'og:title', content: 'Pinloom — Point. Pin. Ship.' },
      {
        property: 'og:description',
        content: 'The open-source review layer for client websites. Point. Pin. Ship.',
      },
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
      <main id="main-content">
        <Hero />
        <ProblemSection />
        <InteractiveDemo />
        <HowItWorksSection />
        <FeatureBento />
        <AgentSection />
        <PerformanceSection />
        <IntegrationsSection />
        <ComparisonSection />
        <PricingSection />
        <FaqSection />
        <FinalCta />
      </main>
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
            success: 'Payment received. Dodo is confirming your subscription — we will email your workspace link shortly.',
            cancelled: 'Checkout cancelled. No charge was made.'
          };
          const message = messages[state];
          if (!message) return;
          const el = document.createElement('div');
          el.setAttribute('role', 'status');
          el.style.cssText = 'position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:130;max-width:min(92vw,560px);padding:12px 16px;border:1.5px solid #14151A;border-radius:14px;background:#FFFDF8;box-shadow:4px 4px 0 #FF5A36;font:600 14px/1.4 system-ui,sans-serif;color:#14151A;text-align:center';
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
