# Pinloom roadmap

**Status:** Phase 0 complete (landing + contract). Phase 1 is next.
**Last updated:** 28 December 2026

Each phase must be useful on its own. Do not start the next phase until the current phase’s acceptance criteria pass on a real client review.

---

## Phase 0 — Foundation (this repository) ✅

**Outcome:** anyone can understand, evaluate, price and star Pinloom in three minutes; the repo has a real Cloudflare deployment and a documented contract for the widget.

### Delivered
- [x] Market research: Pastel + direct competitors, agent-annotation wave, stack/Dodo/Composio/widget research, synthesis.
- [x] Name, brand, logo mark, favicon, OG image, colour and type system, brand guide and `/brand` page.
- [x] TanStack Start 1.170 + Vite 8 + React 19 site on Cloudflare Workers via `@cloudflare/vite-plugin@2.2.3` and `cf` CLI (`cloudflare.config.ts`). No Next.js.
- [x] Landing page with live, no-signup interactive demo: select element → comment → pin → send → studio inbox receipt → agent fix packet + copy → resolve.
- [x] Pricing section: Free / Studio $19 ($15 annual) / Agency $49 ($41 annual) with monthly/annual toggle.
- [x] Dodo Payments checkout creation route `POST /api/checkout` with env-driven product IDs, same-origin check, body cap and in-isolate rate limit; honest fallback dialog when Dodo is not configured.
- [x] Docs page covering quickstart contract, concepts, architecture, agent handoff/MCP, performance/security, Dodo billing, Composio integrations, roadmap.
- [x] Privacy, terms, brand, 404, sitemap, robots, llms.txt, structured data, OG/Twitter metadata.
- [x] Open-source repo files: MIT license, README, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, CI workflow, env examples.
- [x] Responsive verification at 1440, 390 and 320 widths; no horizontal document overflow; keyboard Escape closes modal; demo flow tested in Ardia.

### Phase 0 acceptance criteria
- `pnpm typecheck` and `pnpm build` pass.
- Landing renders with zero console errors; interactive demo completes the full loop at 1440px and 390px.
- Checkout without env returns JSON 503 with a clear UI fallback; invalid origin returns 403; invalid payload returns 400.
- Every link resolves to a real page, GitHub file path, or documented external destination.

### Known Phase 0 limits (intentional)
- Widget is not yet shipped; the demo is a high-fidelity React prototype and the docs label it.
- No auth/dashboard/DB yet. `/api/checkout` creates a hosted session but subscriptions are not yet reconciled into workspaces.
- GitHub repo is local until the owner pushes it; `pinloom.dev` must be registered and attached to Cloudflare by the owner.
- Dodo product IDs and Cloudflare secrets do not exist yet.

---

## Phase 1 — Core loop (the real widget) 🔜

**Outcome:** a studio can install the real widget on one staging site, send a private link to a client, and receive actionable notes by email, Slack and Google Chat. One full client review works end to end without a dashboard account.

**Suggested window:** 2–3 focused weeks.

### 1.1 Repository and packages
- [ ] Add `packages/widget` (vanilla TypeScript, separate IIFE build) and `packages/core` only if shared schemas justify it. No React in the widget bundle.
- [ ] Add `size-limit` (or equivalent) in CI: initial widget bundle ≤ **15 kB gzip**; fail the build above budget.
- [ ] `packages/widget` exports `pinloom` npm package (or `@pinloom/widget`) with `init()` and auto-init from the script tag; `defer`-safe; idempotent if loaded twice.
- [ ] Add Playwright/Ardia smoke fixture: a host page with aggressive CSS, CSS reset, z-index 9999 elements, dark mode, iframe and a form with sensitive fields.

### 1.2 Widget capture
- [ ] Open Shadow DOM root for all widget UI; no host styles affected, no global CSS injected. Verify with computed styles on host page before/after.
- [ ] Launcher is hidden unless the URL has a valid signed review token (`?pinloom_review=…`) or the project is in public mode. Wrong/expired token shows nothing.
- [ ] Pointer picker: hover highlight + selector label chip (≤ 1.5px outline, label near element, not clipped by viewport); click selects; Escape exits; clicking a second element switches selection.
- [ ] Text-selection mode for copy changes: quote text and allow replacement suggestion.
- [ ] Note composer: one textarea (“What should change?”), type chips (Change / Copy / Bug / Question), target chip (selector), Cancel / Pin note. ⌘/Ctrl+Enter adds; Escape closes. Disabled when empty.
- [ ] Selection tray: numbered pins, edit/delete drafts, note count, Send once per round.
- [ ] Selector engine: prefer stable ids, `data-testid`, landmark/name attributes, then a shortest unique class/tag path; fallback `nth-of-type`; cap length; never include values of inputs, tokens, emails, query secrets. Unit tests for brittle DOM cases.
- [ ] Capture: page URL (without hash/secret query params unless allowlisted), title, viewport, device pixel ratio, browser/OS, element text (truncated, redacted), element HTML snippet (truncated, sensitive attributes stripped), element bounding box. No input values, no cookies, no localStorage.
- [ ] Screenshots: lazy-loaded, opt-in per submission, preview before send, redact/mask sensitive elements, default OFF in v0.1. If capture fails, submit metadata-only with a visible note.
- [ ] Console tail and failed requests: optional, off by default, only capture after review mode is explicitly enabled, cap count/length, never capture request bodies or headers. Ship after core capture works.

### 1.3 Ingest API and storage
- [ ] Public key format `pk_live_…` / `pk_test_…`; stores only project id + origin allowlist; cannot read or mutate.
- [ ] `POST /api/v1/reviews/:token/notes` (or equivalent) with strict Zod schema, max body size, max note count, max text length; CORS limited to project origins + review link origin.
- [ ] Signed review tokens: HMAC or signed opaque token with project id, expiry, optional password gate later; revocable. Token never reveals project secrets.
- [ ] D1 schema: `projects`, `review_links`, `review_rounds`, `notes`, `deliveries`, `webhook_endpoints` (minimum viable columns documented in architecture).
- [ ] D1 queries parameterized; indexes for project+status, round, created_at.
- [ ] Cloudflare Turnstile on ingest (or before public launch; for invite-only links, rate limit + token signature is the v0.1 minimum). Decide and record.
- [ ] Layered rate limits: per IP / token / project; return 429 with Retry-After. Never let a retry duplicate notes (client-generated idempotency key per round).
- [ ] Sanitize/escape all user text on output. Client notes are displayed as text, never HTML. URLs are validated and rendered as plain text.
- [ ] Private R2 bucket for screenshots when enabled; presigned short-lived URLs or Worker proxy; no public bucket.

### 1.4 Delivery
- [ ] Email via Resend: one message per round, from a verified Pinloom subdomain; subject includes project + note count; reply-to or deep link to inbox.
- [ ] Slack incoming webhook adapter: Block Kit card with project, page, note count, first note(s), view link; test button in setup docs.
- [ ] Google Chat incoming webhook adapter: Cards v2 message with same info.
- [ ] Outbox pattern in D1 + Cloudflare Queue for retries; idempotency key per (round, channel). Failed delivery shown in studio view; secrets never logged.
- [ ] No Composio in Phase 1 — direct webhooks + email only.

### 1.5 Studio inbox (no accounts yet)
- [ ] Passwordless magic-link or one-time owner link for the studio to view its inbox; no public listing of notes.
- [ ] Inbox lists rounds and notes with type, selector, text, status (Open / Resolved), page, viewport, screenshot thumbnail if present.
- [ ] Note thread: studio reply, status change Open → Resolved / Reopen; client notices by email (and sees status on the review link).
- [ ] Client review page: same signed link shows “Open / Resolved” summary and a simple “Thanks — all caught up” state. No account.
- [ ] Copy as markdown fix packet per note/round (same format as the demo).
- [ ] Export round as markdown; CSV later.
- [ ] Studio settings: project name, allowed domains, notification channels, badge on/off.

### 1.6 Embed distribution
- [ ] Serve `/widget.js` from Cloudflare static assets (or a separate tiny Worker/route) with `Cache-Control: public, max-age=31536000, immutable` and versioned filename; short cache for pointer.
- [ ] `Content-Type: application/javascript; charset=utf-8`; optional SRI hash documented.
- [ ] Versioning and changelog for embed script; deprecation policy (old majors supported for ≥ 12 months).
- [ ] Quickstart docs updated from “contract” to “shipped” with real copy-paste test results.

### Phase 1 acceptance criteria
1. On a host page with a CSS reset, Tailwind preflight, dark mode and a z-index 9999 overlay, the widget renders correctly and changes **zero** computed styles on host elements.
2. Initial widget transfer is ≤ 15 kB gzip (JS) and adds no render-blocking requests; Lighthouse/WebPageTest comparison on a fixture site shows no measurable LCP/CLS regression from the deferred script.
3. A non-technical reviewer opens the review link on desktop and mobile, adds three notes (including one text selection), and sends; the studio receives one email and one Slack and one Google Chat message with correct links.
4. Each note captures selector, page URL, element text, viewport and browser; a note still submits if screenshot capture is disabled or fails.
5. A note cannot read other notes, cannot be submitted after token revocation, and is rejected from a non-allowlisted origin.
6. Studio can reply and mark resolved; the client sees the resolved state on the same link; the round shows resolved in the inbox.
7. Copy as markdown yields a packet that a coding agent (Claude Code/Codex/Cursor) can use to locate the element in a real project without follow-up questions.
8. CI enforces typecheck, build and widget size budget; a smoke E2E test runs the full loop locally.

### Phase 1 metrics (instrument from day one, minimal)
- Time from opening review link to first note.
- Notes per round; rounds per project; % notes needing a clarification reply.
- Delivery success rate by channel; p95 ingest latency; widget load size and errors.
- Time from send to first studio action (reply/resolve).

### Phase 1 non-goals
Composio, MCP, accounts/teams, billing webhooks, white-label, PDFs/video, analytics dashboards, AI triage.

---

## Phase 2 — Accounts, billing and self-serve 🧱

**Outcome:** another studio can sign up, create a project, pay through Dodo, and run reviews without the founder touching their account.

### Scope
- [ ] Auth: email magic link (primary) + GitHub/Google OAuth optional; secure sessions/cookies; CSRF protection for server functions. Use a proven library rather than rolling crypto.
- [ ] Workspaces, members, roles (Owner / Admin / Member); projects belong to workspace; secrets encrypted at rest; audit log for sensitive actions.
- [ ] Dashboard: onboarding checklist (create project → install script → add integration → send first review link), project list, inbox, settings, billing.
- [ ] Dodo products: create four subscription products (Studio monthly/annual, Agency monthly/annual) in one Product Collection; enable Adaptive Currency and per-product PPP in Dodo dashboard.
- [ ] Dodo webhook route: raw-body Standard Webhooks signature verification via `webhooks.unwrap()`; `webhook-id` receipt table for idempotency; handle subscription active/updated/past_due/on_hold/paused/resumed/renewed/plan_changed/cancelled/failed/expired and payment.succeeded; refuse conflicting metadata to force retry; code-side entitlements.
- [ ] Checkout with authenticated owner context + metadata (workspaceId, plan, interval, intentId); return page waits for webhook or reconciles via `checkoutSessions.retrieve`; never fulfil from query params.
- [ ] Customer portal link via Dodo `customers.customerPortal.create`; billing settings page.
- [ ] Entitlements enforced in DB/API: Free 1 active site / ~20 items per month / 1 integration / badge; Studio 5 sites / unlimited / white-label / email+Slack+GChat + fix-packet export; Agency unlimited sites / team / MCP + agent handoff / priority support. Grace period on past_due/on_hold consistent with Waitlyze logic.
- [ ] Regional pricing preview: `checkoutSessions.preview` cached per country on `/api/pricing/regional` (or server loader); fallback to USD static pricing if Dodo unavailable. Keep USD table as source of truth for JSON-LD.
- [ ] White-label: logo upload, accent colour, hide “Powered by Pinloom” badge (Studio+); do not allow removing legal/footer links where required.
- [ ] Abuse prevention: per-plan usage caps, project suspension, domain verification, reviewer-link expiry/rotation.
- [ ] Replace the landing page’s “Founding studios are opening” fallback only when billing is live; keep fallback for self-hosted/unconfigured deploys.

### Phase 2 acceptance criteria
- A new studio signs up, creates a project, copies the script, sends a review link and upgrades via Dodo test mode without manual intervention.
- Webhook duplicate/replay and out-of-order tests pass; an interrupted payment is reconciled correctly; cancelling in the portal downgrades only at period end (or per Dodo setting).
- A workspace can never see another workspace’s notes, screenshots or delivery logs; authz tests cover cross-tenant access on every route.
- Regional pricing preview works when Dodo is healthy and falls back cleanly when it is not.
- Checkout route and webhook are rate-limited and emit structured error codes without secrets.

---

## Phase 3 — Agent bridge and Composio ⚙️

**Outcome:** feedback becomes faster fixes, and studios can push notes into the apps they already use.

### Scope
- [ ] `packages/mcp`: MCP server over stdio (local/self-host) and remote MCP (OAuth, hosted) exposing at least: `list_pending_notes`, `get_fix_packet`, `reply_to_note`, `resolve_note`; read-only scopes by default; write tools require explicit grant.
- [ ] Fix packet format v1: Markdown (human/agent paste) + JSON (machine) with selector, element snippet, page, viewport, reviewer words, type, severity, screenshot URL (signed/expiring), status, thread, optional console tail, acceptance checklist. Version the schema and publish docs.
- [ ] "Copy for Claude Code / Codex / Cursor" presets: same packet with a short framing line; no hidden prompt injection; user text clearly quoted.
- [ ] Optional source enrichment: a tiny build plugin (Vite first, Next adapter later) emits a component/source map for a project; widget captures a stable element id; server joins to component/file paths. Strictly opt-in; never ship source paths to a public bundle. Design before building.
- [ ] Composio integration: `@composio/core` sessions with deterministic, allow-listed `(toolkit, tool slug)` presets per event (`feedback.sent`, `note.replied`, `digest.weekly`). Tokens live at Composio; store connected-account references only. `manageConnections: false`, remove `destructiveHint` tools, validate slugs at runtime, block destructive names, log only codes/request IDs.
- [ ] Initial Composio toolkits: Slack, Linear, GitHub; then Google Chat (custom OAuth config if required), Jira, Notion, Gmail digest. Start with direct channels still working.
- [ ] Connection UI: connect/reconnect/disconnect, status from Composio, attempt verification on callback, expiry webhook handling.
- [ ] Outbox/queue pipeline with idempotency and delivery receipts (resultType, logId); retries only where safe; “delivery uncertain” surfaced to the studio, not silently retried for non-idempotent posts.
- [ ] Client status page: a shareable, no-login page showing open/resolved notes in plain language and “resolved” summary; optional email receipt when studio marks resolved.
- [ ] Docs: agent handoff, MCP setup, data access, prompt safety, Composio permissions.

### Phase 3 acceptance criteria
- In a real Next.js/Vite project, pasting or MCP-fetching a fix packet lets Claude Code/Codex/Cursor locate the element and implement a client note without asking which element it is (test with at least 5 representative notes).
- MCP tools enforce project ownership + tool scopes; read-only agent cannot resolve or read other projects.
- Composio delivery works for Slack, Linear and GitHub; a disconnected account surfaces “needs reconnect”; destructive tools are provably blocked by tests.
- Client can see a resolved note on the status page within 10 seconds of the studio marking it resolved.
- No OAuth tokens are stored in Pinloom’s database or logs.

---

## Phase 4 — Hardening, scale and self-hosting 🛡️

**Outcome:** stable enough for steady agency volume; a stranger can self-host from the README.

### Scope
- [ ] Turnstile (or equivalent) on public ingest/review-link auth; bot/abuse playbooks; link revocation.
- [ ] Performance: enforce size budgets in CI; add a public performance page with measured numbers for the real widget; test on slow 3G/mobile; verify CLS/LCP impact on fixtures.
- [ ] Reliability: queue retries, DLQ review, budget alerts, structured logs/metrics, uptime checks, backups/export for D1 and R2, data retention controls.
- [ ] Security: third-party pen-test checklist, dependency scanning (Dependabot/Renovate + audit), secret scanning, CSP guidance, vulnerability disclosure process, subprocessor list, DPA template.
- [ ] White-label polish: custom domains (Cloudflare for SaaS) or branded review links, email sender domain verification for studios.
- [ ] Self-host guide: one-click Cloudflare deploy, D1 migrations, optional modules (billing off, Composio off), Docker? (Cloudflare-first; Docker optional later).
- [ ] Public roadmap/changelog, issue templates, good-first-issues, release automation, npm publish with provenance.
- [ ] Cost model verified in Cloudflare/Dodo dashboards; document cost traps (KV writes, D1 row scans, DO duration, R2 storage change Jan 2027, queue retries).

### Phase 4 acceptance criteria
- Self-host walkthrough goes from fork to working review link on a fresh Cloudflare account in under 30 minutes using only the README.
- A documented load test at 10× target traffic meets latency SLO; failure modes (Dodo down, Composio down, email bounce, R2 error) degrade gracefully and are visible.
- No critical/high findings from an independent security review remain open.
- Public performance page matches measured bundle sizes and real fixture results.

---

## Cross-cutting definition of done

Every feature:
- Works at 320, 390, 768, 1024, 1440 widths; keyboard accessible; visible focus; reduced-motion safe.
- Has a test at the right level (unit for pure logic/selectors, integration for API/Dodo signatures, E2E smoke for the client loop).
- Has docs updated in the same PR (docs page + markdown + env example).
- Does not log secrets, note text or reviewer PII beyond what is required; errors use codes + request IDs.
- Manually verified in Ardia (or the shared browser) before claiming done.

## Explicitly out of scope until Phase 4+
- PDF/image/video markup; surveys; session replay; heatmaps; public roadmap voting; mobile SDK; Slack/Teams OAuth bots; AI auto-fix PRs without human approval; enterprise SSO/SOC 2.

## Immediate next actions (Phase 1, in order)
1. Register `pinloom.dev`, attach to Cloudflare, deploy Phase 0, create GitHub repo and push.
2. Create a real staging fixture and decide screenshot library + exact metadata schema.
3. Build `packages/widget` capture prototype with size-limit in CI (launcher + picker + composer only).
4. Build ingest + signed review link + D1 notes + email delivery; dogfood on one real client review.
5. Add Slack + Google Chat webhooks; add studio inbox magic link; close the loop with resolve + markdown export.
6. Run the Phase 1 acceptance test on one real client project before adding accounts or billing.
