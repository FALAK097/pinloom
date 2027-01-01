type PlanId = 'pro' | 'enterprise'
export type BillingInterval = 'lifetime' | 'monthly'

export type Plan = {
  id: PlanId
  name: string
  tagline: string
  oneTime: number | null
  compareAt?: number | null
  cta: string
  featured?: boolean
  features: Array<string>
  note?: string
}

export const REFUND_POLICY_DAYS = 7

export const PRO_PRICE = {
  oneTime: 19,
  compareAt: 29,
  monthly: 5,
  monthlyCompareAt: 10,
} as const

export const plans: Array<Plan> = [
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Everything a web studio needs for client reviews.',
    oneTime: PRO_PRICE.oneTime,
    compareAt: PRO_PRICE.compareAt,
    cta: 'Get Pro',
    featured: true,
    features: [
      'Unlimited sites and notes',
      'Unlimited client reviewers (no login)',
      'Automatic page screenshots on every note',
      'Email, Slack, Google Chat & Composio apps',
      'Unlimited team members & shared inbox',
      'Markdown fix packets & remote MCP server',
      'Remove the Powered by Pinloom badge',
    ],
    note: '7-day full refund policy from payment. Secure checkout by Dodo Payments.',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Dedicated deployments, custom SLAs, and invoicing.',
    oneTime: null,
    cta: 'Contact us',
    features: [
      'Everything in Pro, plus:',
      'Dedicated Cloudflare deployment & data residency',
      'Custom contracts, DPA, and invoicing',
      'Priority engineering support & onboarding',
      'Custom SSO and security review assistance',
      'Volume pricing across multiple agency units',
    ],
    note: 'Need it free instead? Self-host Pinloom under the MIT License with one curl command or on your own Cloudflare account.',
  },
]

const BILLING_INTERVAL_KEY = 'pinloom_billing_interval'

export function readBillingInterval(): BillingInterval {
  if (typeof window === 'undefined') return 'lifetime'
  try {
    const stored = window.localStorage.getItem(BILLING_INTERVAL_KEY)
    return stored === 'monthly' ? 'monthly' : 'lifetime'
  } catch {
    return 'lifetime'
  }
}

export function writeBillingInterval(interval: BillingInterval): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(BILLING_INTERVAL_KEY, interval)
  } catch {
    // storage unavailable; keep the choice for this page only
  }
}

export function formatPrice(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
