import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, ShieldCheck } from 'lucide-react'

import { Container } from '../components/Container'
import { SiteFooter } from '../components/SiteFooter'
import { SiteHeader } from '../components/SiteHeader'
import { REFUND_POLICY_DAYS } from '../lib/pricing'
import {
  absoluteUrl,
  breadcrumbSchema,
  buildHead,
  faqPageSchema,
  graphSchema,
  webPageSchema,
} from '../lib/seo'
import { site } from '../lib/site'

const REFUND_TITLE = '7-Day Refund Policy · Pinloom Cloud Billing'
const REFUND_DESCRIPTION =
  'Every Pinloom Cloud payment is covered by a 7-day full refund policy from payment date, processed securely through Dodo Payments with zero hassle.'

const REFUND_FAQS = [
  {
    q: 'How long do I have to request a refund?',
    a: `You have ${REFUND_POLICY_DAYS} calendar days from the date of your Pinloom Cloud payment to request a full refund.`,
  },
  {
    q: 'Do legacy subscription renewals qualify for the 7-day refund policy?',
    a: `Yes. If a legacy subscription renews by mistake, email ${site.email} within ${REFUND_POLICY_DAYS} days of the renewal charge for a full refund.`,
  },
  {
    q: 'How quickly will my refund arrive?',
    a: 'We approve eligible refund requests within 1 business day through Dodo Payments (our merchant of record). Funds typically appear on your card or bank statement within 5–10 business days.',
  },
  {
    q: 'Can I keep using Pinloom for free if I cancel?',
    a: 'Yes! Pinloom is MIT open source. You can export your workflow and self-host the complete Pinloom stack with all Pro features unlocked via the curl installer or on your own Cloudflare account for $0.',
  },
]

export const Route = createFileRoute('/refund-policy')({
  head: () =>
    buildHead({
      title: REFUND_TITLE,
      description: REFUND_DESCRIPTION,
      path: '/refund-policy',
      jsonLd: graphSchema([
        webPageSchema({
          name: REFUND_TITLE,
          description: REFUND_DESCRIPTION,
          path: '/refund-policy',
        }),
        faqPageSchema(REFUND_FAQS, absoluteUrl('/refund-policy')),
        breadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Refund policy', path: '/refund-policy' },
        ]),
      ]),
    }),
  component: RefundPolicyPage,
})

function RefundPolicyPage() {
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
            Billing · Plain English
          </p>
          <h1>7-day refund policy, no hoops.</h1>
          <p className="legal-updated">Last updated: 30 December 2026</p>

          <aside className="aeo-summary-card" aria-label="Refund policy summary">
            <span className="aeo-summary-label">
              <ShieldCheck size={13} aria-hidden="true" /> Summary
            </span>
            <p>
              Every Pinloom Cloud payment — $29 one-time (and any legacy monthly/annual renewal) —
              is backed by a <strong>7-day full refund policy</strong> starting from the date of
              payment. Refunds are processed through <strong>Dodo Payments</strong> (our merchant of
              record) back to your original payment method.
            </p>
          </aside>

          <div className="legal-body">
            <h2>What is covered</h2>
            <ul>
              <li>Pinloom Cloud Pro ($29 one-time) lifetime payments.</li>
              <li>Legacy subscription renewal charges reported within 7 calendar days of billing.</li>
              <li>100% of the payment amount charged through Dodo Payments (including applicable taxes).</li>
            </ul>

            <h2>How to request a refund</h2>
            <p>
              Email <a href={`mailto:${site.email}?subject=Pinloom%20refund%20request`}>{site.email}</a>{' '}
              from the email address associated with your Pinloom account within 7 days of your
              payment date. Include your workspace name (or Dodo Payments receipt ID) — no long
              justification required.
            </p>

            <h2>Processing timeline &amp; access</h2>
            <p>
              We initiate eligible refunds within 1 business day through Dodo Payments. Banks and
              card issuers typically post the credit within <strong>5–10 business days</strong>.
              Once a full refund is processed, the workspace subscription is marked refunded and
              will not renew again.
            </p>

            <h2>Legacy subscriptions</h2>
            <p>
              If you are on an earlier monthly or annual subscription, you can cancel future
              renewals anytime from <strong>Billing &amp; plan</strong> →{' '}
              <strong>Manage billing</strong> (Dodo Payments customer portal). Your workspace keeps
              full Pro access until the end of your current paid period.
            </p>

            <h2>Self-hosting for free</h2>
            <p>
              Prefer not to pay for managed hosting? Pinloom is MIT open source. You can deploy the
              full app, widget, and MCP server with one curl command or on your own Cloudflare account with every Pro feature
              unlocked.{' '}
              <Link to="/self-host" className="text-link">
                Read the self-hosting guide <ArrowRight size={13} aria-hidden="true" />
              </Link>
              .
            </p>

            <h2>Questions</h2>
            <div className="faq-list" style={{ marginTop: '1rem' }}>
              {REFUND_FAQS.map((faq, idx) => (
                <details className="faq-item" key={faq.q} open={idx === 0}>
                  <summary>{faq.q}</summary>
                  <p className="faq-answer">{faq.a}</p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </div>
  )
}
