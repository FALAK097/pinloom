import { createFileRoute } from '@tanstack/react-router'

import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { site } from '../lib/site'

export const Route = createFileRoute('/privacy')({
  head: () => ({
    meta: [
      { title: 'Privacy — Pinloom' },
      {
        name: 'description',
        content: 'How Pinloom handles feedback data, screenshots, billing and integrations.',
      },
      { property: 'og:url', content: `${site.url}/privacy` },
    ],
    links: [{ rel: 'canonical', href: `${site.url}/privacy` }],
  }),
  component: PrivacyPage,
})

function PrivacyPage() {
  return (
    <div className="subpage">
      <SiteHeader />
      <main>
        <div className="wrap legal-page">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Legal · plain English
          </p>
          <h1>Privacy, without the fog.</h1>
          <p className="legal-updated">Last updated: 28 December 2026</p>

          <div className="legal-body">
            <h2>The short version</h2>
            <p>
              Pinloom is an open-source client-feedback tool built by {site.studioName}. This page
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
                No advertising cookies, no cross-site trackers and no session replay on this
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
                <strong>Feedback data:</strong> the note text, reviewer name or email you provide,
                page URL, viewport, browser, element selector, element text and any optional
                screenshot or text selection.
              </li>
              <li>
                <strong>Account data:</strong> studio member names, emails and authentication
                identifiers when accounts launch.
              </li>
              <li>
                <strong>Billing data:</strong> subscription and tax details are handled by Dodo
                Payments as merchant of record. Pinloom does not store full card numbers.
              </li>
              <li>
                <strong>Integrations:</strong> connected-app references and delivery receipts.
                OAuth tokens for Composio-connected apps are stored by Composio, not by Pinloom.
              </li>
            </ul>

            <h2>What the widget never collects</h2>
            <p>
              The widget is designed not to read or transmit form input values, passwords, payment
              fields, cookies, local storage or keystrokes. Screenshots are opt-in, shown to the
              reviewer before sending, and can be redacted. Studios can exclude sensitive elements
              with selector rules.
            </p>

            <h2>How we use it</h2>
            <p>
              To provide the review loop, deliver notifications to the studio’s chosen channels,
              prevent abuse, debug failures and meet legal obligations. We do not sell personal
              data, and we do not use client feedback to train public models.
            </p>

            <h2>Subprocessors</h2>
            <ul>
              <li>Cloudflare — hosting, database, object storage, queues and abuse protection.</li>
              <li>Dodo Payments — checkout, subscriptions, tax and invoicing.</li>
              <li>Composio — OAuth app connections and delivery to connected apps.</li>
              <li>Resend — transactional email, when enabled.</li>
            </ul>
            <p>
              The exact list may change as the hosted product ships; material changes will be
              reflected here before the related feature is generally available.
            </p>

            <h2>Retention and your choices</h2>
            <p>
              Studios can delete projects, notes and screenshots from the dashboard when those
              controls ship. To request access, correction or deletion now, email{' '}
              <a href={`mailto:${site.email}`}>{site.email}</a>. We aim to respond within 30 days.
            </p>

            <h2>Security</h2>
            <p>
              Pinloom uses scoped public keys, origin allowlists, signed review links, rate limits,
              strict input validation and private object storage for screenshots. Report a
              vulnerability through the process in{' '}
              <a href={`${site.github}/blob/main/SECURITY.md`}>SECURITY.md</a>. This document is a
              clear starting point, not legal advice; have counsel review it before commercial
              launch in your jurisdiction.
            </p>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
