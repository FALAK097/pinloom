import { createFileRoute } from '@tanstack/react-router'

import { AskAiSection } from '../components/AskAiSection'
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
import { HOME_FAQS } from '../lib/faqs'
import {
  absoluteUrl,
  buildHead,
  faqPageSchema,
  graphSchema,
  howToSchema,
  organizationSchema,
  softwareApplicationSchema,
  websiteSchema,
} from '../lib/seo'
import { site } from '../lib/site'

export const Route = createFileRoute('/')({
  head: () =>
    buildHead({
      title: site.title,
      description: site.description,
      path: '/',
      jsonLd: graphSchema([
        organizationSchema(),
        websiteSchema(),
        softwareApplicationSchema(),
        howToSchema({
          name: 'How to collect visual client feedback with Pinloom',
          description:
            'Set up live website client feedback in under two minutes with one deferred script tag and a private review link.',
          steps: [
            {
              name: 'Add one script tag',
              text: 'Paste the 15.2 KB deferred Pinloom Shadow DOM script tag onto your staging or live website with your public project key.',
            },
            {
              name: 'Share a private review link',
              text: 'Send your client a private review link. They open the real site without creating an account and pin notes directly on elements.',
            },
            {
              name: 'Fix and resolve from one inbox',
              text: 'Receive one tidy summary in email, Slack, or Google Chat, hand structured fix packets or MCP notes to your coding agent, and resolve notes live.',
            },
          ],
        }),
        faqPageSchema(HOME_FAQS, absoluteUrl('/')),
      ]),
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
        <AskAiSection />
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
