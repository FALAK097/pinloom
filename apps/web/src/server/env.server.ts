import { env as cloudflareEnv } from 'cloudflare:workers'

interface CloudflareEmailAddress {
  email: string
  name: string
}

interface CloudflareEmailMessageBuilder {
  to?: string | CloudflareEmailAddress | (string | CloudflareEmailAddress)[]
  cc?: string | CloudflareEmailAddress | (string | CloudflareEmailAddress)[]
  bcc?: string | CloudflareEmailAddress | (string | CloudflareEmailAddress)[]
  from: string | CloudflareEmailAddress
  subject: string
  html?: string
  text?: string
  replyTo?: string | CloudflareEmailAddress
  headers?: Record<string, string>
}

interface CloudflareSendEmail {
  send(message: CloudflareEmailMessageBuilder): Promise<{ messageId?: string } | void>
}

export interface AppEnv {
  DB: D1Database
  FILES?: R2Bucket
  CACHE?: KVNamespace
  EMAIL?: CloudflareSendEmail
  APP_URL?: string
  SELF_HOSTED?: string
  EMAIL_FROM?: string
  EMAIL_FROM_NAME?: string
  RESEND_API_KEY?: string
  UNSUBSCRIBE_SECRET?: string
  REVIEW_TOKEN_SECRET?: string
  DODO_PAYMENTS_ENVIRONMENT?: string
  DODO_PAYMENTS_API_KEY?: string
  DODO_PAYMENTS_WEBHOOK_KEY?: string
  DODO_PRO_LIFETIME_PRODUCT_ID?: string
  DODO_PRO_MONTHLY_PRODUCT_ID?: string
  DODO_PRO_ANNUAL_PRODUCT_ID?: string
  DODO_STUDIO_MONTHLY_PRODUCT_ID?: string
  DODO_STUDIO_ANNUAL_PRODUCT_ID?: string
  DODO_AGENCY_MONTHLY_PRODUCT_ID?: string
  DODO_AGENCY_ANNUAL_PRODUCT_ID?: string
  COMPOSIO_API_KEY?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
}

const DEFAULT_APP_URL = 'https://pinloom.morrowoodstudio.dev'
export const DEFAULT_EMAIL_FROM = 'pinloom@morrowoodstudio.dev'
export const DEFAULT_EMAIL_FROM_NAME = 'Pinloom'

export const env = cloudflareEnv as unknown as AppEnv

export function getAppUrl(api: Pick<AppEnv, 'APP_URL'> = env): string {
  const configured = api.APP_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return DEFAULT_APP_URL
}

export function isSelfHosted(api: Pick<AppEnv, 'SELF_HOSTED'> = env): boolean {
  return api.SELF_HOSTED?.trim().toLowerCase() === 'true'
}
