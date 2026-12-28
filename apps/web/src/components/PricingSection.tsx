import { Check } from 'lucide-react'
import { useState } from 'react'

import { formatPrice, plans, type BillingInterval } from '../lib/pricing'
import { CheckoutButton } from './CheckoutButton'

export function PricingSection() {
  const [interval, setInterval] = useState<BillingInterval>('monthly')

  return (
    <section id="pricing" className="section pricing" aria-labelledby="pricing-title">
      <div className="wrap">
        <div className="pricing-head">
          <p className="eyebrow">
            <span className="eyebrow-dot" />
            Simple pricing
          </p>
          <h2 id="pricing-title" className="section-title mt-5">
            Flat studio pricing. Not another per-client tax.
          </h2>
          <p className="section-lede">
            Unlimited client reviewers on every plan. Start free, upgrade when the review rounds
            start stacking up. Prices in USD — Dodo Payments handles tax and local currency at
            checkout.
          </p>

          <div className="pricing-toggle" role="group" aria-label="Billing interval">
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
              Annual <small>save up to 21%</small>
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

            return (
              <article
                key={plan.id}
                className={`price-card ${plan.featured ? 'price-card-featured' : ''}`}
              >
                {plan.featured ? (
                  <span className="price-ribbon">
                    <span className="pin-dot" style={{ width: '0.4rem', height: '0.4rem' }} />
                    Most studios
                  </span>
                ) : null}

                <div className="price-head">
                  <h3 className="price-name">{plan.name}</h3>
                </div>
                <p className="price-tagline">{plan.tagline}</p>

                <div className="price-main">
                  <span className="price-amount">{formatPrice(price)}</span>
                  <span className="price-period">
                    {isFree ? 'forever' : interval === 'annual' ? '/ mo, billed yearly' : '/ month'}
                  </span>
                </div>
                <p className="price-billed">{billed}</p>

                {isFree ? (
                  <a href="#demo" className="btn btn-secondary price-cta">
                    {plan.cta}
                  </a>
                ) : (
                  <CheckoutButton
                    plan={plan.id as 'studio' | 'agency'}
                    interval={interval}
                    label={plan.cta}
                    featured={plan.featured}
                  />
                )}

                <ul className="price-features">
                  {plan.features.map((feature, index) => (
                    <li className="price-feature" key={feature}>
                      {index === 0 && feature.endsWith('plus:') ? null : (
                        <Check size={14} strokeWidth={2.6} aria-hidden="true" />
                      )}
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <p className="price-note">
                  <strong>{isFree ? 'No trial clock.' : 'Secure checkout by Dodo Payments.'}</strong>
                  {isFree
                    ? 'Try the live demo first, then put the free plan on one real project.'
                    : 'Taxes and local currency are calculated at checkout. Cancel from the customer portal.'}
                </p>
              </article>
            )
          })}
        </div>

        <div className="pricing-foot">
          <span>Unlimited client reviewers</span>
          <span>·</span>
          <span>No per-seat client charges</span>
          <span>·</span>
          <span>Annual prices shown as monthly equivalent</span>
          <span>·</span>
          <span>Need a self-hosted licence? The code is MIT.</span>
        </div>
      </div>
    </section>
  )
}
