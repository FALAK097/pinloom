import { Link } from '@tanstack/react-router'
import { Check } from 'lucide-react'
import { useState } from 'react'

import { formatPrice, plans, type BillingInterval } from '../lib/pricing'
import { SectionBand } from './Container'
import { DitherGlow } from './dithercn/dither-glow'

export function PricingSection() {
  const [interval, setInterval] = useState<BillingInterval>('monthly')

  return (
    <SectionBand id="pricing" className="pricing-section" aria-labelledby="pricing-title">
      <div className="pricing-head">
        <span className="section-pill">Pricing</span>
        <h2 id="pricing-title" className="section-title">
          Simple pricing for studios.
        </h2>
        <p className="section-lede">
          Start free. Upgrade when client reviews start stacking up. Prices in USD.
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
          const isFree = plan.id === 'free'
          const price = interval === 'annual' ? plan.annualMonthly : plan.monthly
          const billed = isFree
            ? 'Free forever · no card'
            : interval === 'annual'
              ? `${formatPrice(plan.annualTotal)} billed yearly · save ${formatPrice(
                  plan.monthly * 12 - plan.annualTotal,
                )}`
              : 'Billed monthly · cancel anytime'
          const signupSearch = isFree ? {} : { plan: 'pro' as const, interval }

          return (
            <article
              key={plan.id}
              className={`plan-card ${isFree ? 'plan-card-free' : 'plan-card-pro'}`}
            >
              {!isFree ? (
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
                <h3 className="plan-name">{plan.name}</h3>
                <p className="plan-tagline">{plan.tagline}</p>

                <div className="plan-price">
                  <span className="plan-amount">{formatPrice(price)}</span>
                  <span className="plan-period">
                    {isFree ? 'forever' : interval === 'annual' ? '/ mo, billed yearly' : '/ month'}
                  </span>
                </div>
                <p className="plan-billed">{billed}</p>

                <Link
                  to="/signup"
                  search={signupSearch}
                  className={`btn plan-cta ${isFree ? 'btn-secondary' : 'btn-primary'}`}
                >
                  {plan.cta}
                </Link>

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
                  {isFree
                    ? 'Try the demo first, then start on one real project.'
                    : 'Secure checkout by Dodo Payments. Cancel anytime from the customer portal.'}
                </p>
              </div>
            </article>
          )
        })}
      </div>

      <div className="pricing-foot">
        <span>Unlimited client reviewers on every plan</span>
        <span>·</span>
        <span>Prices in USD</span>
        <span>·</span>
        <span>Cancel anytime</span>
      </div>
    </SectionBand>
  )
}
