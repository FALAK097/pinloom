import { createFileRoute } from '@tanstack/react-router'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { breadcrumbSchema, buildHead, graphSchema, webPageSchema } from '../lib/seo'
import { site } from '../lib/site'

const PRIVACY_TITLE = 'Privacy Policy · Pinloom Website Feedback Tool'
const PRIVACY_DESCRIPTION =
  'Read how Pinloom handles website feedback notes, reviewer metadata, Cloudflare storage, Dodo Payments billing, and Composio app integrations.'

export const Route = createFileRoute('/privacy')({
  head: () =>
    buildHead({
      title: PRIVACY_TITLE,
      description: PRIVACY_DESCRIPTION,
      path: '/privacy',
      jsonLd: graphSchema([
        webPageSchema({
          name: PRIVACY_TITLE,
          description: PRIVACY_DESCRIPTION,
          path: '/privacy',
        }),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Privacy', path: '/privacy' },
        ]),
      ]),
    }),
  component: PrivacyPage,
})

function PrivacyPage() {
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
            Legal · plain English
          </p>
          <h1>Privacy, without the fog.</h1>
          <p className="legal-updated">Last updated: 30 December 2026</p>

          <div className="legal-body">
            <h2>The short version</h2>
            <p>
              Pinloom is an open-source client feedback tool built by {site.studioName}. This page
              covers the Pinloom website at {site.domain} and the hosted Pinloom Cloud service.
              Self-hosted deployments are run by whoever hosts them, under their own policies.
            </p>

            <h2>What we collect on this website</h2>
            <ul>
              <li>
                Standard server logs from Cloudflare (IP address, user agent, requested URL, time)
                for security and abuse prevention.
              </li>
              <li>
                No advertising cookies, no cross-site trackers, and no session replay on this
                marketing site.
              </li>
              <li>
                The interactive demo runs entirely in your browser. Notes you type there are not
                sent to our servers.
              </li>
            </ul>

            <h2>What Pinloom Cloud processes for studios</h2>
            <ul>
              <li>
                <strong>Feedback data:</strong> the note text, the reviewer name or email you
                provide, page URL, viewport, browser, element selector, element text, and any
                optional screenshot when that feature is enabled.
              </li>
              <li>
                <strong>Account data:</strong> studio member names, emails, hashed passwords,
                Google OAuth profile identifiers (when using Continue with Google), hashed one-time
                verification codes (OTPs), and email delivery logs used for security and onboarding.
              </li>
              <li>
                <strong>Billing data:</strong> subscription and tax details are handled by Dodo
                Payments as merchant of record. Pinloom does not store full card numbers.
              </li>
              <li>
                <strong>Integrations:</strong> connected-app references, webhook URLs you add, and
                delivery receipts. OAuth tokens for Composio-connected apps are stored by Composio,
                not by Pinloom.
              </li>
            </ul>

            <h2>What the widget never collects</h2>
            <p>
              The widget is designed not to read or transmit form input values, passwords, payment
              fields, cookies, local storage, or keystrokes. When a studio enables page screenshots
              on a Pro review link, the reviewer’s screenshot checkbox starts checked (reviewers can
              uncheck it before pinning), and pinning a note captures and uploads the screenshot
              before the round is sent. The draft tray indicates an attached screenshot with a label
              rather than an image preview. Screenshot capture excludes Pinloom’s own widget
              elements, <code>noscript</code> tags, and script tags marked{' '}
              <code>data-pinloom-capture</code>; custom selector exclusion rules are not currently
              configurable.
            </p>

            <h2>How we use it</h2>
            <p>
              To provide the review loop, deliver notifications to the studio’s chosen channels,
              prevent abuse, debug failures, and meet legal obligations. We do not sell personal
              data, and we do not use client feedback to train public models.
            </p>

            <h2>Subprocessors</h2>
            <ul>
              <li>Cloudflare: hosting, database (D1), object storage (R2), KV, abuse protection, and transactional/onboarding email sending (Cloudflare Email Service).</li>
              <li>Dodo Payments: checkout, one-time payments, legacy subscriptions, tax, invoicing, and 7-day refunds.</li>
              <li>Composio: OAuth app connections and delivery to connected apps.</li>
              <li>Resend: optional transactional email fallback for self-hosted deployments.</li>
            </ul>
            <p>
              The exact list may change as the hosted product grows. Material changes will be
              reflected here before the related feature is generally available.
            </p>

            <h2>Retention and your choices</h2>
            <p>
              Studios can delete projects, review links, and notes from the dashboard. To request
              access, correction, or deletion, email <a href={`mailto:${site.email}`}>{site.email}</a>.
              We aim to respond within 30 days.
            </p>

            <h2>Security</h2>
            <p>
              Pinloom uses scoped public keys, origin allowlists, signed review links, rate limits,
              strict input validation, and private object storage. Report a vulnerability through
              the process in{' '}
              <a href={`${site.github}/blob/main/SECURITY.md`}>SECURITY.md</a>. This document is a
              clear starting point, not legal advice; have counsel review it before commercial
              launch in your jurisdiction.
            </p>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
