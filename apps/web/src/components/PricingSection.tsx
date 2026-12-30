import { Link } from '@tanstack/react-router'
import { ArrowRight, Check, ClipboardCopy, Server, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { formatPrice, plans, type BillingInterval } from '../lib/pricing'
import { site } from '../lib/site'
import { AsciiBadge } from './asciicn/ascii-badge'
import { SectionBand } from './Container'
import { DitherGlow } from './dithercn/dither-glow'
import { EnterpriseContactModal } from './EnterpriseContactModal'

const SELF_HOST_CMD = 'curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash'

export function PricingSection() {
  const [interval, setInterval] = useState<BillingInterval>('annual')
  const [enterpriseOpen, setEnterpriseOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  function handleCopySelfHost() {
    navigator.clipboard?.writeText(SELF_HOST_CMD).catch(() => {})
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <SectionBand id="pricing" className="pricing-section" aria-labelledby="pricing-title">
      <div className="pricing-head">
        <span className="section-pill">Pricing</span>
        <h2 id="pricing-title" className="section-title">
          Flat studio pricing. Free when you self-host.
        </h2>
        <p className="section-lede">
          Managed Pinloom Cloud starts at $10/month with a 7-day full refund policy — or self-host
          the full MIT source with one curl command for $0.
        </p>

        <div className="pricing-switch" role="group" aria-label="Billing interval">
          <button
            type="button"
            aria-pressed={interval === 'monthly'}
            onClick={() => setInterval('monthly')}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={interval === 'annual'}
            onClick={() => setInterval('annual')}
          >
            Annual <small>save $50</small>
          </button>
        </div>
      </div>

      <div className="pricing-grid">
        {plans.map((plan) => {
          const isPro = plan.id === 'pro'
          const price = isPro
            ? interval === 'annual'
              ? (plan.annualMonthly ?? 0)
              : (plan.monthly ?? 0)
            : null
          const billed = isPro
            ? interval === 'annual'
              ? `${formatPrice(plan.annualTotal ?? 0)} billed yearly · save ${formatPrice(
                  (plan.monthly ?? 0) * 12 - (plan.annualTotal ?? 0),
                )}`
              : 'Billed monthly · cancel anytime'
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
                      <ShieldCheck size={12} aria-hidden="true" />
                      7-day refund
                    </span>
                  ) : (
                    <span className="plan-badge-custom">Custom</span>
                  )}
                </div>
                <p className="plan-tagline">{plan.tagline}</p>

                <div className="plan-price">
                  <span className="plan-amount">{price !== null ? formatPrice(price) : 'Custom'}</span>
                  <span className="plan-period">
                    {isPro
                      ? interval === 'annual'
                        ? '/ mo, billed yearly'
                        : '/ month'
                      : 'for your organization'}
                  </span>
                </div>
                <p className="plan-billed">{billed}</p>

                {isPro ? (
                  <Link
                    to="/signup"
                    search={{ plan: 'pro', interval }}
                    className="btn plan-cta btn-primary"
                  >
                    {plan.cta}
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
                        {isLabel ? null : <Check size={14} strokeWidth={2.5} aria-hidden="true" />}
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

      {/* Prominent visual self-hosting banner */}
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
              <AsciiBadge shape="square" size="sm" color="orange">
                MIT · $0 SELF-HOSTED
              </AsciiBadge>
            </div>
            <h3>Want Pinloom for free? Run one curl command.</h3>
            <p>
              Pinloom is 100% open source under the MIT License. Install the full app, 15.2 KB
              widget, full MCP server, and REST API natively on macOS or Linux — no Docker, no git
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
                {copied ? <Check size={13} /> : <ClipboardCopy size={13} />}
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
        <span>Secure checkout via Dodo Payments</span>
        <span>·</span>
        <span>Cancel anytime</span>
      </div>

      <EnterpriseContactModal open={enterpriseOpen} onClose={() => setEnterpriseOpen(false)} />
    </SectionBand>
  )
}
