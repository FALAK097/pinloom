<p align="center">
  <img src="apps/web/public/logo-mark.svg" width="64" height="64" alt="Pinloom mark" />
</p>

<h1 align="center">Pinloom</h1>

<p align="center"><strong>Client feedback that lands on the exact element.</strong></p>

<p align="center">
  <a href="https://pinloom.morrowoodstudio.dev">Website</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/agents">AI Agents</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/self-host">Self-Host (MIT)</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/compare">Compare</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/use-cases">Use Cases</a> ·
  <a href="https://pinloom.userjot.com/feedback">Feedback</a> ·
  <a href="https://pinloom.userjot.com/roadmap">Roadmap</a> ·
  <a href="https://pinloom.userjot.com/updates">Changelog</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/refund-policy">7-Day Refunds</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/agent-instructions.md">agent-instructions.md</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/openapi.json">openapi.json</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/llms.txt">llms.txt</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/SKILL.md">SKILL.md</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/.well-known/mcp.json">mcp.json</a> ·
  <a href="https://github.com/FALAK097/pinloom">GitHub</a>
</p>

Pinloom is an open-source client review tool for web studios. Add one script tag to a client site, send a private review link, and let your client pin notes directly onto the page. Every note lands in your studio inbox, can notify email, Slack or Google Chat, and exports as a fix packet for Claude Code, Codex, Cursor or any MCP-capable agent.

Runs in production at **https://pinloom.morrowoodstudio.dev** on Cloudflare Workers.

## What it does

- **Client review without accounts.** Your client opens a private link, clicks an element, picks a type (change, copy, bug, question) and writes in their own words.
- **Real context, not a screenshot scavenger hunt.** Pinloom captures the page URL, selector, element text, element HTML, viewport and browser. It never reads input values, passwords, cookies or keystrokes.
- **Studio inbox with a closed loop.** Reply, resolve and let the client see status on the same review link. Copy a whole note or round as structured markdown for your agent.
- **Delivery where you work.** Direct email, Slack and Google Chat webhooks on every paid plan. Pro adds Composio app connections (Gmail, Slack, Linear, GitHub, Notion, Jira) with one-click OAuth. Connected Gmail is also used as the email sender when no Resend key is configured.
- **Tiny widget.** Vanilla TypeScript, open Shadow DOM, zero runtime dependencies, 15.2 KB gzipped. It stays hidden on normal site visits and only activates with a valid review token.
- **Auth & Verification**: Email + Password with mandatory **6-digit Email OTP verification**, passwordless Email OTP login, **Google OAuth (PKCE S256)**, and real OTP-verified **Forgot Password** reset flow.
- **Branded Platform Emails**: Powered natively by **Cloudflare Email Service** (`send_email` binding configured via `cf` CLI, with Resend fallback for self-hosters) - covers OTP verification, sign-in OTP, password reset/changed, welcome email, team invite/accepted/removed, 3-step hourly onboarding sequence (Day 1, Day 3, Day 7 with RFC 8058 one-click unsubscribe), Dodo billing/refund emails, Enterprise inquiry + auto-reply, and round feedback digests.
- **Real billing & 7-day refund policy**: Dodo Payments handles checkout, one-time and monthly billing, tax, local currency, customer portal, immediate sync, and webhooks. Pinloom Cloud has no free tier; Pro is $19 one-time (regularly $29) or $5/month (regularly $10), and every Cloud payment carries a **7-day full refund policy** from payment date. Self-hosted deployments (`SELF_HOSTED="true"`) unlock every Pro feature for $0.

## Stack

| Layer | Choice |
|---|---|
| Web app | TanStack Start 1.170, TanStack Router, React 19, Vite 8, Tailwind CSS 4 |
| Hosting | Cloudflare Workers with `@cloudflare/vite-plugin` and `cloudflare.config.ts` (`cf` CLI) - or self-host natively with one curl command |
| Data | Cloudflare D1 (SQLite), R2 (private uploads), KV (OAuth state) |
| Billing | Dodo Payments 2.68 (hosted checkout, webhooks, customer portal) |
| Integrations | Direct email/Slack/Google Chat + Composio 0.36 (OAuth app connections, Gmail delivery fallback) |
| Widget | `packages/widget`, vanilla TypeScript + open Shadow DOM, built with esbuild |
| Fonts | Figtree Variable, Geist Mono Variable via Fontsource |

No Next.js. No server-side proxy of client sites.

## Repository layout

```
scripts/selfhost-start.mjs  native self-host runtime (env, auto-migrations, preview server)
apps/web/
  migrations/              D1 schema (0001_init.sql)
  public/                  widget.js, demo-site.html, install.sh, agent discovery files, OpenAPI, icons
  src/routes/              landing, compare pages, login, signup, app/*, api/*, r/$token, status/$token
  src/components/          marketing, dashboard and shared UI (including AskAiSection)
  src/server/              auth, agent tokens, projects, notes, review API, deliveries, Dodo, Composio, MCP
  src/styles/              landing, demo, dashboard, docs styles
  cloudflare.config.ts     Worker + D1/R2/KV bindings, custom domain, secrets
packages/widget/           embeddable widget source and build
```

## Local development

Requires Node 22.12+ and pnpm 12.

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm build        # builds packages/widget, regenerates routes, builds Worker output
pnpm typecheck
pnpm deploy       # build + cf deploy --prebuilt
```

Pushes to `main` automatically run `.github/workflows/ci.yml` (typecheck + build) and `.github/workflows/deploy.yml` (typecheck + tests + build + `cf deploy --prebuilt --force` to Cloudflare Workers). The deploy workflow uses the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets.

Copy `apps/web/.dev.vars.example` to `apps/web/.dev.vars` for local secrets. Never commit `.dev.vars`. On Cloudflare, set the same keys as Worker secrets with `cf workers secrets update`.

### Cloudflare resources

`apps/web/cloudflare.config.ts` declares:

- Worker `pinloom`, custom domain `pinloom.morrowoodstudio.dev`, workers.dev disabled
- D1 binding `DB` (`pinloom-db`)
- R2 binding `FILES` (`pinloom-screenshots`, private)
- KV binding `CACHE` (`pinloom-cache`)
- Text var `APP_URL`

Apply migrations with:

```bash
cd apps/web
cf d1 migrations apply <D1_DATABASE_ID> --dir ./migrations
```

### Environment variables

| Variable | Purpose |
|---|---|
| `APP_URL` | Canonical origin, `https://pinloom.morrowoodstudio.dev` |
| `SELF_HOSTED` | Set `"true"` on self-hosted MIT deployments to unlock every Pro feature for $0 |
| `EMAIL_FROM` / `EMAIL_FROM_NAME` | Verified Cloudflare Email Service (or Resend) sender address & name |
| `UNSUBSCRIBE_SECRET` | Optional HMAC signing secret for onboarding unsubscribe links |
| `DODO_PAYMENTS_ENVIRONMENT` | `test_mode` or `live_mode` |
| `DODO_PAYMENTS_API_KEY` | Server-side Dodo API key (Cloud only) |
| `DODO_PAYMENTS_WEBHOOK_KEY` | Standard Webhooks signing secret (Cloud only) |
| `DODO_PRO_LIFETIME_PRODUCT_ID` | Pro $19 one-time lifetime product ID (Dodo Payments One-Time product, regularly $29). |
| `DODO_PRO_MONTHLY_PRODUCT_ID` | Pro $5/month subscription product ID (Dodo Payments Subscription product, regularly $10). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth PKCE S256 credentials |
| `COMPOSIO_API_KEY` | Composio user or project key |
| `RESEND_API_KEY` | Optional email fallback for self-hosters without Cloudflare Email Service |

## How a review works

1. A studio signs up, creates a project with its site URL and copies the embed snippet from the project page.
2. The site includes:

```html
<script src="https://pinloom.morrowoodstudio.dev/widget.js" data-pinloom-key="pk_live_..." defer></script>
```

3. The studio creates a review link and sends `https://pinloom.morrowoodstudio.dev/r/<token>` to the client.
4. The link redirects to the client site and appends `pinloom_review=<token>`. The widget validates the token, activates review mode and stays invisible for everyone else.
5. The client pins notes and sends. Pinloom stores the round, delivers it to configured channels and shows status at `/status/<token>`.

API routes live under:

- `/api/auth/*`
- `/api/app/projects*`, `/api/app/notes*`, `/api/app/integrations*`, `/api/app/composio`, `/api/app/team*`, `/api/app/tokens*`, `/api/app/screenshots` - accept a session cookie or `Authorization: Bearer plm_*`
- `/api/v1/review`, `/api/v1/review/notes` (public, token-scoped, CORS)
- `/api/mcp` (stateless Streamable HTTP remote MCP server, Bearer token `plm_*`)
- `/api/agent` (machine-readable capability catalog), `/openapi.json` (OpenAPI 3.1)
- `/api/checkout`, `/api/billing/portal`, `/api/webhooks/dodo`
- `/api/integrations/composio/callback`

## Agent-first MCP server & REST API

Every workspace exposes a full-product, stateless Streamable HTTP MCP server at `POST https://pinloom.morrowoodstudio.dev/api/mcp` (protocol versions `2025-06-18`, `2025-03-26`, `2024-11-05`), authenticated with one workspace-scoped `Authorization: Bearer plm_*` token created in Settings → API keys. The **same token** authenticates every authenticated REST route under `/api/app/*` and `GET /api/auth/me`, so agents can do everything the dashboard can do.

MCP capabilities: **28 tools**, **3 resources**, **3 prompts** - all workspace-scoped (tool schemas never accept a `workspaceId`):

- Read: `get_workspace`, `list_projects`, `get_project`, `list_notes`, `get_note`, `get_fix_packet`, `list_integrations`, `list_team`
- Write: `create_project`, `update_project`, `delete_project`, `create_review_link`, `revoke_review_link`, `reply_to_note`, `resolve_note`, `reopen_note`, `create_integration`, `delete_integration`, `test_integration`, `invite_team_member`, `revoke_team_invite`, `update_team_member_role`, `remove_team_member`
- Resources: `pinloom://workspace/overview`, `pinloom://projects`, `pinloom://guide`
- Prompts: `fix_open_notes`, `triage_inbox`, `draft_client_reply`

Machine-readable discovery files live under `apps/web/public/` and are served from the site root (or your self-hosted domain):

- [`agent-instructions.md`](apps/web/public/agent-instructions.md) - complete agent onboarding, auth, MCP, REST, curl-install guide
- [`openapi.json`](apps/web/public/openapi.json) - OpenAPI 3.1 spec for the full REST API
- [`llms.txt`](apps/web/public/llms.txt) and [`llms-full.txt`](apps/web/public/llms-full.txt)
- [`SKILL.md`](apps/web/public/SKILL.md) (setup snippets for Claude Code, Cursor, Codex & safe workflow rules)
- [`.well-known/mcp.json`](apps/web/public/.well-known/mcp.json) (SEP-2127 MCP Server Card)
- `/api/agent` - runtime JSON catalog of MCP tools, resources, prompts, REST routes, auth, and self-hosting
- `/install.sh` - one-line native self-host installer

## Plans & Self-Hosting

| Edition | Price | What is included |
|---|---|---|
| **Cloud Pro** | ~~$29~~ $19 one-time or ~~$10~~ $5/month | Unlimited projects, notes, automatic screenshots, email + Slack + Google Chat + Composio apps, unlimited team members, full MCP + REST API access, fix packets, badge removal, **7-day full refund policy** |
| **Cloud Enterprise** | Custom | Dedicated Cloudflare deployment, custom SLA, DPA, invoicing, and security review support |
| **Self-Hosted (MIT)** | $0 forever | Full source with `SELF_HOSTED="true"` unlocking every Pro feature - run with one curl command (`curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash`) or deploy to your own Cloudflare account |

### Self-host with one curl command

```bash
curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash
```

Open `http://localhost:3000` - no Docker, no git clone, no Cloudflare account, no sudo. Everything installs natively into `~/.pinloom` (`app`, `data`, `pinloom.env`, `pinloom.log`, `bin/pinloom`), Node.js 22.12+ is downloaded locally if needed, migrations run automatically, and OTP codes print to the log (`pinloom logs`) until Resend is configured. Manage with `pinloom status|logs|restart|stop|start|upgrade`. See [SELF_HOSTING.md](SELF_HOSTING.md) for email, custom domain, upgrades, and the optional Cloudflare wizard.

Dodo Payments is the merchant of record for Pinloom Cloud. Every Cloud payment is covered by our [7-day refund policy](https://pinloom.morrowoodstudio.dev/refund-policy).

## Testing

- `pnpm typecheck` and `pnpm build` pass from a clean checkout.
- Backend flow tested against a real Worker runtime: signup/login, projects, review links, note ingest, limits, replies, resolve, integrations, Dodo webhook transitions and signature checks.
- Landing, demo, dashboard, widget and comparison pages verified in Chromium at desktop and mobile widths, including keyboard flows and overflow checks.
- `apps/web/public/demo-site.html` is a standalone client site example wired to the real widget for end-to-end testing.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Falak Gala.
