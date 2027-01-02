export function waitUntil(promise: Promise<unknown>): void {
  void promise
}

export const env: Record<string, unknown> = {
  APP_URL: 'https://pinloom.morrowoodstudio.dev',
  SELF_HOSTED: 'false',
  EMAIL_FROM: 'pinloom@morrowoodstudio.dev',
  EMAIL_FROM_NAME: 'Pinloom',
  UNSUBSCRIBE_SECRET: 'test-unsub-secret',
  DODO_PAYMENTS_ENVIRONMENT: 'test_mode',
  DODO_PAYMENTS_API_KEY: 'dodo_test_12345',
  DODO_PAYMENTS_WEBHOOK_KEY: '',
  DODO_PRO_LIFETIME_PRODUCT_ID: 'pdt_pro_lifetime',
  DODO_PRO_MONTHLY_PRODUCT_ID: 'pdt_pro_monthly',
}
