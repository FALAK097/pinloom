# 03 — Stack, Billing, Integrations, Widget & Cloudflare Architecture

_Research date: 2026-12-28. Version numbers are what npm reported on that date; docs change fast. Treat code snippets as recipes to verify against the installed version, not as compiled code._

## 0. Decisions at a glance

| Area | Decision | Why |
| --- | --- | --- |
| App framework | **TanStack Start 1.170.x on Vite 8 + `@cloudflare/vite-plugin`** | Still the current package (`@tanstack/react-start`), officially supported by Cloudflare; SSR, server functions and server routes all run in one Worker. |
| Hosting | One Worker for landing + dashboard + API; widget JS as a static asset (or tiny separate Worker later) | Static assets are free/unlimited on Workers; only API/SSR invocations are billed. |
| Billing | `dodopayments@2.68.x`, hosted checkout sessions + webhooks + hosted customer portal | No PCI scope, Merchant-of-Record handles tax; webhooks are the source of truth. |
| Integrations | `@composio/core@0.36.x`, Sessions API, deterministic allow-listed action presets (no LLM) | Composio holds OAuth tokens; we only store `connectedAccountId` and call fixed tools on product events. |
| Widget | **Vanilla TypeScript + open Shadow DOM**, separate IIFE bundle, ≤15 KB gzip initial, screenshot library lazy-loaded on demand | Zero framework runtime in the critical path; Shadow DOM isolates styles both ways. |
| v0 Cloudflare | 1 Worker + D1 + R2 (private) + KV (config cache) + Queues + Turnstile, no Durable Objects | Roughly $5/month + usage; every extra product adds billing traps. |

**Do not** use `@tanstack/start` (old v0 package), TanStack Start with Rsbuild (Cloudflare docs: unsupported), or Nitro/OpenNext adapters on Cloudflare.

---

## 1. TanStack Start + Cloudflare (December 2026)

### Verified versions

- `@tanstack/react-start@1.170.3` (published 2026-12-23; depends on `@tanstack/react-router@1.172.1`). Peer deps: `vite >= 8`, `react >= 18 || >= 19`, optional `@rsbuild/core ^2`.
- `@cloudflare/vite-plugin@2.2.3`, `wrangler@4.177.0`, `create-cloudflare@3.0.0`.
- `@composio/core@0.36.0`, `dodopayments@2.68.0`, `preact@11.3.0`.

### Scaffold recipe (new project)

```bash
# Official Cloudflare template, pre-wired for TanStack Start + Workers
pnpm create cloudflare@latest my-app --framework=tanstack-start
cd my-app && pnpm dev          # Vite dev server with workerd + bindings
pnpm build && pnpm preview     # verify the built Worker locally
pnpm deploy                    # vite build && wrangler deploy
```

Adding Cloudflare to an existing Start app (from the official guide):

```bash
pnpm add -D @cloudflare/vite-plugin wrangler
```

```ts
// vite.config.ts — plugin order matters (cloudflare → tanstackStart → react)
import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart({
      // Opt-in static prerender for marketing pages (runs at build time)
      prerender: { enabled: true },
    }),
    react(),
  ],
});
```

```jsonc
// wrangler.jsonc
{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": "feedback-app",
  "compatibility_date": "2026-12-28",
  "compatibility_flags": ["nodejs_compat"],
  "main": "@tanstack/react-start/server-entry",
  "observability": { "enabled": true },
  "d1_databases": [{ "binding": "DB", "database_name": "app-db", "database_id": "<id>" }],
  "r2_buckets": [{ "binding": "UPLOADS", "bucket_name": "feedback-uploads" }],
  "kv_namespaces": [{ "binding": "CACHE", "id": "<id>" }],
  "queues": {
    "producers": [{ "binding": "OUTBOX", "queue": "outbox" }],
    "consumers": [{ "queue": "outbox", "max_batch_size": 10, "max_batch_timeout": 5 }]
  },
  "vars": { "APP_URL": "https://app.example.com" }
}
```

```jsonc
// package.json scripts
{
  "dev": "vite dev",
  "build": "vite build",
  "preview": "vite preview",
  "deploy": "vite build && wrangler deploy",
  "cf-typegen": "wrangler types",
  "db:migrate": "wrangler d1 migrations apply app-db --remote"
}
```

Secrets (Dodo keys, Composio key, session secret) go in `wrangler secret put NAME`, not `vars`.

### Bindings and SSR

Bindings are imported from `cloudflare:workers` inside server-only code (`*.server.ts`, server functions, server routes):

```ts
import { env } from "cloudflare:workers";
// env.DB, env.UPLOADS, env.CACHE, env.OUTBOX, env.APP_URL
```

Use `createServerFn` for dashboard reads/writes (same-origin RPC; Start's CSRF middleware checks `Sec-Fetch-Site`/`Origin`/`Referer` by default). Use **server routes** for anything called from outside the app — widget ingest, Dodo webhooks, Composio callbacks:

```ts
// src/routes/api/webhooks/dodo.ts
import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";
import { handleDodoWebhook } from "~/server/billing.server";

export const Route = createFileRoute("/api/webhooks/dodo")({
  server: {
    handlers: {
      POST: async ({ request }) => handleDodoWebhook(request, env),
    },
  },
});
```

Queues, Cron Triggers and Durable Objects need a custom server entry (`"main": "src/server.ts"`) that re-exports the Start handler and adds `queue`/`scheduled`:

```ts
import handler from "@tanstack/react-start/server-entry";
export { RateLimiter } from "./durable/rate-limiter";
export default {
  fetch: handler.fetch,
  async queue(batch, _env, _ctx) { /* deliver outbox → Composio, Dodo side-effects */ },
  async scheduled(_event, _env, _ctx) { /* retries, digests */ },
} satisfies ExportedHandler<Env>;
```

### Gotchas

1. **No `--config wrangler.jsonc` on deploy.** The Vite plugin emits a deployment config under `dist/` and `.wrangler/deploy/config.json`; forcing the source config skips the generated server entry. Validate with `pnpm build && pnpm exec wrangler deploy --dry-run`.
2. **Environments are build-time.** `CLOUDFLARE_ENV=staging pnpm build`, then plain `wrangler deploy`; `--env staging` at deploy does not re-resolve the built config.
3. **Prerender uses build-time env/bindings.** Set `CLOUDFLARE_INCLUDE_PROCESS_ENV=true` in CI and keep prerendered pages free of live DB reads.
4. **Free plan CPU is 10 ms.** React SSR routinely exceeds it; budget for Workers Paid ($5/mo) from day one.
5. **Server functions are same-origin only.** The widget API must be a server route with CORS headers and an `OPTIONS` handler.
6. **Current validation API is `.validator(schema)`** (Zod 4 supported; Cloudflare recommends Zod ≥ 4.5 for Workers memory). Older material shows `.inputValidator`; follow the installed types. Re-run `wrangler types` after every binding change.
7. Static-asset requests are free and unlimited; `run_worker_first` on everything turns asset traffic into billable invocations.

---

## 2. Dodo Payments for an open-source product

Reference implementation inspected: `_refs/waitlyze/src/lib/billing/*`, `src/app/actions/billing.js`, `src/app/api/webhooks/dodo/route.js`, `.env.example`.

### Configuration surface (reuse as-is)

```dotenv
DODO_PAYMENTS_ENVIRONMENT="test_mode"        # or live_mode
DODO_PAYMENTS_API_KEY=""
DODO_PAYMENTS_WEBHOOK_KEY=""                 # whsec_...
DODO_PRO_MONTHLY_PRODUCT_ID=""
DODO_PRO_ANNUAL_PRODUCT_ID=""
DODO_PRO_COLLECTION_ID=""
```

Waitlyze's client factory (`src/lib/billing/dodo.mjs`) is a good pattern: server-only, validates that the key prefix (`dodo_test_`/`dodo_live_`) matches the configured environment, and throws a typed configuration error (their route returns 503 when billing is unconfigured). That maps cleanly to an open-source "billing disabled unless configured" mode.

### Products and pricing

- Create **two subscription products** (monthly, annual) with the same feature set, both in **one Product Collection**, so the hosted Customer Portal can switch plans when *Allow Subscription Updates* is enabled. Waitlyze maps product ID → interval (`dodoBillingInterval`), so webhooks never trust client-sent intervals.
- Keep a **code-side entitlements table** (`FREE`/`PRO` limits) and derive effective plan from webhook-maintained state; do not gate features purely on the client or on checkout return parameters. Waitlyze's `plans.mjs` grace-period logic (keep Pro through `past_due`/`on_hold` until provider grace deadline or +7 days) is worth copying conceptually.
- Regional pricing UI: call `checkoutSessions.preview({ product_cart, billing_address: { country } })` server-side, cached per country (Waitlyze caches 1 hour via Next's `unstable_cache`; use Workers Cache API or KV with TTL in Start) and **fall back to the static USD table** if the API fails.

### Checkout sessions

```ts
const session = await dodo.checkoutSessions.create({
  product_cart: [{ product_id: monthlyOrAnnualProductId, quantity: 1 }],
  customer: { email: user.email, name: user.name },
  metadata: { workspaceId, userId: user.id, plan: "PRO", interval, checkoutIntentId },
  feature_flags: { allow_tax_id: true, allow_currency_selection: true, allow_discount_code: true },
  return_url: `${appUrl}/api/billing/return?workspaceId=${workspaceId}`,
  cancel_url: `${appUrl}/dashboard/billing`,
});
// redirect the browser to session.checkout_url
```

- Checkout URLs are **single-use, expire after 24 h** (15 min with `confirm: true`). Never cache or reuse one across users.
- Put `workspaceId`/`orgId` in `metadata`; in the webhook fall back to looking up the subscription row, and **refuse to acknowledge** events whose metadata conflicts with an existing paid subscription (Waitlyze explicitly throws so Dodo retries instead of silently losing a paid activation — copy that reasoning).
- On return, do not fulfill from query params. Either show "processing" and wait for the webhook, or call `checkoutSessions.get(sessionId)` to reconcile; `payment.succeeded` is the final truth even if a session expired mid-3DS.

### Webhooks (critical path)

```ts
// raw body is required for Standard Webhooks verification
const raw = await readBodyWithCap(request, 1_048_576); // reject > 1 MB with 413
const event = dodo.webhooks.unwrap(raw, {
  headers: {
    "webhook-id": request.headers.get("webhook-id")!,
    "webhook-signature": request.headers.get("webhook-signature")!,
    "webhook-timestamp": request.headers.get("webhook-timestamp")!,
  },
});
```

- Dodo uses **Standard Webhooks**: HMAC-SHA256 over `{webhook-id}.{webhook-timestamp}.{raw body}`; SDK `unwrap()` handles multiple `v1,` signatures and timestamp tolerance. Missing headers → 400, bad signature → 401.
- **Idempotency:** insert `webhook-id` into a `dodo_webhook_receipts` table with a unique index *before* side effects; duplicate-key → return `200 {duplicate:true}`. If processing fails after claiming, delete the receipt so the retry is processed.
- **Retries:** 8 attempts over ~28 hours (5 s, 5 min, 30 min, 2 h, 5 h, 10 h, 10 h). Respond fast; verify + claim receipt + enqueue an outbox/queue message, then process. Keep webhook handler CPU tiny.
- **Out-of-order delivery:** use the event timestamp and overwrite with the latest state, or re-fetch the subscription by ID; handle at least `subscription.active|updated|past_due|on_hold|paused|unpaused|renewed|plan_changed|cancelled|failed|expired` and `payment.succeeded`.
- **No IP allowlists** as auth (Dodo docs are explicit: ranges rotate). Signature verification is the control.

### Customer portal

```ts
const portal = await dodo.customers.customerPortal.create(customerId, {
  return_url: `${appUrl}/dashboard/billing`,
});
// redirect to portal.link — signed link valid 24h
```

Static fallback: `https://customer.dodopayments.com/login/{business_id}` (live) / `https://test.customer.dodopayments.com/login/{business_id}` (test; no sign-in emails in test mode). Portal settings to enable: subscription updates, cancellation options, optional pause, retention offer, payment retries. All of that is dashboard config, not code — the biggest reason to use the hosted portal in v0.

### PPP and Adaptive Currency

- **PPP requires Adaptive Currency** (Settings → Pricing). PPP must then be enabled per product (dashboard toggle or `purchasing_power_parity: true` on the product price).
- Country percentages are **business-wide, dashboard-only** (not API), range 30–100, defaults from World Bank price-level data rounded to 5. Formula: `price paid = list price × country% ÷ 100`, applied to base price **before** FX conversion and **before** discount codes. Reduced renewal price sticks for the life of the subscription.
- Localized Pricing rules override PPP; PPP does not apply to Pay-What-You-Want or metered usage. Practical policy: opt in Pro monthly/annual, leave any lifetime/enterprise product out.
- Checkout can override currency with `billing_currency` (only effective when adaptive pricing is on); `checkoutSessions.preview` returns the PPP/currency-adjusted amounts for the pricing page.

### Reuse vs. avoid from Waitlyze

| Reuse conceptually | Do not copy |
| --- | --- |
| Client factory with env/key-prefix checks; typed config errors → 503 | `import "server-only"`, `next/server` `NextResponse`, `next/headers`, `revalidatePath` |
| `productId → interval` mapping; code-side entitlements table; grace period | Prisma models and `unstable_cache` (use D1 queries + Cache API/KV) |
| Webhook receipt table keyed by `webhook-id`, conflicts rethrown to force retries | Next.js server actions (`"use server"`) — use TanStack server functions/server routes |
| Checkout intent + return reconciliation; portal link helper | Module-scope `env` import tied to `@t3-oss/env-nextjs`; in Workers read `cloudflare:workers` `env` |
| `checkoutSessions.preview` regional pricing with cached fallback | The BFCM promo/time-boxed pricing logic and workspace-specific limits |

**Open-source angle:** ship billing as an optional module. Self-hosters configure their own Dodo account; the repo contains no shared live keys. Document that Dodo is the Merchant of Record for the hosted offering only.

---

## 3. Composio integrations

### What changed by December 2026

- Current SDK is **`@composio/core@0.36.0`**; Waitlyze pins `0.31.0`. Current REST is **v3.1**; v3.0 is frozen. Terminology: *toolkits* (not apps), *tools* (not actions), *connected accounts* (not connections), *auth configs* (not integrations), *user ID*.
- **Sessions are the recommended interface.** `composio.sessions.create(userId, config)` returns a session with meta-tools (search, manage connections, multi-execute) by default, or a fixed tool set via `tools: { [toolkit]: { enable: [...] } }` / direct-tools preset. Execute via `session.execute(slug, args)` and check `result.resultType === "completed"` (session results have no top-level `successful`; `logId` is the audit handle).
- Input-required (approval) surfaces as `ComposioToolInputRequiredError` with `inputRequests`/`requestState` in TypeScript.
- Toolkits have hint tags: `readOnlyHint`, `createHint`, `updateHint`, `destructiveHint`. `tags: { disable: ["destructiveHint"] }` blocks them; `requireApproval` asks first (experimental).

What Waitlyze gets right, in one list: `Composio` client keyed by API key; curated toolkit slugs fetched explicitly with `toolkits.getMany(slugs, { limit: 100 })` (the first alphabetical catalog page misses most apps); the workspace ID as the stable Composio `userId` (never email or `default`); a deterministic **action preset** row `(workspace, trigger, connection, tool slug, JSON arguments with template tokens)`; a short-lived session pinned to one toolkit, one connected account, one tool, destructive tags disabled, `manageConnections: false`; slug re-validated via `getRawComposioToolBySlug` with a destructive-name/text filter; outbox rows keyed uniquely so retried webhooks cannot double-post; error mapping (401/403 → connection invalid, 429 → retry, else delivery uncertain) with only code/status/request ID logged; provider fallback chains (e.g. update-contact → create-contact); and a clean schema (`integrations_connections` with unique `connectedAccountId`, `integration_connection_attempts` with expected account + expiry, `integration_action_rules`, outbox/deliveries).

### Recommended minimal architecture for our product

**No LLM in the loop.** Feedback events are bounded and known; use an allow-listed action preset per (org, event, toolkit). This is simpler, cheaper and safer than sessions with meta-tools.

```
feedback.created / feedback.assigned / digest.weekly
   → action_rules lookup (org, event, enabled)
   → outbox row (idempotency key = ruleId:eventId)   [D1]
   → Queue consumer (src/server.ts queue handler)
   → composio.sessions.create(`org_${orgId}`, { toolkits:[t], connectedAccounts:{[t]:caId}, tools:{[t]:{enable:[slug]}}, tags:{disable:["destructiveHint"]}, manageConnections:false })
   → session.execute(slug, args) → record resultType/logId → mark delivered / retry / needs_reconnect
```

**Toolkit shortlist and v0 presets** (verify exact slugs against the current catalog at build time; tool slugs drift across toolkit versions — resolve with `tools.getRawComposioToolBySlug` and fail closed if missing):

| Toolkit | Preset tool(s) | Event | Notes |
| --- | --- | --- | --- |
| `slack` | send message to channel | new feedback / digest | Store channel ID chosen at connect time |
| `googlechat` | send message to space | new feedback | Phase 2; verify toolkit slug and send tool |
| `gmail` | `GMAIL_SEND_EMAIL` only | digest | Never request read scopes in v0; connect org-owned inbox, not a random user |
| `linear` | create issue, create comment | new feedback / triage | Map team/project ID at setup |
| `jira` | create issue, add comment | new feedback / triage | Map project key + issue type |
| `notion` | create page/row in database | new feedback | Map database ID |
| `github` | `GITHUB_CREATE_AN_ISSUE`, `GITHUB_CREATE_AN_ISSUE_COMMENT` | new feedback | Map repo + labels |

Phasing: **v0:** transactional email to the org + outbound webhook (no OAuth). **v0.5:** Composio with Slack, Linear, GitHub. **v1:** Google Chat, Jira, Notion, Gmail digest.

**Connection flow (manual auth, own UI):**

```ts
const session = await composio.sessions.create(`org_${orgId}`, { manageConnections: false });
const req = await session.authorize("slack", {
  callbackUrl: `${appUrl}/api/integrations/callback?attempt=${attemptId}`,
});
// store attempt { orgId, userId, toolkit, expiresAt }, redirect browser to req.redirectUrl
```

On callback, verify `connected_account_id` against the stored, unexpired attempt and the signed-in user's org; callback query params alone are not proof of ownership. Then persist the connection by calling `connected_accounts.get(id)` and checking `status === "ACTIVE"` (or `req.waitForConnection(60_000)` server-side where a request can wait). Use `session.toolkits()` to show per-toolkit connection status. Later, subscribe to `composio.connected_account.expired` webhooks to prompt reconnects.

**Guardrails:** allow-list (toolkit, tool slug) pairs in code; user-configurable arguments limited to channel/repo/project IDs and toggles; never let user text choose a tool or become free-form arguments; cap sizes; keep `manageConnections:false`; block `destructiveHint`; treat "delivery uncertain" as non-retryable without reconciliation (Slack posts are not idempotent). Our DB never sees provider tokens; list Composio as a subprocessor and note BYOC/customer-managed keys exist for larger buyers.

---

## 4. Lightweight embeddable widget

### Stack and size budget

**Recommendation: vanilla TypeScript, no UI framework in the initial bundle.** Preact 11 is a reasonable choice only for a lazily loaded panel chunk; a feedback form (launcher → textarea → optional screenshot → submit) does not justify a runtime in the critical path. Build three artifacts from one package:

| Artifact | Loaded | Budget |
| --- | --- | --- |
| `w.js` (IIFE, loader + launcher + form) | At page load, `async` | **≤ 15 KB gzip** |
| `capture-<hash>.js` (screenshot lib, e.g. `@zumer/snapdom`) | Only when user clicks "Capture" | separate chunk, no initial budget |
| `panel-<hash>.js` (rarely used views, optional Preact) | On demand | separate chunk |

Enforce with `size-limit` in CI and a build that fails above budget. Zero network on load beyond the one script and one config fetch; zero fonts, zero images (inline SVG), zero eval/`new Function` (CSP-hostile).

### Shadow DOM and non-invasiveness

- Create exactly one host element, `attachShadow({ mode: "open" })`, and adopt a constructed stylesheet (`adoptedStyleSheets`) containing `:host { all: initial; }` plus all widget CSS. Reset inside the root and never use global selectors, `document.body` style writes, `innerHTML` with untrusted data, or monkey-patching `fetch`/`history`/`console`.
- Use `composedPath()[0]` on clicks so the inspect overlay sees through open shadow roots. Keep listeners passive where possible; only the overlay and launcher accept pointer events. Do heavy work in `requestIdleCallback`.
- Fixed-position container with high `z-index`; no layout reads/writes at import time except a single `getBoundingClientRect` on the target element when the user clicks. Respect `prefers-reduced-motion`, `prefers-color-scheme`, keyboard (Esc closes, focus trap, visible focus), and 44px targets. Provide `Widget.destroy()`.
- Skip auto-mount inside iframes by default (`window.top !== window.self`).
- Loader snippet (document the CSP additions next to it):

```html
<script async src="https://widget.example.com/v1/w.js"
        data-key="wk_pub_xxx" integrity="sha384-..." crossorigin="anonymous"></script>
```

```html
<!-- Host CSP additions -->
script-src   https://widget.example.com;
connect-src  https://api.example.com;
img-src      data: blob:;   <!-- screenshot preview only -->
```

### Selector generation

Store a **pointer bundle**, not one selector: (1) stable attributes (`data-testid`, `data-test`, non-generated `id` — reject React `useId`/Radix-style `:r0:`/`radix-*` ids that change per render), (2) `aria-label`/`name`/`role`, (3) a capped ancestor path of tag + `:nth-of-type` up to ~6 levels, (4) trimmed text snippet (≤120 chars), (5) bounding rect + scroll offsets + viewport, and (6) a sanitized, truncated (`outerHTML` ≤ 50 KB) subtree snapshot. At capture time resolve with `elementFromPoint`/`composedPath` and prefer the innermost meaningful element (walk up past bare `<span>`/icon nodes to buttons/links/inputs). In the dashboard, selectors are hints: try live replay with `querySelector` scoped to the page (including shadow roots via a small walker) and verify resolved rect proximity before accepting.

### Screenshot capture: approach and pitfalls

Client-side DOM-to-image is the only realistic v0: browser security prevents a third-party script from grabbing the composited page, and server-side browser rendering cannot reach pages behind a customer's login. On user opt-in, dynamically import the capture chunk and call SnapDOM (or `modern-screenshot`/`html-to-image`; SnapDOM 3.x is the most actively maintained and Shadow-DOM-aware of the set).

Pitfalls (documented by SnapDOM and cross-library comparisons):

- **Cross-origin resources:** images/fonts/stylesheets need CORS-readable resources or a proxy (`crossorigin` alone does nothing if the server disallows it); cross-origin iframes and closed shadow roots become placeholders; cross-origin canvas/WebGL/video may be blank.
- `backdrop-filter`, complex filters, container queries and some gradients render imperfectly; Safari has tighter canvas size limits (tile or downscale tall pages).
- **Input values are captured by default.** SnapDOM warns that CSS masks can leave private data in attributes; use `exclude` selectors/predicates or `redactInputs` for `[data-private]`, `input[type=password]`, and `autocomplete="cc-*"`.
- Cap cost: exclude the widget host, skip pages over N DOM nodes, compress to WebP/JPEG ≤ ~1.5 MB and 1600px wide, timeout at ~3 s, and fall back to metadata-only reports on failure. Show a preview; make screenshots opt-in per project.

### Privacy and redaction

Default to metadata + text; screenshot is explicit user action. Strip URL query/hash unless the project opts in. Server-side, run the same redaction patterns over text and HTML snapshots. Publish retention (e.g., screenshots auto-delete after 90 days via R2 lifecycle) and a DPA/subprocessor list (Cloudflare, Dodo, Composio, email provider).

### Auth model

| Credential | Visibility | Use |
| --- | --- | --- |
| `wk_pub_<random>` widget key | **Public**, in embed snippet | Identifies project, fetches public config, submits feedback. Not a secret. Rotatable. |
| `sk_live_<random>` API secret | Server-only | REST API, integrations, exports. Hashed at rest, shown once. |
| Dashboard session | HttpOnly, `Secure`, `SameSite=Lax` cookie | Reviewer/owner login (magic link or OAuth). RBAC: owner/admin/member. |

Feedback submission is unauthenticated by design. Reporters may optionally leave an email; never trust it. "Reviewer" is a dashboard user, not a widget user.

### Origin allowlist and CORS

Normalize `scheme://host[:port]`; support exact origins plus explicit `*.example.com` wildcard entries and a dev-only localhost toggle. On every public API request: check `Origin`/`Referer` against the project allowlist and echo only an allowed origin in `Access-Control-Allow-Origin` (never `*` with credentials; always `Vary: Origin`). Origin is spoofable by non-browser clients, so it is a speed bump, not authentication — pair it with key scoping, quotas and Turnstile. Serve widget JS and API from cookie-less domains (no dashboard cookies on the ingest origin).

### Rate limiting, CSP, XSS, abuse

- **Layered limits:** Workers Rate Limiting binding or Durable Object counters for short-window bursts per key+IP (e.g., 10 submits/min, 60 config reads/min); plan quotas per project per month checked in D1; per-IP daily cap; global project kill switch. Return `429` with `Retry-After`.
- **Turnstile:** enable per project; run invisible/managed widget only on submit (or when risk signals fire); **always** validate server-side via Siteverify (tokens expire in 300 s, single use). Honeypot field, minimum time-to-fill, dedupe by content hash.
- **Input validation:** Zod at every boundary, strict size caps, reject unknown fields. All stored content is untrusted: React text nodes in the dashboard; no `dangerouslySetInnerHTML`; sanitize any markdown with a server-side sanitizer; serve uploads from R2 privately through short-lived signed URLs or a Worker proxy with `X-Content-Type-Options: nosniff` and `Content-Disposition: attachment` where possible; allow-list image MIME types and verify magic bytes.
- **CSP for the widget:** no inline scripts, no `eval`, styles via constructed stylesheets; publish required directives per version. **CSP on the dashboard:** strict `script-src` with nonces, `frame-ancestors 'none'`.
- **Abuse ops:** project-level daily caps, auto-pause on anomaly, email alert, manual blocklist of IP hashes/keys, log only hashed IPs by default.

---

## 5. Cloudflare architecture and cost traps

### v0 (simplest that can ship)

| Product | Role | Notes |
| --- | --- | --- |
| Workers (Paid) | Start app + API | $5/mo minimum; 10M requests + 30M CPU-ms included. |
| Static assets | Landing/dashboard/widget JS | Free and unlimited; never route these through the Worker script. |
| D1 | orgs, users, projects, feedback, subscriptions, webhook receipts, connections, action rules, outbox | One database, indexed queries. |
| R2 | Screenshots, private bucket | 10 GB-month + 1M Class A + 10M Class B free; **no egress fees**. |
| KV | Widget config cache keyed by key+version (TTL ~60 s) | Optional; skip if config reads are cheap in D1. |
| Queues | Outbox → email, Dodo side-effects, Composio delivery | 1M ops/month included, ~3 ops per message. |
| Email | Cloudflare Email Service `send_email` binding or Resend | 3,000 outbound/month included on Workers Paid, then $0.35/1,000. |
| Turnstile | Spam protection | Free. |

Defer Durable Objects, Workers Analytics Engine, Vectorize and Workers AI until needed.

### Later scale

- Split **widget delivery** into its own tiny Worker/static domain (no cookies, immutable versioned assets, cache everything) and **ingest** into its own route so noisy widget traffic never touches SSR.
- **Queues** for every webhook and integration delivery; add DLQs and alerting.
- **Durable Objects** (SQLite-backed) for exact per-project quota counters and windowed rate limits, and for live dashboard updates over hibernatable WebSockets. Avoid DOs for plain CRUD.
- Add date-partitioned indexes / read replication on D1, or move the relational core to Postgres + Hyperdrive if reporting queries outgrow it.
- Workers Analytics Engine for metering (feedback ingested per project per day) feeding plan limits and billing.

### Cost traps

1. **KV as a write-heavy store.** Writes cost $5/M, reads $0.50/M. Never count rate limits or quotas in KV; use the rate-limit binding/DO or D1 counters.
2. **Unbounded D1 scans.** Rows read are billed; index `(project_id, created_at)` and paginate by keyset.
3. **Always-on Durable Objects.** Duration is $12.50 per million GB-seconds after 400k included; one always-on object fits the allowance, dozens do not. Use hibernation.
4. **Routing static traffic through the Worker.** `run_worker_first` on `/` or wildcard paths converts free page views into billable requests and CPU.
5. **R2 price change.** Standard storage moves from $0.015 to **$0.0185/GB-month** for new subscriptions from 2027-01-01 (existing PAYG from 2027-03-15). Set lifecycle rules on screenshots from day one.
6. **Queue retries and logging.** Each retry re-reads (poison messages hit the DLQ); Workers Logs billing changed 2026-12-01 with shared observability allowances. Don't log full request bodies.
7. **Free-plan ceilings.** 100k requests/day and 10 ms CPU will break SSR; the $5 upgrade is cheaper than debugging Error 1027/1102.
8. **Rough bill at 100k page views, 2,000 feedback items, ~200 screenshots:** ~$5 (Workers) plus under $1 across D1/R2/Queues. Cloudflare is not the cost driver; Dodo's per-transaction MoR fees (third-party reports: ~4% + $0.40 plus cross-border/subscription add-ons — confirm current schedule) and Composio action pricing matter more.

---

## 6. Open items to verify before coding

- Confirm `.validator` vs `.inputValidator` signature against installed `@tanstack/react-start` types.
- Confirm exact current Composio tool slugs and required scopes for `slack`, `googlechat`, `linear`, `jira`, `notion`, `github`, `gmail` in the project dashboard; pin toolkit versions or resolve at deploy.
- Confirm Workers Rate Limiting binding config shape for `wrangler.jsonc` and plan limits.
- Confirm Dodo fee schedule and current PPP default percentages for our key markets.
- Decide whether screenshots ship in v0 or v0.5 (metadata-only is materially simpler and safer).

---

## Sources

- Cloudflare — TanStack Start framework guide: https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/
- TanStack — Start hosting / Cloudflare Workers: https://tanstack.com/start/latest/docs/framework/react/guide/hosting
- TanStack — Server Functions: https://tanstack.com/start/latest/docs/framework/react/guide/server-functions
- TanStack — Server Routes: https://tanstack.com/start/latest/docs/framework/react/guide/server-routes
- Cloudflare — Workers limits: https://developers.cloudflare.com/workers/platform/limits/
- Cloudflare — Workers pricing: https://developers.cloudflare.com/workers/platform/pricing/
- Cloudflare — D1 pricing: https://developers.cloudflare.com/d1/platform/pricing/
- Cloudflare — R2 pricing: https://developers.cloudflare.com/r2/pricing/
- Cloudflare — Durable Objects pricing: https://developers.cloudflare.com/durable-objects/platform/pricing/
- Cloudflare — Queues pricing: https://developers.cloudflare.com/queues/platform/pricing/
- Cloudflare — KV pricing: https://developers.cloudflare.com/kv/platform/pricing/
- Cloudflare — SPA routing: https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/
- Cloudflare — Turnstile get started: https://developers.cloudflare.com/turnstile/get-started/
- Cloudflare — Email Service pricing (via search result): https://developers.cloudflare.com/email-service/platform/pricing
- Dodo Payments — Webhooks: https://docs.dodopayments.com/developer-resources/webhooks
- Dodo Payments — Checkout Sessions: https://docs.dodopayments.com/developer-resources/checkout-session
- Dodo Payments — Customer Portal: https://docs.dodopayments.com/features/customer-portal
- Dodo Payments — Purchasing Power Parity: https://docs.dodopayments.com/features/purchasing-power-parity
- Composio — Docs index: https://docs.composio.dev/llms.txt
- Composio — Sessions overview: https://docs.composio.dev/docs/sessions
- Composio — TypeScript sessions reference (SDK 0.36.0): https://docs.composio.dev/reference/sdk-reference/typescript/sessions
- Composio — Restrict tool access: https://docs.composio.dev/docs/sessions/tool-access
- Composio — Authentication: https://docs.composio.dev/docs/authentication
- Composio — Manual auth management: https://docs.composio.dev/docs/authentication/manually-authenticating
- Composio — Execute session tools: https://docs.composio.dev/docs/sessions/executing-tools
- SnapDOM README (limitations, redaction, cross-origin behavior): https://github.com/zumerlab/snapdom/blob/main/README.md
- npm registry metadata (`npm view`) for `@tanstack/react-start`, `@tanstack/react-router`, `@cloudflare/vite-plugin`, `wrangler`, `create-cloudflare`, `@composio/core`, `dodopayments`, `preact` — 2026-12-28.
- Local reference clone: `/Users/falakgala/.t3/scratch/_refs/waitlyze` (`src/lib/billing/*`, `src/app/actions/billing.js`, `src/app/api/webhooks/dodo/route.js`, `src/lib/integrations/*`, `migrations/0005_composio_integrations.sql`, `.env.example`).
- Third-party (lower confidence): Dodo fee summary https://www.pocketsflow.com/blog/dodo-payments-fees-explained ; Turnstile free-tier limits https://prosopo.io/tools/cloudflare-turnstile-pricing/ ; Cloudflare free-plan rate limiting summary https://dev.to/epifive/cloudflare-free-plan-what-is-included-the-limits-and-when-to-upgrade-41f4
