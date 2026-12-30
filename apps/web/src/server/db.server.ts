import { env } from './env.server'

export type DbValue = string | number | null

export type UserRow = {
  id: string
  email: string
  name: string
  password_hash: string
  email_verified_at?: number | null
  marketing_unsubscribed_at?: number | null
  created_at: number
}

export type WorkspaceRow = {
  id: string
  name: string
  slug: string | null
  plan: string
  brand_color: string | null
  logo_url: string | null
  dodo_customer_id: string | null
  dodo_subscription_id: string | null
  dodo_product_id: string | null
  subscription_status: string | null
  current_period_end: number | null
  cancel_at_period_end: number
  past_due_ends_at: number | null
  last_event_at: number | null
  first_paid_at?: number | null
  last_payment_at?: number | null
  created_at: number
}

export type ProjectRow = {
  id: string
  workspace_id: string
  name: string
  site_url: string
  allowed_origins: string
  public_key: string
  badge_visible: number
  brand_color: string | null
  created_at: number
  archived_at: number | null
}

export type ReviewLinkRow = {
  id: string
  project_id: string
  token: string
  label: string | null
  client_name: string | null
  target_url: string | null
  expires_at: number | null
  revoked_at: number | null
  created_at: number
}

export type RoundRow = {
  id: string
  project_id: string
  review_link_id: string | null
  client_key: string
  reviewer_name: string | null
  reviewer_email: string | null
  created_at: number
}

export type NoteRow = {
  id: string
  project_id: string
  round_id: string
  review_link_id: string | null
  ordinal: number
  type: string
  text: string
  status: string
  url: string | null
  selector: string | null
  selector_quality: string | null
  target_text: string | null
  target_html: string | null
  target_rect: string | null
  viewport: string | null
  user_agent: string | null
  context_json: string | null
  screenshot_key: string | null
  created_at: number
  resolved_at: number | null
}

export type NoteMessageRow = {
  id: string
  note_id: string
  author_kind: string
  author_name: string | null
  body: string
  created_at: number
}

export type IntegrationRow = {
  id: string
  workspace_id: string
  kind: string
  name: string | null
  config_json: string
  secret: string | null
  enabled: number
  created_at: number
  updated_at: number
}

export type DeliveryRow = {
  id: string
  workspace_id: string
  round_id: string | null
  note_id: string | null
  integration_id: string | null
  channel: string
  idempotency_key: string
  status: string
  error_code: string | null
  provider_ref: string | null
  created_at: number
  updated_at: number
}

export async function dbFirst<T>(sql: string, ...params: DbValue[]): Promise<T | null> {
  const row = await env.DB.prepare(sql)
    .bind(...params)
    .first<T>()
  return row ?? null
}

export async function dbAll<T>(sql: string, ...params: DbValue[]): Promise<T[]> {
  const result = await env.DB.prepare(sql)
    .bind(...params)
    .all<T>()
  return result.results ?? []
}

export async function dbRun(sql: string, ...params: DbValue[]): Promise<D1Result> {
  return env.DB.prepare(sql)
    .bind(...params)
    .run()
}

export function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (raw === null || raw === undefined || raw === '') return fallback
  try {
    const parsed = JSON.parse(raw) as T
    return parsed === null || parsed === undefined ? fallback : parsed
  } catch {
    return fallback
  }
}

export function isUniqueConstraintError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error)
  return /UNIQUE constraint failed/i.test(message)
}
