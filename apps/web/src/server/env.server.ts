import { env as cloudflareEnv } from 'cloudflare:workers'

export interface AppEnv {
  DB: D1Database
  FILES?: R2Bucket
  CACHE?: KVNamespace
  APP_URL?: string
  DODO_PAYMENTS_ENVIRONMENT?: string
  DODO_PAYMENTS_API_KEY?: string
  DODO_PAYMENTS_WEBHOOK_KEY?: string
  DODO_PRO_MONTHLY_PRODUCT_ID?: string
  DODO_PRO_ANNUAL_PRODUCT_ID?: string
  DODO_STUDIO_MONTHLY_PRODUCT_ID?: string
  DODO_STUDIO_ANNUAL_PRODUCT_ID?: string
  DODO_AGENCY_MONTHLY_PRODUCT_ID?: string
  DODO_AGENCY_ANNUAL_PRODUCT_ID?: string
  RESEND_API_KEY?: string
  EMAIL_FROM?: string
  COMPOSIO_API_KEY?: string
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
}

export const DEFAULT_APP_URL = 'https://pinloom.morrowoodstudio.dev'

export const env = cloudflareEnv as unknown as AppEnv

export function getAppUrl(): string {
  const configured = env.APP_URL?.trim()
  if (configured) return configured.replace(/\/+$/, '')
  return DEFAULT_APP_URL
}
