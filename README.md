<p align="center">
  <img src="apps/web/public/logo-mark.svg" width="64" height="64" alt="Pinloom mark" />
</p>

<h1 align="center">Pinloom</h1>

<p align="center"><strong>Client feedback that lands on the exact element.</strong></p>

<p align="center">
  <a href="https://pinloom.morrowoodstudio.dev">Website</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/agents">AI Agents</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/compare">Compare</a> ·
  <a href="https://pinloom.morrowoodstudio.dev/use-cases">Use Cases</a> ·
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
- **Real billing.** Dodo Payments handles checkout, subscriptions, tax, local currency, the customer portal and webhooks. Free and Pro limits are enforced server side.

## Stack

| Layer | Choice |
|---|---|
| Web app | TanStack Start 1.170, TanStack Router, React 19, Vite 8, Tailwind CSS 4 |
| Hosting | Cloudflare Workers with `@cloudflare/vite-plugin` and `cloudflare.config.ts` (`cf` CLI) |
| Data | Cloudflare D1 (SQLite), R2 (private uploads), KV (OAuth state) |
| Billing | Dodo Payments 2.68 (hosted checkout, webhooks, customer portal) |
| Integrations | Direct email/Slack/Google Chat + Composio 0.36 (OAuth app connections, Gmail delivery fallback) |
| Widget | `packages/widget`, vanilla TypeScript + open Shadow DOM, built with esbuild |
| Fonts | Figtree Variable, Geist Mono Variable via Fontsource |

No Next.js. No server-side proxy of client sites.

## Repository layout

```
apps/web/
  migrations/              D1 schema (0001_init.sql)
  public/                  widget.js, demo-site.html, icons, brand assets
  src/routes/              landing, compare pages, login, signup, app/*, api/*, r/$token, status/$token
  src/components/          marketing, dashboard and shared UI
  src/server/              auth, projects, notes, review API, deliveries, Dodo, Composio
  src/styles/              landing, demo, dashboard, docs styles
  cloudflare.config.ts     Worker + D1/R2/KV bindings, custom domain, secrets
  wrangler-free deploy     pnpm deploy (vite build then cf deploy --prebuilt)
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
| `DODO_PAYMENTS_ENVIRONMENT` | `test_mode` or `live_mode` |
| `DODO_PAYMENTS_API_KEY` | Server-side Dodo API key |
| `DODO_PAYMENTS_WEBHOOK_KEY` | Standard Webhooks signing secret |
| `DODO_PRO_MONTHLY_PRODUCT_ID`, `DODO_PRO_ANNUAL_PRODUCT_ID` | Pro $10/mo and $70/yr products. Legacy Studio and Agency product IDs are still mapped to Pro. |
| `COMPOSIO_API_KEY` | Composio user or project key |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional direct email sender. Without Resend, a connected Gmail account is used as fallback |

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
- `/api/app/projects*`, `/api/app/review-links/*`, `/api/app/notes*`, `/api/app/integrations*`, `/api/app/composio`
- `/api/v1/review`, `/api/v1/review/notes` (public, token-scoped, CORS)
- `/api/mcp` (stateless Streamable HTTP remote MCP server, Pro Bearer token `plm_*`)
- `/api/checkout`, `/api/billing/portal`, `/api/webhooks/dodo`
- `/api/integrations/composio/callback`

## MCP server & AI agent discovery

Pro workspaces expose a stateless Streamable HTTP MCP server at `POST https://pinloom.morrowoodstudio.dev/api/mcp` (protocol versions `2025-06-18`, `2025-03-26`, `2024-11-05`), authenticated with a workspace-scoped `Authorization: Bearer plm_*` token created in Settings → Agent access.

Five workspace-scoped tools are registered:

- `list_projects` (read-only) — list active projects with ids, URLs, open & total note counts
- `list_notes` (read-only) — filter notes by `projectId`, `status` (`open` | `resolved` | `all`), and `limit` (1–50)
- `get_fix_packet` (read-only) — build a structured Markdown fix packet by `noteIds` or `projectId` + `status`
- `reply_to_note` (write) — post a studio reply (`noteId`, `body` up to 4000 chars)
- `resolve_note` (write, idempotent) — mark a note resolved (`noteId`, optional `summary` up to 2000 chars)

Machine-readable discovery files live under `apps/web/public/`:

- [`llms.txt`](apps/web/public/llms.txt) and [`llms-full.txt`](apps/web/public/llms-full.txt)
- [`SKILL.md`](apps/web/public/SKILL.md) (setup snippets for Claude Code, Cursor, Codex & safe workflow rules)
- [`.well-known/mcp.json`](apps/web/public/.well-known/mcp.json) (SEP-2127 MCP Server Card)
- [`.well-known/agent-card.json`](apps/web/public/.well-known/agent-card.json) (A2A Agent Card)

## Plans

| Plan | Price | What is included |
|---|---|---|
| Free | $0 | 1 project, 20 notes per month, 1 integration, unlimited client reviewers, Pinloom badge |
| Pro | $10/mo or $70/yr | Unlimited projects and notes, screenshot capture, email + Slack + Google Chat + Composio apps, team members, AI agent access, fix packets, badge removal |

Dodo Payments is the merchant of record. Limits and plan entitlements are enforced on the server from webhook-maintained subscription state.

## Testing

- `pnpm typecheck` and `pnpm build` pass from a clean checkout.
- Backend flow tested against a real Worker runtime: signup/login, projects, review links, note ingest, limits, replies, resolve, integrations, Dodo webhook transitions and signature checks.
- Landing, demo, dashboard, widget and comparison pages verified in Chromium at desktop and mobile widths, including keyboard flows and overflow checks.
- `apps/web/public/demo-site.html` is a standalone client site example wired to the real widget for end-to-end testing.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) and [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report security issues privately as described in [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Falak Gala.
