export type PlanId = 'free' | 'pro'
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

export const PRO_PRICE = {
  monthly: 10,
  annualTotal: 70,
  annualMonthly: 70 / 12,
} as const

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
      '20 notes a month',
      'Unlimited client reviewers',
      '1 integration (email or webhook)',
      'Page, element and browser context',
      'Powered by Pinloom badge',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For studios that want the whole loop.',
    monthly: PRO_PRICE.monthly,
    annualMonthly: PRO_PRICE.annualMonthly,
    annualTotal: PRO_PRICE.annualTotal,
    cta: 'Get Pro',
    featured: true,
    checkout: true,
    features: [
      'Everything in Free, plus:',
      'Unlimited sites and notes',
      'Screenshots on every note',
      'Email, Slack, Google Chat and Composio apps',
      'Team members and shared inbox',
      'Fix packets and AI agent access',
      'Remove the Pinloom badge',
    ],
    note: 'Save $50 a year with annual billing.',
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
