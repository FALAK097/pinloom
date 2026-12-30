type PlanId = 'pro' | 'enterprise'
export type BillingInterval = 'monthly' | 'annual'

export type Plan = {
  id: PlanId
  name: string
  tagline: string
  monthly: number | null
  annualMonthly: number | null
  annualTotal: number | null
  cta: string
  featured?: boolean
  features: Array<string>
  note?: string
}

export const REFUND_POLICY_DAYS = 7

export const PRO_PRICE = {
  monthly: 10,
  annualTotal: 70,
  annualMonthly: 70 / 12,
} as const

export const plans: Array<Plan> = [
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'Everything a web studio needs for client reviews.',
    monthly: PRO_PRICE.monthly,
    annualMonthly: PRO_PRICE.annualMonthly,
    annualTotal: PRO_PRICE.annualTotal,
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
    tagline: 'For larger agencies, custom SLAs, and dedicated deployments.',
    monthly: null,
    annualMonthly: null,
    annualTotal: null,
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

export function formatPrice(amount: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount)
}
