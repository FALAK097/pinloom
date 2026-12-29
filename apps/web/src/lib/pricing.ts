export type PlanId = 'free' | 'studio' | 'agency'
export type BillingInterval = 'monthly' | 'annual'

export type Plan = {
  id: PlanId
  name: string
  tagline: string
  monthly: number
  annualMonthly: number
  annualTotal: number
  cta: string
  featured?: boolean
  checkout: boolean
  features: Array<string>
  note?: string
}

export const plans: Array<Plan> = [
  {
    id: 'free',
    name: 'Free',
    tagline: 'For one real client project.',
    monthly: 0,
    annualMonthly: 0,
    annualTotal: 0,
    cta: 'Start free',
    checkout: false,
    features: [
      '1 active site',
      'About 20 notes a month',
      'Unlimited client reviewers',
      '1 integration (email or webhook)',
      'Page, element and browser context',
      'Powered by Pinloom badge',
    ],
  },
  {
    id: 'studio',
    name: 'Studio',
    tagline: 'For freelancers and small studios.',
    monthly: 19,
    annualMonthly: 15,
    annualTotal: 180,
    cta: 'Get Studio',
    featured: true,
    checkout: true,
    features: [
      'Everything in Free, plus:',
      '5 active sites',
      'Unlimited feedback',
      'Remove the Pinloom badge',
      'Email + Slack + Google Chat',
      'Fix packet for your agent',
      'Remove the Pinloom badge',
    ],
    note: 'Save $48 a year with annual billing.',
  },
  {
    id: 'agency',
    name: 'Agency',
    tagline: 'For teams with a steady queue of sites.',
    monthly: 49,
    annualMonthly: 41,
    annualTotal: 490,
    cta: 'Get Agency',
    checkout: true,
    features: [
      'Everything in Studio, plus:',
      'Unlimited active sites',
      'Email delivery through your own Gmail',
      'Composio app connections',
      'Priority email support',
    ],
    note: 'Save $98 a year with annual billing.',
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
