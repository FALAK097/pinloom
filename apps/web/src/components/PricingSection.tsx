import { Link } from '@tanstack/react-router'
import { ArrowRight, Check, ClipboardCopy, Server, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'

import {
  PRO_PRICE,
  formatPrice,
  plans,
  readBillingInterval,
  writeBillingInterval,
  type BillingInterval,
} from '../lib/pricing'
import { site } from '../lib/site'
import { SectionBand } from './Container'
import { DitherGlow } from './dithercn/dither-glow'
import { EnterpriseContactModal } from './EnterpriseContactModal'

const SELF_HOST_CMD = 'curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash'

export function PricingSection() {
  const [enterpriseOpen, setEnterpriseOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [billingInterval, setBillingInterval] = useState<BillingInterval>('lifetime')

  useEffect(() => {
    setBillingInterval(readBillingInterval())
  }, [])

  function chooseInterval(next: BillingInterval) {
    setBillingInterval(next)
    writeBillingInterval(next)
  }

  function handleCopySelfHost() {
    navigator.clipboard?.writeText(SELF_HOST_CMD).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <SectionBand id="pricing" className="pricing-section" aria-labelledby="pricing-title">
      <div className="pricing-head">
        <h2 id="pricing-title" className="section-title">
          Simple pricing. Pay once or monthly. Free when you self-host.
        </h2>
        <p className="section-lede">
          Managed Pinloom Cloud Pro is $19 one-time (regularly $29) or $5/month (regularly $10),
          both backed by a 7-day full refund policy. Or self-host the full MIT source with one curl
          command for $0.
        </p>
        <div className="pricing-switch" role="group" aria-label="Pro billing interval">
          <button
            type="button"
            aria-pressed={billingInterval === 'lifetime'}
            onClick={() => chooseInterval('lifetime')}
          >
            One-time
            <small>{formatPrice(PRO_PRICE.oneTime)}</small>
          </button>
          <button
            type="button"
            aria-pressed={billingInterval === 'monthly'}
            onClick={() => chooseInterval('monthly')}
          >
            Monthly
            <small>{formatPrice(PRO_PRICE.monthly)}/mo</small>
          </button>
        </div>
      </div>

      <div className="pricing-grid">
        {plans.map((plan) => {
          const isPro = plan.id === 'pro'
          const isMonthly = isPro && billingInterval === 'monthly'
          const price = isPro ? (isMonthly ? PRO_PRICE.monthly : plan.oneTime) : null
          const compareAt = isPro ? (isMonthly ? PRO_PRICE.monthlyCompareAt : plan.compareAt) : null
          const billed = isPro
            ? isMonthly
              ? 'Billed monthly · cancel anytime · 7-day refund'
              : 'Pay once · lifetime Cloud access · no renewals'
            : 'Tailored SLA, hosting & invoicing'

          return (
            <article
              key={plan.id}
              className={`plan-card ${isPro ? 'plan-card-pro' : 'plan-card-enterprise'}`}
            >
              {isPro ? (
                <DitherGlow
                  className="effect-layer"
                  position="top-right"
                  palette={['#FFFFFF', '#FDE8E0', '#E54D2E']}
                  intensity={0.22}
                  radius={0.52}
                  speed={0.15}
                />
              ) : null}
              <div className="plan-card-content">
                <div className="plan-head-row">
                  <h3 className="plan-name">{plan.name}</h3>
                  {isPro ? (
                    <span className="plan-badge-refund">
                      <ShieldCheck size={14} aria-hidden="true" />
                      7-day refund
                    </span>
                  ) : (
                    <span className="plan-badge-custom">Custom</span>
                  )}
                </div>
                <p className="plan-tagline">{plan.tagline}</p>

                <div className="plan-price">
                  {isPro && compareAt ? (
                    <s className="plan-compare" aria-label={`Regular price ${formatPrice(compareAt)}`}>
                      {formatPrice(compareAt)}
                    </s>
                  ) : null}
                  <span className="plan-amount">{price !== null ? formatPrice(price) : 'Custom'}</span>
                  <span className="plan-period">
                    {isPro ? (isMonthly ? '/ month' : 'one-time') : 'for your organization'}
                  </span>
                </div>
                <p className="plan-billed">{billed}</p>

                {isPro ? (
                  <Link to="/signup" className="btn plan-cta btn-primary">
                    {isMonthly ? 'Start monthly' : plan.cta}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="btn plan-cta btn-secondary"
                    onClick={() => setEnterpriseOpen(true)}
                  >
                    {plan.cta}
                  </button>
                )}

                <ul className="plan-features">
                  {plan.features.map((feature) => {
                    const isLabel = feature.endsWith('plus:')
                    return (
                      <li
                        className={`plan-feature ${isLabel ? 'plan-feature-label' : ''}`}
                        key={feature}
                      >
                        {isLabel ? null : <Check size={14} aria-hidden="true" />}
                        <span>{feature}</span>
                      </li>
                    )
                  })}
                </ul>

                <p className="plan-note">
                  {plan.note}{' '}
                  {isPro ? (
                    <Link to="/refund-policy" className="text-link">
                      Refund policy
                    </Link>
                  ) : (
                    <Link to="/self-host" className="text-link">
                      Self-host free →
                    </Link>
                  )}
                </p>
              </div>
            </article>
          )
        })}
      </div>

      {/* Self-hosting banner */}
      <div className="pricing-selfhost-banner">
        <DitherGlow
          className="effect-layer"
          position="bottom-left"
          palette={['#FAF8F6', '#FDEAE3', '#E54D2E']}
          intensity={0.22}
          radius={0.62}
          speed={0.14}
        />
        <div className="pricing-selfhost-inner">
          <div className="pricing-selfhost-copy">
            <div className="pricing-selfhost-badge-row">
              <span className="plan-badge-refund">MIT · $0 self-hosted</span>
            </div>
            <h3>Want Pinloom for free? Run one curl command.</h3>
            <p>
              Pinloom is 100% open source under the MIT License. Install the full app, 15.2 KB
              widget, full MCP server, and REST API natively on macOS or Linux - no Docker, no git
              clone, no Cloudflare account, every Pro feature unlocked, data persisted in ~/.pinloom.
            </p>
            <div className="pricing-selfhost-actions">
              <Link to="/self-host" className="btn btn-primary btn-sm">
                Read self-hosting guide
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
              <a
                href={site.github}
                target="_blank"
                rel="noopener"
                className="btn btn-secondary btn-sm"
              >
                <img src="/integrations/github.svg" alt="" width={14} height={14} />
                View on GitHub
              </a>
            </div>
          </div>

          <div className="pricing-selfhost-visual" aria-label="Self-hosting architecture with the curl installer">
            <div className="selfhost-arch-grid">
              <div className="selfhost-arch-node">
                <Server size={14} aria-hidden="true" />
                <span>Curl installer</span>
                <small>App + MCP + API</small>
              </div>
              <div className="selfhost-arch-node">
                <span className="selfhost-arch-dot" aria-hidden="true" />
                <span>~/.pinloom/data</span>
                <small>D1 + R2 + KV</small>
              </div>
              <div className="selfhost-arch-node">
                <span className="selfhost-arch-dot" aria-hidden="true" />
                <span>Email OTP</span>
                <small>Resend or logs</small>
              </div>
              <div className="selfhost-arch-node is-accent">
                <strong>$0/mo</strong>
                <small>All Pro unlocked</small>
              </div>
            </div>

            <div className="selfhost-cmd-bar">
              <code>$ {SELF_HOST_CMD}</code>
              <button
                type="button"
                className="if-copy-btn"
                onClick={handleCopySelfHost}
                aria-label={copied ? 'Copied install command' : 'Copy install command'}
                title={copied ? 'Copied' : 'Copy install command'}
              >
                {copied ? <Check size={14} /> : <ClipboardCopy size={14} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="pricing-foot">
        <Link to="/refund-policy" className="text-link">
          7-day full refund policy
        </Link>
        <span>·</span>
        <span>Unlimited client reviewers</span>
        <span>·</span>
        <span>One-time or monthly</span>
        <span>·</span>
        <span>Secure checkout via Dodo Payments</span>
        <span>·</span>
        <span>Cancel monthly anytime</span>
      </div>

      <EnterpriseContactModal open={enterpriseOpen} onClose={() => setEnterpriseOpen(false)} />
    </SectionBand>
  )
}
