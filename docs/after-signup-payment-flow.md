# Post-Signup Payment Flow & Paywall Implementation Guide

A reusable blueprint for SaaS products with **no free tier** (or a paid-only workspace): create the account, verify identity, send the user to billing, block product access until paid, activate access immediately after payment, and handle renewals, failures, cancellations, and team invites safely.

This document is stack-agnostic. The reference snippets use TypeScript + SQL, but the architecture works with Next.js, TanStack Start, Remix, SvelteKit, Laravel, Rails, Go, etc. Replace `provider` with your payment provider (Stripe, Dodo Payments, Paddle, Lemon Squeezy, etc.).

---

## 1. Outcome

After signup or login:

1. User authenticates (email + OTP, password, OAuth, magic link, etc.).
2. Account and workspace are created with `plan = 'NONE'`.
3. New owners without an invite go through a short **onboarding flow** first (role, goal, team size, delivery channels, workspace name). Each step is saved so progress survives refresh.
4. Finishing onboarding redirects to the **Billing** page (inside Settings or a dedicated billing route).
5. Every product route and mutation is locked until the workspace has both completed onboarding and an active paid plan.
6. Clicking any other app page or nav item redirects back to Onboarding or Billing.
7. User chooses a plan/interval and starts checkout.
8. On payment:
   - Payment provider webhook updates the subscription.
   - A return-to-app sync also checks the provider as a fallback.
   - `plan` becomes `PRO` / paid.
   - Full product access unlocks immediately.
9. User can manage the subscription from the customer portal.

```
Signup / OAuth / Login
        │
        ▼
Create/load user + workspace (plan = NONE, onboarding completed = false)
        │
        ▼
Server session cookie + /me payload
        │
        ▼
Client app gate
   │
   ├── active paid plan / self-hosted ──────────────► Normal app
   │
   ├── inactive + onboarding incomplete ────────────► /onboarding
   │                                                     │
   │                                     save each step via PATCH /api/onboarding
   │                                                     │
   │                                     finish: workspace name + completed=true
   │                                                     ▼
   └── inactive + onboarding complete ──────────────► Billing page (locked)
                                                         │
                                                         ▼
                                               Choose plan + interval
                                                         │
                                                         ▼
                                        POST /api/checkout (server)
                                                         │
                                                         ▼
                                         Provider hosted checkout
                                                         │
                                    ┌────────────────────┴────────────────────┐
                                    ▼                                         ▼
                           Provider webhook                           Return to billing page
                           (source of truth)                          (?checkout=success)
                                    │                                         │
                                    │                               POST /api/billing/sync
                                    │                                         │
                                    └──────────────────┬──────────────────────┘
                                                       ▼
                                         Update workspace subscription
                                                       ▼
                                         effectivePlan = PRO / ENTERPRISE
                                                       ▼
                                         /me returns active plan
                                                       ▼
                                       Guard unlocks app + billing UI updates
```

---

## 2. Data Model

Keep billing state on the workspace/account, not only on the user. A workspace can have members, and an invited teammate should inherit the workspace plan.

```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  email_verified_at INTEGER,
  auth_provider TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE workspaces (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  plan TEXT NOT NULL DEFAULT 'NONE',          -- NONE | PRO | ENTERPRISE
  subscription_status TEXT,                   -- ACTIVE | TRIALING | PAST_DUE | ON_HOLD | CANCELLED | EXPIRED | FAILED | REFUNDED
  current_period_end INTEGER,                 -- epoch ms
  cancel_at_period_end INTEGER NOT NULL DEFAULT 0,
  past_due_ends_at INTEGER,                   -- optional grace period
  provider_customer_id TEXT,
  provider_subscription_id TEXT UNIQUE,
  provider_product_id TEXT,
  first_paid_at INTEGER,
  last_payment_at INTEGER,
  last_event_at INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE workspace_members (
  workspace_id TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'OWNER',         -- OWNER | ADMIN | MEMBER
  created_at INTEGER NOT NULL,
  PRIMARY KEY (workspace_id, user_id)
);

CREATE TABLE workspace_onboarding (
  workspace_id TEXT PRIMARY KEY REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id TEXT,
  role TEXT,                                  -- freelancer | studio | agency | developer | other
  focus TEXT,                                 -- client_reviews | staging_qa | design_handoff | site_maintenance
  team_size TEXT,                             -- solo | 2_5 | 6_20 | 21_plus
  channels_json TEXT NOT NULL DEFAULT '[]',   -- JSON array of delivery channels
  completed_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- Existing workspaces created before onboarding shipped are treated as already onboarded.
INSERT OR IGNORE INTO workspace_onboarding
  (workspace_id, user_id, role, focus, team_size, channels_json, completed_at, created_at, updated_at)
SELECT id, NULL, NULL, NULL, NULL, '[]', created_at, created_at, created_at
FROM workspaces;

CREATE TABLE checkout_intents (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  interval TEXT NOT NULL,                     -- monthly | annual
  created_at INTEGER NOT NULL
);

CREATE TABLE webhook_receipts (
  webhook_id TEXT PRIMARY KEY,
  event_type TEXT,
  received_at INTEGER NOT NULL,
  processed_at INTEGER
);
```

Optional but recommended:

```sql
CREATE TABLE audit_events (
  id TEXT PRIMARY KEY,
  workspace_id TEXT NOT NULL,
  actor_user_id TEXT,
  actor_name TEXT,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  summary TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL
);
CREATE INDEX audit_events_workspace_idx ON audit_events(workspace_id, created_at DESC);
```

Rules:

- Store timestamps as epoch milliseconds or UTC timestamps consistently; pick one and never mix.
- Store provider IDs on the workspace so you can reconcile webhooks and portal sessions.
- Never store raw card data or provider secrets in the database.
- Make `provider_subscription_id` unique; handle reassignment carefully if the same customer starts a second subscription.

---

## 3. Plans, Entitlements, and Effective Plan

Do **not** trust a single `plan` column alone. Subscription status and period end matter. Compute an **effective plan** from the stored billing state every time.

### Plan tiers

```ts
type PlanTier = 'NONE' | 'PRO' | 'ENTERPRISE'

function normalizePlanTier(value: string | null | undefined): PlanTier {
  const v = (value ?? '').toUpperCase()
  if (v === 'ENTERPRISE') return 'ENTERPRISE'
  if (v === 'PRO' || v === 'STUDIO' || v === 'AGENCY') return 'PRO' // legacy aliases if needed
  return 'NONE'
}
```

### Effective plan rules

```ts
const DAY_MS = 86_400_000
const PAST_DUE_GRACE_MS = 7 * DAY_MS

function effectivePlan(workspace, now = Date.now(), env = process.env): PlanTier {
  // Optional: self-hosted / open-source edition bypass
  if (env.SELF_HOSTED === 'true') return 'PRO'

  const tier = normalizePlanTier(workspace.plan)
  if (tier === 'NONE') return 'NONE'

  const status = (workspace.subscription_status ?? '').toUpperCase()
  const periodEnd = typeof workspace.current_period_end === 'number'
    ? workspace.current_period_end
    : null

  if (tier === 'ENTERPRISE') {
    if (status === 'EXPIRED' || status === 'FAILED' || status === 'REFUNDED') return 'NONE'
    if (status === 'CANCELLED' && periodEnd !== null && periodEnd <= now) return 'NONE'
    if (periodEnd !== null && periodEnd <= now && status !== 'ACTIVE') return 'NONE'
    return 'ENTERPRISE'
  }

  if (status === 'ACTIVE' && periodEnd !== null && periodEnd > now) return 'PRO'

  if (status === 'PAST_DUE' || status === 'ON_HOLD') {
    const graceEnd = workspace.past_due_ends_at ?? (periodEnd !== null ? periodEnd + PAST_DUE_GRACE_MS : null)
    if (graceEnd !== null && graceEnd > now) return 'PRO'
  }

  if (status === 'CANCELLED' && Boolean(workspace.cancel_at_period_end) && periodEnd !== null && periodEnd > now) {
    return 'PRO'
  }

  return 'NONE'
}

function isPlanActive(plan: PlanTier): boolean {
  return plan === 'PRO' || plan === 'ENTERPRISE'
}
```

Important cases:

- **Trial** (`TRIALING` / `ON_TRIAL`): treat as active if your provider requires a payment method or you intentionally offer a trial.
- **Past due / on hold**: optionally allow a grace window (`PAST_DUE_GRACE_MS`) instead of locking immediately. Document the policy in UI copy.
- **Cancelled at period end**: keep access until `current_period_end`.
- **Expired / failed / refunded**: lock access.
- **Self-hosted**: if you offer a self-hosted build, bypass billing with an explicit env flag, not by setting every row to PRO.
- **Enterprise**: allow custom contracts; still handle expired/refunded states.

### Limits map

```ts
function limitsForPlan(plan: PlanTier) {
  if (plan === 'PRO' || plan === 'ENTERPRISE') {
    return {
      active: true,
      projects: null,          // null = unlimited
      notesPerMonth: null,
      integrations: null,
      team: true,
      apiKeys: true,
      screenshots: true,
      badge: false,
    }
  }
  return {
    active: false,
    projects: 0,
    notesPerMonth: 0,
    integrations: 0,
    team: false,
    apiKeys: false,
    screenshots: false,
    badge: true,
  }
}
```

Expose the computed result in your `/me` (or equivalent) response:

```ts
type MePayload = {
  isSelfHosted: boolean
  onboardingCompleted: boolean
  user: { id: string; name: string; email: string; emailVerified: boolean; authMethods?: { password: boolean; google: boolean } }
  workspace: {
    id: string
    name: string
    plan: PlanTier               // effective plan
    subscription: {
      status: string | null
      currentPeriodEnd: number | null
      cancelAtPeriodEnd: boolean
      firstPaidAt: number | null
      lastPaymentAt: number | null
      refundEligibleUntil: number | null
    }
  }
  usage: { projects: number; notesThisMonth: number; integrations: number }
  limits: ReturnType<typeof limitsForPlan>
  workspaces?: Array<{ id: string; name: string; plan: PlanTier; role: string }>
}
```

---

## 4. Signup Flow

### Email/password + OTP verification

1. `POST /api/auth/signup` validates name/email/password.
2. Create a user with `email_verified_at = NULL`; do **not** issue a session yet.
3. Issue a 6-digit OTP (hashed in DB, expires in 10 minutes, rate limited, attempt-limited).
4. Send the OTP email. If email delivery fails, return a clear retryable error.
5. `POST /api/auth/verify-otp` validates the OTP:
   - Mark `email_verified_at`.
   - Create workspace + owner membership if the user has none (plan = `NONE` on Cloud; `PRO` if self-hosted).
   - Create session cookie.
   - Return the `/me` payload.
6. **Client after verification**:
   - If invite applied or self-hosted → go to app.
   - Otherwise → navigate to **`/onboarding`**.
   - Keep signup/login pages free of pricing/paywall messaging: the product value is explained on landing pages, onboarding personalizes the workspace, and the paywall appears after onboarding.

### OAuth signup/login (Google, GitHub, etc.)

Callback logic:

1. Verify OAuth state/signature and PKCE.
2. Find existing OAuth link by provider account id.
3. Else find user by verified email and link OAuth securely.
4. Else create user + workspace + owner membership.
5. Create session cookie.
6. Compute `activePlan = effectivePlan(workspace, now)`.
7. Redirect:
   - Pending invite not applied → invite page.
   - Plan inactive and not self-hosted → `/onboarding` (the onboarding page itself forwards completed users to Billing).
   - Otherwise → `/app`.

### Existing users logging in

- Login always sets a session, even if the workspace is inactive. The app guard redirects incomplete accounts to `/onboarding` and onboarded inactive accounts to Billing.
- In the login/signup page's "already signed in" effect, check `/me`: active → `/app`; inactive and `!onboardingCompleted` → `/onboarding`; inactive and onboarded → Billing.

### Invites

- If an invited user joins a workspace, they inherit the workspace's plan.
- If a workspace is active Pro, the invited user gets product access immediately.
- If the invite belongs to an inactive workspace, still redirect to Billing after accepting.

### Self-hosted bypass

- `SELF_HOSTED=true` → `effectivePlan` returns `PRO` for every workspace, no payment required.
- Show an explicit "Self-hosted (MIT) — all features unlocked" state on Billing and Settings.

---

### Onboarding flow (before paywall)

A short, saved, multi-step onboarding flow sits between signup and Billing. It should feel like part of the product setup, not a sales pitch.

**Recommended steps (5 screens):**

1. **About you** — role: freelancer, web studio, agency, developer, other.
2. **Your goal** — primary use case: client reviews, staging QA, design handoff, ongoing improvements.
3. **Your team** — team size: just me, 2–5, 6–20, 21+.
4. **Delivery** — channels: email, Slack, Google Chat, Linear, GitHub, Notion, Jira (multi-select, default email).
5. **Workspace** — editable workspace name + summary of previous answers, final button "Finish setup".

**Flow requirements:**

- `/onboarding` is a standalone authenticated route (outside the `/app` app shell).
- On load:
  - Not signed in → `/login`.
  - Active plan or self-hosted → `/app`.
  - `onboardingCompleted === true` → Billing page.
  - Otherwise load saved answers and resume at the first unanswered step.
- Each "Continue" saves that step's answer to the server (`PATCH /api/onboarding`) so refresh/back works and progress survives devices.
- Allow going back to prior steps; never allow jumping ahead to incomplete steps.
- Final step saves workspace name + `completed: true` and navigates to Billing with `welcome=1`.
- Record `onboarding.completed` in the audit log; if workspace name changed, record `workspace.updated`.
- Use real radio/checkbox inputs inside styled labels for keyboard and screen-reader accessibility; show selected state and focus ring.
- Keep copy short: one question per screen, optional one-line subtext, no pricing/paywall copy on signup/login or inside onboarding.
- Responsive: left progress rail on desktop; compact progress bar + step count on mobile; options stack to one column.

**Reference API contract:**

```
GET /api/onboarding
→ {
  onboarding: {
    role: string | null,
    focus: string | null,
    teamSize: string | null,
    channels: string[],
    completedAt: number | null
  },
  workspaceName: string
}

PATCH /api/onboarding
body: {
  role?: string,
  focus?: string,
  teamSize?: string,
  channels?: string[],
  workspaceName?: string,
  completed?: boolean
}
```

Validation rules on `completed: true`: all required answers must exist (`role`, `focus`, `teamSize`, at least one channel) and workspace name must be 2–80 chars. Use upsert with `COALESCE`-style merge of existing row + patch.

**App guard interaction:**

```
hasAccess = selfHosted || plan is PRO/ENTERPRISE
needsOnboarding = !hasAccess && !onboardingCompleted
needsBilling = !hasAccess && onboardingCompleted && not on billing route
```

- `needsOnboarding` → redirect `/onboarding`.
- `needsBilling` → redirect Billing.
- Never render product pages while redirecting.

## 5. Client-Side Paywall Guard

The guard belongs in the authenticated app shell, above every app page. Do not implement it per page.

### Reference React/TanStack pattern

```tsx
function AppLayout() {
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const href = useRouterState({ select: (s) => s.location.href })

  const [me, setMe] = useState<Me | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    getUserMe()
      .then((result) => {
        if (!result) {
          navigate({ to: '/login', replace: true })
          return
        }
        setMe(result)
        setStatus('ready')
      })
      .catch(() => setStatus('error'))
  }, [navigate])

  const plan = me ? normalizePlan(me.workspace.plan) : 'NONE'
  const hasAccess = me ? me.isSelfHosted || plan === 'PRO' || plan === 'ENTERPRISE' : false
  const needsOnboarding = Boolean(me && !hasAccess && !me.onboardingCompleted)

  const tab = new URL(href, 'https://app.local').searchParams.get('tab')
  const onBillingPage = pathname === '/app/settings' && tab === 'billing'

  useEffect(() => {
    if (status !== 'ready' || !me) return
    if (hasAccess) return
    if (!me.onboardingCompleted) {
      navigate({ to: '/onboarding', replace: true })
      return
    }
    if (!onBillingPage) {
      navigate({ to: '/app/settings', search: { tab: 'billing' }, replace: true })
    }
  }, [status, me, hasAccess, onBillingPage, pathname, navigate])

  if (status === 'loading') return <BootScreen label="Opening your workspace..." />
  if (status === 'error') return <BootError onRetry={() => location.reload()} />

  // Block rendering the product outlet while redirecting
  if (needsOnboarding) return <BootScreen label="Finishing setup..." />
  if (!hasAccess && !onBillingPage) return <BootScreen label="Opening billing..." />

  return (
    <AppProvider me={me} refreshMe={refreshMe}>
      <AppChrome>
        <Outlet />
      </AppChrome>
    </AppProvider>
  )
}
```

### Behavior requirements

- If inactive user with incomplete onboarding opens any `/app/*` URL → redirect to `/onboarding`.
- If inactive user with completed onboarding opens `/app`, `/app/projects`, `/app/anything`, or a project detail URL directly → redirect to Billing.
- If inactive user clicks Inbox/Projects/other nav links → redirect back to Billing.
- While redirecting, do not render the destination page or fire its data requests.
- If inactive user is on Settings, force the Billing tab; clicking other Settings tabs redirects to Billing.
- Billing tab remains accessible; everything else is locked.
- Keep the top-level app nav and profile menu visible (or a simplified locked shell), but every link other than Billing must bounce back.
- After payment succeeds, call `refreshMe()` and update context state so the guard unlocks without a full reload.
- If `/me` returns plan `NONE` from stale cache after payment, call the billing sync endpoint and refresh again.

### Alternative: dedicated `/billing` route

If you prefer not to embed Billing inside Settings:

- Inactive users redirect to `/billing`.
- Any `/app/*` route while inactive renders a redirect to `/billing`.
- Billing layout can be a focused page with plan cards and account menu only.

The same guard logic applies; only the path changes.

---

## 6. Billing Page UI & Flow

A good paid-only Billing page should answer five things quickly:

1. **Current plan/status**: active, inactive, past due, cancelling, refund window.
2. **What happens next**: renew date, cancel date, grace period, or "Activate Pro to unlock".
3. **Usage**: projects, notes, integrations, team members.
4. **Plan choice**: monthly/annual toggle, price, features, Pro vs Enterprise vs self-host.
5. **Actions**: Activate/Get Pro, Manage billing, Sync status, Contact us.

Reference structure:

```tsx
function BillingPanel({ search }) {
  const { me, refreshMe, notify } = useAppContext()

  const [interval, setInterval] = useState<'monthly' | 'annual'>(search.interval ?? 'annual')
  const [checkoutBusy, setCheckoutBusy] = useState(false)
  const [portalBusy, setPortalBusy] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [notice, setNotice] = useState<Notice | null>(() => noticeFromQuery(search))
  const [checkoutError, setCheckoutError] = useState<string | null>(null)

  // Clear one-shot query flags after reading them
  useEffect(() => {
    if (!search.checkout && !search.welcome && !search.plan) return
    navigate({ to: billingPath, search: { tab: 'billing' }, replace: true })
  }, [])

  // On return from provider, sync once immediately and retry briefly
  useEffect(() => {
    if (search.checkout !== 'success' || me.isSelfHosted) return
    let cancelled = false

    async function runSync() {
      try { await syncBilling() } catch { /* webhook is source of truth */ }
      if (cancelled) return
      const fresh = await refreshMe()
      if (cancelled) return
      if (fresh && hasActivePlan(fresh)) {
        setNotice({
          tone: 'success',
          title: 'Subscription active',
          body: 'Your workspace is unlocked.',
        })
      }
    }

    void runSync()
    const timer = setTimeout(() => void runSync(), 3500)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [search.checkout])

  async function startCheckout(selectedInterval: 'monthly' | 'annual') {
    if (checkoutBusy) return
    setCheckoutBusy(true)
    setCheckoutError(null)
    try {
      const { checkoutUrl } = await createCheckout('pro', selectedInterval)
      window.location.assign(checkoutUrl)
    } catch (err) {
      if (isNotConfigured(err)) {
        setNotice({ tone: 'warning', title: 'Checkout is not configured', body: 'Nothing was charged.', showMail: true })
      } else {
        setCheckoutError(getErrorMessage(err))
      }
    } finally {
      setCheckoutBusy(false)
    }
  }

  async function openPortal() {
    if (portalBusy) return
    setPortalBusy(true)
    try {
      const { portalUrl } = await createPortal()
      window.location.assign(portalUrl)
    } catch (err) {
      setCheckoutError(getErrorMessage(err))
    } finally {
      setPortalBusy(false)
    }
  }

  async function syncNow() {
    if (refreshing) return
    setRefreshing(true)
    try {
      try { await syncBilling() } catch {}
      const fresh = await refreshMe()
      if (!fresh) return notify('Could not refresh your plan.', 'error')
      if (hasActivePlan(fresh)) {
        setNotice({ tone: 'success', title: 'Plan active', body: 'Your workspace is unlocked.' })
      } else {
        notify('Still inactive. If you just paid, wait a moment and try again.')
      }
    } finally {
      setRefreshing(false)
    }
  }

  // Render: notice → current plan → usage table → plan grid → self-host strip → portal/sync
}
```

### Notice states

Handle every return/cancel/error query param explicitly:

- `checkout=success` → "Payment received. Syncing your subscription..." with a "Sync status" action.
- `checkout=cancelled` → "Checkout cancelled. No charge was made."
- `checkout=unavailable` / provider not configured → "Checkout is not open yet. Nothing was charged." + email action.
- `checkout=error` → "We could not start checkout. Try again."
- `welcome=1` → "Activate Pro to open your workspace. Choose monthly or annual. Every payment includes a 7-day refund."
- Active after sync → "Pro is active. Your workspace is unlocked."
- Cancelling → "Cancels on [date]. You keep access until then."
- Past due/grace → "Payment issue. Access ends [grace date]."
- Refund window → "Refund eligible through [date]."

### Plan interval toggle

- Default to annual if that is your preferred default; preserve `?interval=` from signup.
- Annual card should show monthly-equivalent price and annual total (`$X/mo billed yearly · $Y/yr`).
- Make the selected interval obvious with `aria-pressed`.
- Do not send price/amount to the server for checkout; send only plan + interval and map server-side.

### Feature locks outside Billing

If non-Billing product pages are locked, also check plan-gated features inside Settings or other areas:

- Team invites → locked on `NONE`.
- Integrations/API keys/agent access → locked on `NONE`.
- Show upgrade notice linking to Billing.
- After upgrade, components that cached "Pro only" state should re-read `/me` (or context) so they unlock without a refresh.

---

## 7. Checkout Creation API

Endpoint: `POST /api/checkout` (authenticated session or bearer token; same-origin check for cookie auth).

```ts
const checkoutSchema = z.object({
  plan: z.enum(['pro']),
  interval: z.enum(['monthly', 'annual']),
})

export async function createCheckout(request: Request): Promise<Response> {
  const session = await requireSession(request)
  assertSameOrigin(request) // skip origin check for agent bearer tokens

  const body = checkoutSchema.parse(await request.json())
  const productId = productIdForInterval(body.interval) // server-side env mapping
  const appUrl = getAppUrl()

  const checkout = await provider.checkoutSessions.create({
    product_cart: [{ product_id: productId, quantity: 1 }],
    return_url: `${appUrl}/app/settings?tab=billing&checkout=success`,
    cancel_url: `${appUrl}/app/settings?tab=billing&checkout=cancelled`,
    customer: { email: session.user.email, name: session.user.name },
    metadata: {
      plan: body.plan,
      interval: body.interval,
      workspaceId: session.workspace.id,
      userId: session.user.id,
    },
    // Optional provider features:
    feature_flags: { allow_discount_code: true, allow_tax_id: true },
  })

  // Optional: cache latest session id in KV for immediate sync after return
  await cache.set(`checkout_session:${session.workspace.id}`, checkout.session_id, { ttlSeconds: 86400 })

  return jsonResponse({ checkoutUrl: checkout.url })
}
```

Checklist:

- Map `(plan, interval)` to provider product IDs on the server via env vars. Never accept an amount from the client.
- Scope checkout metadata to the current workspace + user.
- Return URL and cancel URL point at Billing, not a random home page.
- Handle provider-not-configured / missing env with a clear 503 `not_configured` error, not a generic 500.
- If using a customer portal, also return to Billing.
- Rate-limit checkout creation if needed; don't create unlimited sessions in a loop.
- Log checkout-start audit events if you have audit history.

---

## 8. Webhooks: Source of Truth

Webhooks are the source of truth. The return-page sync is only a fast-path/fallback.

### Handler requirements

1. Read the **raw request body** (do not parse JSON first).
2. Verify signature using provider SDK; reject invalid signatures with 400/401.
3. Insert receipt into `webhook_receipts` with `ON CONFLICT DO NOTHING`; if already seen, return 200 `{ duplicate: true }`.
4. Parse event type and data.
5. Resolve the workspace:
   - Prefer `metadata.workspaceId`.
   - Fallback: `provider_subscription_id`, then `provider_customer_id`.
6. Apply update idempotently.
7. Mark receipt processed, send emails (non-fatal), write audit event, return 200 quickly.
8. On unexpected error, return 5xx so the provider retries; do not mark receipt as processed before successful handling.

### Event mapping

Map provider event names into your internal statuses:

| Provider event family | Internal status | Access |
|---|---|---|
| subscription active / renewed | `ACTIVE` | allow |
| trial started | `TRIALING` | allow if policy says so |
| past due / on hold / payment failed | `PAST_DUE` / `ON_HOLD` | allow during grace, else lock |
| cancelled at period end | `CANCELLED` + `cancel_at_period_end = 1` | allow until period end |
| expired / failed / refunded | `EXPIRED` / `FAILED` / `REFUNDED` | lock |
| payment succeeded | update `last_payment_at`, `first_paid_at` | keep active |

### Update logic

```ts
async function applySubscriptionEvent(eventType: string, data: Record<string, unknown>) {
  const workspace = await findWorkspaceForEvent(data)
  if (!workspace) return false
  if (normalizePlanTier(workspace.plan) === 'ENTERPRISE') return true // don't clobber contracts

  const now = Date.now()
  const mappedStatus = mapStatus(data.status, eventType)
  const periodEnd = toEpochMs(data.current_period_end) ?? toEpochMs(data.next_billing_date)
  const cancelAtPeriodEnd = Boolean(data.cancel_at_period_end)
  const tier = planTierForProductId(data.product_id) ?? 'PRO'

  const keepsAccess =
    mappedStatus === 'ACTIVE' ||
    mappedStatus === 'TRIALING' ||
    mappedStatus === 'PAST_DUE' ||
    mappedStatus === 'ON_HOLD' ||
    (mappedStatus === 'CANCELLED' && periodEnd !== null && periodEnd > now)

  const nextPlan = keepsAccess ? tier : 'NONE'
  const effectivePeriodEnd = periodEnd ?? (keepsAccess ? now + 30 * 86_400_000 : workspace.current_period_end)
  const isPayment = eventType.includes('renewed') || eventType.includes('active')

  await db.run(
    `UPDATE workspaces SET
       plan = ?,
       provider_customer_id = COALESCE(?, provider_customer_id),
       provider_subscription_id = COALESCE(?, provider_subscription_id),
       provider_product_id = COALESCE(?, provider_product_id),
       subscription_status = ?,
       current_period_end = ?,
       cancel_at_period_end = ?,
       past_due_ends_at = ?,
       first_paid_at = CASE WHEN ? THEN COALESCE(first_paid_at, ?) ELSE first_paid_at END,
       last_payment_at = CASE WHEN ? THEN ? ELSE last_payment_at END,
       last_event_at = ?
     WHERE id = ?`,
    nextPlan,
    customerId,
    subscriptionId,
    productId,
    mappedStatus,
    effectivePeriodEnd,
    cancelAtPeriodEnd ? 1 : 0,
    pastDueEndsAt,
    isPayment ? 1 : 0,
    now,
    isPayment ? 1 : 0,
    now,
    now,
    workspace.id,
  )

  await recordAuditEvent({
    workspaceId: workspace.id,
    action: 'billing.subscription_updated',
    summary: nextPlan === 'NONE'
      ? `Billing status updated to ${mappedStatus}`
      : `Plan updated to ${nextPlan} (${mappedStatus})`,
    metadata: { eventType, plan: nextPlan, status: mappedStatus },
  })

  // Send confirmation/receipt emails without failing the webhook.
  return true
}
```

Do not let email failures or audit failures fail the webhook response.

### Reassigning subscriptions

If a customer starts a new subscription that replaces an old one:

- Clear old subscription id on conflicting workspace(s) first.
- Mark old workspace `NONE`/`EXPIRED` only when appropriate.
- Keep the update path deterministic and idempotent.

---

## 9. Billing Sync Fallback

Endpoint: `POST /api/billing/sync` (session-authenticated, same-origin).

Purpose: when the user returns from checkout before the webhook arrives, look up their latest checkout/subscription with the provider and apply the latest state.

```ts
export async function syncBilling(request: Request): Promise<Response> {
  const session = await requireSession(request)
  assertSameOrigin(request)

  const workspace = session.workspace
  if (!workspace.provider_subscription_id && !workspace.provider_customer_id) {
    // Optionally look up the cached checkout session id from KV and fetch that session.
    return jsonResponse({ synced: false })
  }

  const subscription = await provider.subscriptions.fetch(
    workspace.provider_subscription_id ?? workspace.provider_customer_id,
  )

  // Treat sync as a synthetic webhook event and apply idempotently.
  await applySubscriptionEvent('billing.sync', normalizeProviderPayload(subscription))

  return jsonResponse({ synced: true })
}
```

Sync endpoint rules:

- Only operate on the current user's workspace (never accept a workspace id from the client).
- Be idempotent; it can run multiple times.
- Do not mark webhook receipts or create duplicate emails for sync runs; pass `skipEmail: true`.
- After sync, client calls `/me` again to refresh plan state.

---

## 10. Customer Billing Portal

Endpoint: `POST /api/billing/portal`

- Requires a `provider_customer_id`; if missing, return a helpful error ("No billing account yet").
- Create provider portal session with `return_url` pointing back to Billing.
- Redirect the browser to the portal URL.
- Portal manages payment method, invoices, cancellation, and plan changes.

---

## 11. Server-Side Enforcement (Defense in Depth)

The UI guard is UX, not security. Enforce entitlements on the server too.

### Middleware pattern

Every authenticated app API should:

1. Validate origin for cookie-auth mutations (allow bearer tokens without origin).
2. Require session / bearer auth.
3. Resolve workspace membership + role.
4. Compute `effectivePlan(workspace, now)`.
5. Return `402` for inactive workspace actions with a machine-readable code.

```ts
const SUBSCRIPTION_REQUIRED_MESSAGE =
  'Activate Pro to unlock your workspace.'

function planLimit(message = SUBSCRIPTION_REQUIRED_MESSAGE) {
  return new HttpError(402, 'subscription_required', message, { upgrade: true })
}

async function withApp(request: Request, handler: (ctx: AppContext) => Promise<Response>) {
  if (request.method !== 'GET' && !hasBearerAuth(request) && !isSameOrigin(request, getAppUrl())) {
    throw new HttpError(403, 'invalid_origin', 'Invalid request origin.')
  }
  const session = await requireSession(request)
  const now = Date.now()
  const plan = effectivePlan(session.workspace, now)
  const limits = limitsForPlan(plan)
  return handler({ request, session, workspace: session.workspace, plan, limits, now })
}
```

Then in routes:

```ts
export async function listNotes(request: Request) {
  return withApp(request, async ({ workspace, limits }) => {
    if (!limits.active) throw planLimit()
    const rows = await db.all('SELECT * FROM notes WHERE workspace_id = ?', workspace.id)
    return jsonResponse({ notes: rows })
  })
}

export async function createProject(request: Request) {
  return withApp(request, async ({ workspace, limits, now }) => {
    if (!limits.active) throw planLimit()
    if (limits.projects !== null && await countProjects(workspace.id) >= limits.projects) {
      throw planLimit(`Your plan includes ${limits.projects} active projects.`)
    }
    // create project...
  })
}
```

Enforce on:

- All create/update/delete mutations.
- Sensitive reads (notes, screenshots, exports, API keys, audit logs if paid-only).
- Agent/MCP/bearer token authentication: reject inactive workspaces.
- Background jobs: check effective plan at execution time, not only at enqueue time.

Client error handling: when `ApiError` has `status === 402` or `upgrade === true`, show upgrade UI or redirect to Billing. Also handle stale plan state by refreshing `/me`.

### Invited members

- Membership gives access to the workspace; access is governed by the workspace plan.
- Do not accidentally require each member to pay individually.

---

## 12. Audit Logging

Use an append-only table and a best-effort helper. Never block a successful mutation because logging failed.

```ts
export async function recordAuditEvent(input: {
  workspaceId: string
  actor?: { id?: string; name?: string; email?: string } | null
  action: string
  summary: string
  targetType?: string | null
  targetId?: string | null
  metadata?: Record<string, unknown>
  createdAt?: number
}) {
  try {
    await db.run(
      `INSERT INTO audit_events (id, workspace_id, actor_user_id, actor_name, actor_email, action, target_type, target_id, summary, metadata_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      randomId('evt'),
      input.workspaceId,
      input.actor?.id ?? null,
      input.actor?.name ?? null,
      input.actor?.email ?? null,
      input.action,
      input.targetType ?? null,
      input.targetId ?? null,
      input.summary.slice(0, 300),
      JSON.stringify(input.metadata ?? {}).slice(0, 4000),
      input.createdAt ?? Date.now(),
    )
  } catch (error) {
    console.warn('audit_event_failed', { action: input.action, message: String(error) })
  }
}
```

Suggested events:

- `profile.updated`, `workspace.updated`, `workspace.created`
- `billing.subscription_updated`, `checkout.started`
- `project.created|updated|deleted`
- `review_link.created|revoked`
- `note.resolved|reopened|replied`
- `integration.connected|removed`
- `team.invited|invite_revoked|role_changed|member_removed`
- `api_key.created|revoked`

UI:

- Settings → Audit tab.
- Use a **table**, not cards: Time | Actor (name + email) | Event | Type.
- Latest N events (e.g. 100), refresh button, loading/error/empty states.
- Filter client-side or server-side by action/actor later if needed.

---

## 12b. Drop-off & Churn Emails

Send reminders when a verified user drops out before becoming a paying customer. Keep each reminder idempotent via `email_logs.idempotency_key` so a refresh, cancel return, or hourly cron never spams the same user.

### Two drop-off stages

1. **Onboarding abandoned**
   - Trigger: email verified, workspace inactive, onboarding row missing or `completed_at IS NULL`.
   - Immediate trigger: onboarding page sends `navigator.sendBeacon('/api/onboarding/abandon')` on `pagehide` once the user has started answering.
   - Backup trigger: hourly scheduled job sends after a 1-hour threshold.
   - Email: "Finish setting up your workspace" → button back to `/onboarding`.
   - Idempotency key: `dropoff_onboarding:<workspaceId>`.

2. **Payment abandoned**
   - Trigger: onboarding completed, effective plan still `NONE`, and either 1 hour passed or user returned from a cancelled checkout.
   - Immediate trigger: Billing detects `?checkout=cancelled` and calls `POST /api/billing/abandon`.
   - Backup trigger: hourly scheduled job sends after 1 hour (and at least 30 minutes after the latest `checkout_intents` row).
   - Copy adapts: if a checkout intent exists → "Your checkout wasn't completed — no charge was made"; otherwise → "Activate your workspace".
   - Idempotency key: `dropoff_payment:<workspaceId>`.

### Active-customer churn emails

Keep handling subscription lifecycle webhooks separately:

- Payment failed / past due / on hold → payment update email with grace date.
- Cancelled at period end → cancellation email with access-end date.
- Expired / failed → subscription-ended email with reactivate + self-host links.
- Refund succeeded → refund confirmation email.

Webhook emails should be transactional (no unsubscribe needed); onboarding/payment reminders should include `List-Unsubscribe` headers and respect `marketing_unsubscribed_at`.

### Rules

- Only email the workspace owner, only if `email_verified_at` is set and not unsubscribed.
- Skip active/self-hosted workspaces.
- Record audit events (`email.onboarding_reminder_sent`, `email.payment_reminder_sent`) only when a new email is actually sent.
- Schedule the safety net in the same cron as onboarding drip emails using `Promise.allSettled`.
- Test with a plus-address inbox: verify OTP, trigger a drop-off, confirm email delivery, then repeat the trigger and confirm no duplicate send.

---

## 13. Settings & Account UI Pattern (Optional but Recommended)

Consolidate account/admin features into one Settings area with a left tab nav and a single content pane. Keep it flat: fewer borders, no card overload.

Suggested tabs:

- **Profile**: display name (editable), email (read-only, provider-managed), sign-in method.
- **Workspace**: workspace name (owner/admin editable), plan badge, usage table.
- **Billing**: current plan/status, usage table, plan options, portal/sync.
- **Members**: invite form, members table, pending invites table.
- **Integrations**: channels/apps table, expandable config rows.
- **API keys**: create form, keys table, endpoint/snippet reference.
- **Audit**: activity table.

Account menu:

- Put user avatar/name in the sidebar footer and mobile top bar.
- Clicking opens a menu with **Profile settings** and **Sign out**.
- Remove standalone "View site" and "Sign out" sidebar links unless explicitly needed.
- Old routes (`/app/billing`, `/app/team`, `/app/integrations`) redirect to the matching Settings tab and preserve search params (especially checkout return flags).

Keep copy short. For every control, name the outcome: e.g. "Save profile", "Activate Pro", "Sync status", "Manage billing", "Send invite".

---

## 14. Edge Cases & Race Conditions

Check every one of these:

- **Webhook arrives before return redirect** → sync should no-op or return already active; `/me` refreshes active.
- **Return redirect arrives before webhook** → sync fetches provider state; if provider not ready, retry once after ~3s; show "Sync status" button.
- **User refreshes mid-onboarding** → answers saved per step; resume at first unanswered step.
- **Existing workspaces before onboarding shipped** → backfill migration marks them `completed_at` so lapsed customers go to Billing, not onboarding.
- **Active user opens `/onboarding`** → redirect `/app`.
- **User refreshes success URL** → one-shot query flags cleared with `replace: true`; no duplicate charges.
- **User closes tab after paying** → webhook already activated workspace; next login sees active plan.
- **Duplicate webhooks** → receipt dedupe + idempotent update.
- **Out-of-order webhooks** → compare `last_event_at` / period end if provider sends timestamps; avoid downgrading active to stale cancelled state.
- **Cancelled at period end** → keep access until period end; UI says "Cancels on [date]".
- **Past due / grace period** → define explicit grace policy; show warning UI; lock after grace ends.
- **Refund** → update status/plan; optionally keep access until refund processed date per policy.
- **Expired subscription** → effectivePlan returns `NONE`; guard redirects to Billing; server returns 402.
- **Upgrade from inactive while already on Billing** → after sync/refresh, guard unlocks; nav works immediately.
- **Enterprise contract** → never overwrite with standard subscription webhook logic unless explicitly intended.
- **Self-hosted** → bypass billing consistently in `/me`, server middleware, and UI.
- **Workspace switching** → `/me` must reflect the selected workspace's plan; guard recomputes on workspace change.
- **Invited member on inactive workspace** → locked to Billing until workspace owner activates.
- **Invited member on active workspace** → full access without personal payment.
- **Stale `/me` after payment in another tab** → refresh on focus or when entering app routes; show sync action.
- **Provider not configured** → checkout returns 503/not_configured; UI explains nothing charged and offers email/contact.
- **Session expires while on Billing** → 401 redirects to login; return path can preserve plan/interval.
- **Rate limiting** → signup, OTP verify, checkout creation, portal creation.
- **Mobile** → Settings nav scrolls/wraps, tables scroll horizontally, lock redirects work on narrow screens.
- **Accessibility** → status pills aren't color-only; buttons have clear names; modal focus trap; `aria-pressed` on interval toggle; tables have `<th scope="col">`.

---

## 15. Testing Plan

### Unit tests

- `normalizePlanTier`: legacy aliases, null/empty, unknown.
- `effectivePlan`:
  - NONE → inactive.
  - ACTIVE + future period end → PRO.
  - ACTIVE + expired period end → NONE.
  - PAST_DUE within grace → PRO; after grace → NONE.
  - CANCELLED + cancel_at_period_end + future end → PRO; past end → NONE.
  - EXPIRED/FAILED/REFUNDED → NONE.
  - SELF_HOSTED=true → PRO even when plan NONE.
  - ENTERPRISE active/expired/cancelled.
- `limitsForPlan`: inactive limits are zero/false; active limits unlimited/true.

### Integration / API tests

1. Signup creates unverified user; no session cookie before OTP.
2. Wrong OTP fails; valid OTP creates workspace `NONE`, session cookie, returns `/me` with inactive limits.
3. Inactive workspace:
   - list/create project returns 402 with `upgrade: true`.
   - create note/integration/team/token returns 402.
4. Checkout endpoint:
   - requires auth/same origin.
   - missing provider config returns 503/not_configured.
   - passes server-mapped product ID and workspace metadata.
   - return/cancel URLs point to billing.
5. Webhook:
   - invalid signature → 400.
   - valid signature updates workspace plan/status/period.
   - duplicate webhook id → 200 duplicate, no double email/audit mutation.
   - unknown workspace → handled safely without crashing.
6. Sync endpoint:
   - inactive workspace with provider subscription gets updated.
   - idempotent when run twice.
   - cannot sync another workspace.
7. Audit:
   - events written for profile/workspace/project/team/token/billing changes.
   - audit list is workspace-scoped.
8. Portal:
   - returns portal URL when customer id exists.
   - helpful error when no subscription/customer.

### Browser / E2E checks

- Fresh signup → verify → lands on Onboarding (not app, not Billing).
- Complete all onboarding steps → workspace name saved → lands on Billing with welcome notice.
- Refresh after step 2 → resumes at step 3 with prior answers intact.
- Active user opening `/onboarding` → redirected to app.
- Onboarded inactive user opening `/onboarding` → redirected to Billing.
- Incomplete inactive user clicking Inbox/Projects/direct URL → redirects to Onboarding.
- Onboarded inactive user clicking Inbox/Projects/direct URL → redirects to Billing.
- Onboarded inactive user clicking other Settings tabs → redirects to Billing.
- Complete test-mode checkout → return → sync → app unlocks.
- Reload after payment → still unlocked.
- Login as inactive user → lands on Billing.
- Login as active user → lands on app.
- Profile menu open → Profile settings works; Sign out returns to login.
- Cancel checkout → notice shows cancelled, still locked.
- Mobile viewport: nav and settings tabs usable; no overflow.
- Audit table shows recent actions.

### Deployment checklist

- Add migration(s) and apply to production before deploying code that writes to new tables (or ensure writes are failure-tolerant).
- Configure provider product IDs, API key, webhook secret, portal settings, and APP_URL.
- Register webhook URL in provider dashboard with required events.
- Verify webhook signature using test mode.
- Confirm return/cancel/portal URLs are allowlisted if provider requires it.
- Test one real/test-mode payment end-to-end and confirm plan activation.
- Confirm all app routes are locked for inactive workspaces via both UI and API.
- Confirm self-hosted bypass and enterprise path behave as intended.

---

## 16. Provider-Agnostic Checklist

For your payment provider integration, you need:

- [ ] API key + environment (`test` vs `live`) validated at startup.
- [ ] Product ID env vars per plan/interval.
- [ ] Checkout session creation with metadata `{ workspaceId, userId, plan, interval }`.
- [ ] Return URL + cancel URL → Billing page.
- [ ] Webhook verification using raw body + signature headers.
- [ ] Webhook receipt dedupe table.
- [ ] Event mapping table for active/renewed/trial/past_due/hold/cancel/expire/refund.
- [ ] Idempotent workspace update query.
- [ ] Customer portal session creation with return URL → Billing.
- [ ] Sync fallback endpoint to fetch subscription state on return.
- [ ] Billing emails (active, renewal, failed payment, cancelled, refund) sent non-fatally.
- [ ] Audit events for billing changes.
- [ ] Test-mode end-to-end run.

---

## 17. Research Notes: How Others Handle Post-Signup Paywalls

There are four common patterns:

1. **Hard paywall at signup / straight to checkout** — common for paid-only B2B tools. The user creates an account and is immediately sent to plan selection/checkout, often without seeing the app. High intent, but can hurt when users need to see value first.
2. **Onboarding first, paywall after** — user answers onboarding questions or sees a short product preview, then pays. Works well when setup/context makes the purchase obvious.
3. **Reverse trial** — full Pro access for 7–14 days, then downgrade to free/limited. Strong product-led growth pattern, but generally assumes a useful free tier to fall back to. Benchmarks often land far below hard-paywall conversion per paywall view, while freemium has much higher signup volume.
4. **Freemium / feature gates** — free tier forever, upgrade at limits. Highest signup volume, lowest conversion rate; usually wrong for products with meaningful per-user infrastructure cost and no free tier.

For a no-free-tier product where workspace state and billing live on the account:

- **Signup → verify → onboarding → Billing page → locked app → pay → unlock** gives the user context and personalization before the paywall without giving away the product.
- The simpler hard-paywall variant **Signup → verify → Billing page → locked app → pay → unlock** also works; use onboarding-first when signup-to-checkout drop-off is high or the product needs workspace setup context.
- If signup-to-checkout drop-off is high, test:
  - a shorter plan chooser with fewer feature bullets,
  - showing monthly/annual price with a 7-day refund guarantee above the fold,
  - a full-screen Billing page with no side navigation escape points,
  - or a time-boxed reverse trial later (with a clear downgrade state).

Avoid letting inactive users browse the product unless you intentionally add a trial or free tier. Once you do, every feature gate must be enforced on the server too.
