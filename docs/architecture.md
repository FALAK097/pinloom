# Pinloom architecture

**Status:** Phase 0 implemented for the landing site + checkout route; Phase 1 widget/app design is the contract below.
**Research backing:** [Tech research](./research/03-stack-dodo-composio-widget.md).

---

## 1. Principles

1. **The widget is a guest.** It must never make a client’s site slower, uglier, or less private. Hard size budget, Shadow DOM, lazy chunks, opt-in capture.
2. **The studio owns the page.** No proxy of the client site. The embed runs on the real domain, behind the studio’s own auth/tunnel/staging setup.
3. **The client never gets an account.** Signed review links are the identity; a name/email is optional metadata for replies.
4. **One loop, one record.** A note, its captured context, its thread, its delivery receipts and its fix packet are one record with one lifecycle: draft → sent → open → resolved.
5. **Billing and integrations are optional modules.** Self-hosters can run the core loop with email + direct webhooks and no Dodo/Composio keys.
6. **No LLM in the delivery path.** Composio actions are deterministic allow-listed presets. Agent handoff is explicit and human-initiated.

---

## 2. Repository layout

```
pinloom/
├─ apps/web/                        TanStack Start app (landing now; dashboard/API later)
│  ├─ src/routes/
│  │  ├─ __root.tsx                 document shell, meta, 404
│  │  ├─ index.tsx                  landing page + JSON-LD + checkout return notice
│  │  ├─ docs.tsx                   docs / contract
│  │  ├─ brand.tsx                  brand sheet
│  │  ├─ privacy.tsx, terms.tsx     legal
│  │  └─ api/checkout.ts            Dodo checkout session creator
│  ├─ src/components/               Brand, header/footer, Hero, InteractiveDemo, sections, pricing/checkout, icons
│  ├─ src/lib/                      site constants, pricing table, billing.server.ts
│  ├─ src/styles/                   landing.css, demo.css, docs.css + styles.css tokens
│  ├─ public/                       favicon, logo mark, OG image, apple-touch-icon, manifest, robots, llms.txt, sitemap
│  ├─ cloudflare.config.ts          Worker: pinloom, entrypoint @tanstack/react-start/server-entry
│  └─ vite.config.ts                cloudflare → tailwind → tanstackStart → react
├─ docs/                            brand, architecture, roadmap, research/
├─ .github/workflows/ci.yml         typecheck + build
├─ .env.example / apps/web/.dev.vars.example
└─ package.json / pnpm-workspace.yaml
```

Planned additions (Phase 1+): `packages/widget`, `packages/mcp`, `packages/shared` (Zod schemas/types), `apps/web/src/routes/api/v1/*`, `apps/web/src/server/*`, `migrations/*`.

---

## 3. Stack decisions

| Decision | Choice | Why / notes |
|---|---|---|
| Web framework | **TanStack Start 1.170.3**, TanStack Router 1.172.1, React 19.3, Vite 8.4 | User requirement: no Next.js. One Worker for SSR + server routes; file-based routing. |
| Styling | **Tailwind CSS v4** + hand-written CSS layers | Tokens in `@theme`; landing/demo/docs styles split for maintainability. |
| Fonts | Fontsource variable packages, self-hosted | Bricolage Grotesque, Instrument Sans, Geist Mono; no external font requests. |
| Icons | Lucide React + custom one-color GitHub SVG | Lucide 1.96 removed brand marks. |
| Cloudflare build | `@cloudflare/vite-plugin@2.2.3`, `cf` CLI 1.4, `cloudflare.config.ts` | **Important:** plugin 2.2.3 no longer reads `wrangler.jsonc`; build fails with “Found wrangler.jsonc but no cloudflare.config.ts”. Use `cf deploy --prebuilt` after `vite build`, not `wrangler deploy` against a source config. |
| Billing | **Dodo Payments 2.68** | Hosted checkout, merchant of record, subscriptions, tax, PPP; optional for self-hosters. |
| Integrations | **Composio 0.36** (Phase 3) + direct email/Slack/Google Chat | Direct webhooks first; Composio for OAuth apps. |
| Widget | Vanilla TypeScript, open Shadow DOM, IIFE | No framework runtime in critical path; 15 kB gzip budget. |

### 3.1 Cloudflare config

`apps/web/cloudflare.config.ts` is generated/maintained by `cf` and declares the worker name, compatibility date/flags, entrypoint and `APP_URL` binding. `vite build` emits deployment output under `.cloudflare/`; `cf deploy --prebuilt` uploads it. Do not add a `wrangler.jsonc` alongside it.

```ts
import { bindings, defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'pinloom',
    compatibilityDate: '2026-12-28',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    observability: { enabled: true },
    env: { APP_URL: bindings.text('https://pinloom.dev') },
  },
})
```

Secrets are not stored in this file. Add them with the `cf` CLI / Cloudflare dashboard (or `.dev.vars` locally for `vite dev`). See §7.

---

## 4. Landing site and interactive demo (Phase 0)

- `src/routes/index.tsx` composes sections; `head()` supplies canonical/meta/JSON-LD `SoftwareApplication` with the three offers.
- **Interactive demo** (`InteractiveDemo.tsx`) is a high-fidelity React prototype, not the production widget. It models:
  - A fake client site (“Marlow & Moss”) with eight selectable targets and selector metadata.
  - Pointer picking (`pl-pickable` hover/active label, keyboard Enter/Space), composer with type chips and validation, drafts, pins, send, delivery receipt, resolve/reopen, agent handoff tab and clipboard copy.
  - “Run a sample review” and “Start over”; an `aria-live` announcement region; no network calls; all state local.
- **Checkout** (`CheckoutButton.tsx` + `/api/checkout`): monthly/annual toggle updates displayed prices from `src/lib/pricing.ts`; paid CTAs POST `{plan, interval}`. The route validates same-origin, body size (2 KB), Zod schema, a per-IP in-isolate limit (8/min), then calls Dodo `checkoutSessions.create`. If env is missing it returns `503 {error:"not_configured"}`, and the UI portals a founding-studios dialog to `document.body` (never inside a transformed card).
- **Checkout return notice:** an inline script reads `?checkout=success|cancelled`, shows a status toast, strips the query param. It does not fulfil anything. Phase 2 reconciles real entitlements via webhook.

### 4.1 Pricing data

`apps/web/src/lib/pricing.ts` is the single source of truth for display. Dodo product IDs map 1:1 via env; webhooks must map product ID → plan/interval server-side, never trust client-sent price data.

---

## 5. Phase 1 widget design (`packages/widget`)

### 5.1 Artifacts and budgets

| Artifact | Contents | Loaded when | Budget (gzip) |
|---|---|---|---|
| `widget.js` (initial IIFE) | bootstrap, launcher (hidden until review mode), pointer picker, selector engine, small state store | deferred on host page | **≤ 15 kB** (hard CI cap) |
| composer chunk | textarea, type chips, validation, tray UI | reviewer clicks / review mode opens | ≤ 8 kB target |
| capture chunk | DOM snapshot + optional screenshot library | reviewer opts into screenshot | ≤ 15 kB target; lazy |
| review tray chunk | round list, send state, status page preview | panel opens | ≤ 8 kB target |

No Preact/React in the initial bundle. If state complexity grows, a tiny signal/store is fine; do not add a framework runtime.

### 5.2 Isolation and host-page compatibility

- Single custom element host appended to `document.documentElement`; open `attachShadow({ mode: 'open' })`. All styles live in Constructable Stylesheets inside the shadow root.
- Host page CSS cannot target internals (except via inherited custom properties); widget CSS cannot leak out. Do not set global body/html styles, do not add `!important` resets outside the shadow root.
- Respect safe-area insets on mobile; launcher offset configurable; z-index within shadow root high but toggleable; Escape always exits; focus returns to previously focused host element.
- No DOM mutation outside the shadow host; selection outline is drawn by a shadow overlay/portal layer positioned via `getBoundingClientRect()`, **not** by setting `outline` on the host element. (The landing demo uses host outlines because it is a prototype; the real widget uses an overlay so it never changes host styles.)
- Reduced motion: disable transitions; high-contrast support; keyboard-only picking via focusable overlay targets (`Tab` cycles elements, `Enter` selects, `Esc` cancels).
- Same-origin iframes may be traversed; cross-origin iframes are not. Document this.

### 5.3 Picking and selector strategy

1. Compute candidate from clicked target (ignore clicks inside Pinloom shadow root).
2. Prefer, in order: unique `#id` (if stable/not auto-generated hash), `[data-testid]`, `[data-pinloom-id]` from the optional build plugin, semantic `name`/`aria-label`/`role`, stable class pair, then a shortest unique ancestor path.
3. Reject volatile tokens (CSS modules hashes, long random strings, emails). Cap selector length (e.g. 240 chars) and path depth.
4. Validate uniqueness with `document.querySelectorAll` and `try/catch` for invalid identifiers.
5. Capture a redacted element snippet (tag + stable attributes + truncated text; strip `value`, `style` with secrets, `href` query, tokens, data attributes matching sensitive patterns). Never capture input values.
6. Text selection mode: `window.getSelection()`, quote up to ~300 chars, compute a text-quote selector (prefix/suffix + exact) and optional replacement suggestion.
7. If no stable selector exists, fall back to `nth-of-type` path and flag `selectorQuality: "fragile"` so the studio knows.

### 5.4 Context schema (draft)

```ts
type CapturedContext = {
  url: string                 // origin + pathname (+ safe query allowlist only)
  title?: string
  viewport: { width: number; height: number; dpr: number }
  userAgent: string           // truncated, or parsed browser/os
  target: {
    selector: string
    selectorQuality: 'stable' | 'semantic' | 'path' | 'fragile'
    tag: string
    text?: string             // ≤ 300 chars, redacted
    html?: string             // ≤ 1200 chars, redacted
    rect?: { x: number; y: number; width: number; height: number }
    component?: { name?: string; file?: string; line?: number } // optional build enrichment
  }
  selection?: { quote: string; prefix?: string; suffix?: string; suggestedReplacement?: string }
  screenshot?: { key: string; width: number; height: number; maskedSelectors?: string[] }
  consoleTail?: Array<{ level: 'error' | 'warn'; message: string; at: number }> // opt-in, capped
  redactions?: string[]
}
```

### 5.5 Lifecycle

```
draft (client-side only) ──send round──▶ sent ──studio marks resolved──▶ resolved
                                             │                              │
                                             └──────── reopen ◀─────────────┘
```

A round is the unit of delivery; notes belong to exactly one round. Sending is idempotent via a client-generated round key.

---

## 6. Ingest API, data and security (Phase 1+)

### 6.1 Public API (planned, versioned under `/api/v1`)

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/reviews/:token/notes` | signed review token + project origin | Submit a round of notes (notes + context + optional screenshot upload token) |
| `GET` | `/api/v1/reviews/:token` | signed token | Load project display name, enabled capture options, existing notes/status for this reviewer (limited) |
| `POST` | `/api/v1/reviews/:token/notes/:noteId/replies` | signed token | Client reply on own project’s note (rate-limited) |
| `POST` | `/api/v1/projects/:id/review-links` | studio session | Create/rotate/revoke signed review link |
| `POST` | `/api/v1/rounds/:id/send` | studio session or client token | Deliver a round to configured channels |
| `POST` | `/api/v1/notes/:id/resolve` | studio session | Mark resolved/reopen; notify client if email present |
| `GET` | `/api/v1/projects/:id/export` | studio session | Markdown/JSON fix packet / CSV |
| `POST` | `/api/webhooks/dodo` | Dodo signature | Subscription lifecycle → entitlements |
| `GET/POST` | `/api/integrations/composio/*` | studio session / signed callback | Connect accounts, callback verification |

Server routes use `createFileRoute('/api/...')({ server: { handlers: { POST, OPTIONS } } })`; CORS headers only for ingest routes. Keep responses `Cache-Control: no-store`.

### 6.2 Data model (D1, draft)

- `workspaces (id, name, slug, plan, brand_json, created_at)`
- `users (id, email, name, created_at)` + `workspace_members (workspace_id, user_id, role)`
- `projects (id, workspace_id, name, public_key, allowed_origins_json, settings_json, active, created_at)`
- `review_links (id, project_id, token_hash, label, expires_at, revoked_at, require_name, created_at)`
- `rounds (id, project_id, review_link_id, client_idempotency_key UNIQUE, reviewer_name, reviewer_email, created_at, sent_at)`
- `notes (id, round_id, project_id, ordinal, type, text, context_json, status, resolved_at, resolved_by, created_at)`
- `note_messages (id, note_id, author_kind ['client'|'studio'|'system'], author_id, body, created_at)`
- `screenshots (id, project_id, round_id, note_id, r2_key, width, height, bytes, created_at)` (private bucket)
- `integrations (id, workspace_id, kind ['email'|'slack_webhook'|'gchat_webhook'|'composio'], config_encrypted, connected_account_ref, status, created_at)`
- `deliveries (id, workspace_id, round_id, integration_id, idempotency_key UNIQUE, status ['queued'|'sent'|'failed'|'uncertain'], attempts, last_error_code, provider_message_id, created_at, updated_at)`
- `composio_connection_attempts (id, workspace_id, user_id, toolkit, expected_account_id, expires_at, completed_at)`
- `dodo_webhook_receipts (webhook_id PRIMARY KEY, received_at, processed_at, event_type)` + subscription fields on `workspaces` (`dodo_customer_id`, `dodo_subscription_id UNIQUE`, `dodo_product_id`, `plan`, `status`, `current_period_end`, `cancel_at_period_end`, `past_due_ends_at`, `last_event_at`, `checkout_*` fields similar to Waitlyze).
- `audit_events (id, workspace_id, actor_id, action, target_type, target_id, metadata_json, created_at)`

Store hashes of review tokens and API keys; never store plaintext tokens. Encrypt webhook URLs/OAuth refs with a Worker secret.

### 6.3 Security checklist (must ship with Phase 1/2)

- **AuthZ on every path:** project access derives from workspace membership; review token scoped to one project + one link; never accept `projectId` from widget input; derive from token.
- **Public key is submit-only:** rate-limited, origin-checked, schema-validated; cannot read notes.
- **CORS:** allowlist per project; `Access-Control-Allow-Origin` echoes only exact allowed origins; `Vary: Origin`; handle `OPTIONS`.
- **Validation:** Zod 4 at every boundary; body caps (e.g. 64 KB metadata, screenshot separately via presigned upload); max notes/round (e.g. 50); text/HTML caps; reject unknown keys where practical.
- **XSS:** render all note text, names and URLs as text; do not use `dangerouslySetInnerHTML` on user content; markdown export escapes; links get `rel="noreferrer noopener"` and URL scheme allowlist (`https:` only for review URLs).
- **CSRF:** server functions are same-origin; for state-changing routes check `Origin`/`Sec-Fetch-Site`; use SameSite cookies.
- **Rate limiting:** Cloudflare rate limiting / per-isolate guard + D1 counters; per IP, token, project; 429 with Retry-After; alert on spikes.
- **Turnstile:** add on public/unauthenticated review-link entry and any public mode before launch; verify server-side.
- **SSRF:** never fetch arbitrary client URLs server-side. Screenshot capture is client-side only. Webhook URLs are user-provided — restrict to known hosts or require explicit confirmation; never proxy arbitrary HTTP.
- **Secrets:** Worker secrets via `cf`/dashboard; no secrets in `VITE_*`; no keys in source maps; rotate keys; log error codes + request IDs, not payloads.
- **Screenshots:** private R2, short-lived signed URLs, size/type validated, no SVG uploads (XSS), max dimensions, strip EXIF if possible.
- **Dependencies:** lockfile committed; Dependabot/Renovate; `pnpm audit` in CI; pin versions in `package.json` (as this repo does).
- **Email/webhook content:** treat note text as untrusted in Slack Block Kit/Google Chat cards; escape mrkdwn, cap lengths, avoid link unfurls for reviewer-provided URLs.

---

## 7. Dodo Payments

### 7.1 Flow (Phase 2 complete)

1. Owner clicks “Get Studio/Agency” on `/pricing` while signed in; server creates a checkout session with `product_cart` for the mapped product, owner/workspace metadata, return/cancel URLs.
2. Customer pays on Dodo-hosted checkout (tax, currency, PPP, discounts). No card data touches Pinloom.
3. Dodo sends webhooks to `/api/webhooks/dodo`:
   - Read raw body with 1 MB cap; unwrap via `dodo.webhooks.unwrap(raw, { headers })` (Standard Webhooks: `webhook-id`, `webhook-timestamp`, `webhook-signature`).
   - Insert `webhook-id` receipt with unique key before side effects; duplicate → 200 `{duplicate:true}`. On failure after claim, delete receipt so Dodo retries.
   - Verify event timestamp/state ordering; map `dodoProductId` → plan/interval; conflict with existing paid subscription → throw (Dodo retries; never silently overwrite a paid activation).
   - Update workspace subscription state; enqueue any side effects (email).
4. Return URL shows “confirming” until webhook/reconciliation marks active. Never fulfil from `?checkout=success`.
5. Customer portal: `customers.customerPortal.create(customerId, { return_url })`, redirect to signed link (24 h).
6. Entitlements computed server-side from subscription + grace rules (active and current period; past_due/on_hold until grace end or +7 days; cancelled with cancel_at_period_end until period end).

### 7.2 Configuration

`DODO_PAYMENTS_ENVIRONMENT` (`test_mode` | `live_mode`), `DODO_PAYMENTS_API_KEY` (`dodo_test_`/`dodo_live_` prefix must match environment), `DODO_PAYMENTS_WEBHOOK_KEY` (`whsec_...`), `DODO_STUDIO_MONTHLY_PRODUCT_ID`, `DODO_STUDIO_ANNUAL_PRODUCT_ID`, `DODO_AGENCY_MONTHLY_PRODUCT_ID`, `DODO_AGENCY_ANNUAL_PRODUCT_ID`, `APP_URL`.

Phase 0 uses `DODO_PAYMENTS_ENVIRONMENT`, `DODO_PAYMENTS_API_KEY` and the four product IDs — not the webhook key. Without creds, `/api/checkout` returns 503 and the UI shows the founding-studios dialog. Self-hosters can leave billing disabled.

### 7.3 Dodo dashboard checklist (owner)

- [ ] Create four subscription products: Studio Monthly $19, Studio Annual $180, Agency Monthly $49, Agency Annual $490 (prices in USD; confirm the Agency annual derivation).
- [ ] Put all four in one Product Collection; enable subscription updates in the customer portal.
- [ ] Enable Adaptive Currency and per-product Purchasing Power Parity; set country percentages.
- [ ] Configure webhook endpoint `https://<domain>/api/webhooks/dodo` and copy the signing secret.
- [ ] Register `dodo_test_` and `dodo_live_` API keys in Cloudflare secrets per environment.
- [ ] Test mode E2E: checkout → webhook → entitlement → cancel in portal → downgrade at period end.

---

## 8. Composio integrations (Phase 3)

- **Direct channels first:** email (Resend), Slack incoming webhook, Google Chat incoming webhook. No OAuth.
- **Composio:** `@composio/core` latest compatible (0.36.x at research time). One Composio `userId` per workspace: `org_<workspaceId>`. Store only `connectedAccountId` and toolkit slug.
- **Action pipeline:** `feedback.sent` / `note.replied` / `digest.weekly` → action rule lookup (workspace, event, toolkit, tool slug) → outbox row (unique idempotency key `ruleId:eventId`) → Queue consumer → Composio session pinned to one toolkit + one connected account + one allow-listed tool → `session.execute()` → check `resultType === 'completed'` → delivery receipt.
- **Guardrails:** `manageConnections: false`; disable `destructiveHint`; allow-list `(toolkit, slug)` pairs in code; resolve tool schemas at runtime and fail closed if missing; user-configurable arguments limited to channel/repo/project IDs; never let note text choose a tool; cap payloads; no OAuth tokens in D1; log error codes/request IDs only.
- **Connect flow:** create attempt row + Composio session → `session.authorize(toolkit, { callbackUrl })` → redirect → callback verifies `connected_account_id` against stored unexpired attempt + signed-in owner → call `connected_accounts.get(id)` and require `ACTIVE` → save reference. Handle expired webhooks by flagging reconnect.
- **Initial toolkits:** Slack, Linear, GitHub first; Google Chat (may need custom OAuth config in the Composio project), Jira, Notion, Gmail digest after.
- **Direct webhook adapters** use SSRF-safe fixed hosts: `hooks.slack.com/services/...`, `chat.googleapis.com/v1/spaces/.../messages?key=...&token=...`; validate URL prefix and treat as secret (encrypt at rest, never log).

---

## 9. Cloudflare resources and costs

**v0 hosted (Phase 1–2):** one Worker (landing + dashboard + API), static assets, D1, private R2, Queue, optional KV cache, Turnstile. Skip Durable Objects initially.

| Resource | Use | Cost notes |
|---|---|---|
| Workers | SSR + API | Free CPU 10 ms is too low for React SSR; Workers Paid ~$5/mo is the realistic floor. Keep `run_worker_first` limited so static assets don’t become billable invocations. |
| Static assets | JS/CSS/fonts/images | Free/unlimited; cache hashed assets immutable; `widget.js` short cache. |
| D1 | Relational app data | Watch row scans; index list queries; paginate; don’t store large JSON blobs in hot columns. |
| R2 | Private screenshots | Watch storage/operations; R2 storage price change flagged for 1 Jan 2027 in research; cap screenshot dimensions/bytes; lifecycle-delete with workspace. |
| Queues | Delivery/outbox | Batch and cap retries; use DLQ; don’t put large payloads in messages. |
| KV (optional) | Config/pricing cache | Writes are relatively expensive; avoid per-request writes. |
| Turnstile | Bot protection | Free; must verify server-side. |
| Email (Resend) | Transactional email | Separate provider; domain auth (SPF/DKIM/DMARC); cap frequency, batch per round. |

Estimate: ~$5/mo baseline + modest usage at early stage; verify in dashboard after Phase 1 load test.

---

## 10. Testing and CI

- **CI:** `pnpm install --frozen-lockfile` → `pnpm typecheck` → `pnpm build`. Add widget `size-limit` and unit tests in Phase 1; Playwright/Ardia smoke tests for demo and real widget.
- **Landing/demo:** tested via Ardia at 1440×1000 and 390×844: full loop, annual toggle, modal portal/escape, no horizontal overflow, no console errors.
- **API:** unit tests for Zod schemas, origin/base-URL resolution, rate limiter, checkout handling with mocked Dodo client; integration test for Dodo signature verification and idempotency (Phase 2).
- **Widget:** selector unit tests; host-page CSS isolation fixture; token gating; payload caps; screenshot failure fallback; keyboard path.
- **Security:** authz matrix across workspaces/projects/review tokens; ingest abuse tests; XSS payload corpus; secret scanning.

### Useful commands

```bash
pnpm install
pnpm dev              # Vite + Cloudflare plugin on http://localhost:3000
pnpm typecheck
pnpm build
pnpm deploy           # vite build → cf deploy --prebuilt (requires Cloudflare auth)
```

Local Dodo secrets can go in `apps/web/.dev.vars` (see `.dev.vars.example`); never commit it.

---

## 11. Environment variables

| Variable | Where | Required | Purpose |
|---|---|---|---|
| `APP_URL` | Cloudflare var / `cloudflare.config.ts` | yes | Canonical origin for checkout return URLs and metadata |
| `DODO_PAYMENTS_ENVIRONMENT` | secret/var | for billing | `test_mode` or `live_mode` |
| `DODO_PAYMENTS_API_KEY` | secret | for billing | Prefix must match environment |
| `DODO_PAYMENTS_WEBHOOK_KEY` | secret | Phase 2 | Standard Webhooks signing secret |
| `DODO_STUDIO_MONTHLY_PRODUCT_ID` | var | for billing | Dodo product ID |
| `DODO_STUDIO_ANNUAL_PRODUCT_ID` | var | for billing | Dodo product ID |
| `DODO_AGENCY_MONTHLY_PRODUCT_ID` | var | for billing | Dodo product ID |
| `DODO_AGENCY_ANNUAL_PRODUCT_ID` | var | for billing | Dodo product ID |
| `COMPOSIO_API_KEY` | secret | Phase 3 | Composio project key |
| `RESEND_API_KEY`, `EMAIL_FROM` | secret/var | Phase 1 | Transactional email |
| `REVIEW_TOKEN_SECRET` | secret | Phase 1 | HMAC signing key for review tokens |
| `INTEGRATION_ENCRYPTION_KEY` | secret | Phase 1 | Encrypt webhook URLs at rest |
| `TURNSTILE_SECRET_KEY`, `TURNSTILE_SITE_KEY` | secret/var | Phase 1/4 | Bot protection |
| `POSTHOG_*` (optional) | secrets | later | Privacy-friendly analytics only if needed |

---

## 12. Deployment (owner runbook)

1. Register `pinloom.dev`; add the zone to Cloudflare. Add `feedback.morrowoodstudio.dev` / `pinloom.dev` custom domain to the Worker route once deployed.
2. `pnpm deploy` from the repo root (or `pnpm --filter @pinloom/web deploy`) — confirm `cf` is authenticated with an account that can deploy Workers. The first deploy is live at **https://pinloom.widget-chat.workers.dev**; attach `pinloom.dev` as a custom domain once registered.
3. Set Cloudflare vars/secrets (`APP_URL=https://pinloom.dev`, Dodo keys/product IDs when available).
4. Create Dodo products + webhook (Phase 2) and verify test-mode purchase end to end.
5. Only after Phase 1 is live, switch the docs status banner and landing “shipped” claims from contract to live.

**Current state:** Cloudflare Worker `pinloom` is deployed at https://pinloom.widget-chat.workers.dev; the public repo is https://github.com/FALAK097/pinloom (MIT). `pinloom.dev` is not yet registered/attached; Dodo test/live keys are not configured in this environment; Phase 1 widget is not built. The site is a complete Phase 0 marketing/contract site and clearly labels what is next.

---

## 13. Architecture decision record summary

| ADR | Decision | Status |
|---|---|---|
| ADR-001 | Product name Pinloom, domain `pinloom.dev`; not Waitlyze or Cogni | Accepted |
| ADR-002 | Separate app/repo from Waitlyze and Cogni; studio-led distribution | Accepted |
| ADR-003 | TanStack Start on Cloudflare Workers, not Next.js | Accepted |
| ADR-004 | Cloudflare Vite plugin 2.2 + `cloudflare.config.ts` + `cf` CLI (no `wrangler.jsonc`) | Accepted / verified by build failure + migration |
| ADR-005 | Vanilla TS + open Shadow DOM widget, ≤15 kB gzip initial | Accepted / Phase 1 |
| ADR-006 | Direct email + Slack + Google Chat webhooks before Composio | Accepted |
| ADR-007 | Dodo Payments for hosted billing; billing optional for self-hosters | Accepted |
| ADR-008 | Open source MIT; hosted Cloud is the paid product | Accepted |
| ADR-009 | Demo is a React prototype in Phase 0, not the production widget | Accepted / documented on `/docs` |
