<p align="center">
  <img src="apps/web/public/logo-mark.svg" width="64" height="64" alt="Pinloom mark" />
</p>

<h1 align="center">Pinloom</h1>

<p align="center"><strong>Client feedback that lands on the exact element — and closes the loop.</strong></p>

<p align="center">
  <a href="https://pinloom.dev">Website</a> ·
  <a href="https://pinloom.dev/docs">Docs</a> ·
  <a href="#status">Status</a> ·
  <a href="docs/roadmap.md">Roadmap</a> ·
  <a href="docs/research/00-market-research-synthesis.md">Market research</a>
</p>

> **Point. Pin. Ship.** Open-source client review for web studios. Your client clicks the thing that’s wrong and tells you what they want. Pinloom captures the screenshot, selector, page and device — then hands your studio a fix-ready packet for email, Slack, Google Chat, or your coding agent.

![Pinloom landing page](docs/assets/landing-hero.png)

**Status:** Phase 0 is built and deployed to Cloudflare Workers at **https://pinloom.widget-chat.workers.dev** (custom domain `pinloom.dev` pending registration). The embeddable widget, inbox and dashboard are Phase 1 and are **not yet shipped**. See [Roadmap](docs/roadmap.md) and the honesty banner on `/docs`.

---

## Why Pinloom?

Client feedback usually arrives as a vague message and a screenshot: *“Quick thing — can we make the hero pop more?”* The studio then spends twenty minutes working out which page, which element and what “pop more” means.

Pinloom replaces the scavenger hunt with one loop:

1. **Add one script tag** to a staging or live site. No proxy, no extension, no framework requirement.
2. **Send the client a private review link.** They need no account. They click an element, pick a type (change, copy, bug, question), and write in their own words.
3. **Get one actionable message.** Pinloom auto-captures the page URL, selector, element context, viewport and an optional redacted screenshot, then delivers the round to email, Slack and Google Chat.
4. **Hand it to a human or an agent.** Every note exports as a structured **fix packet** (`fix-packet.md`) for Claude Code, Codex, Cursor, or any MCP-capable agent.
5. **Close the loop.** The studio resolves the note and the client sees it is done.

### How it fits next to the tools you know

- **[Pastel](https://usepastel.com/)** is brilliant at multi-format review and approval (websites, PDFs, images, video). Pinloom is focused on live client websites, the fix handoff and open-source control.
- **[Agentation](https://www.agentation.com/) / [React Grab](https://www.react-grab.com/)** are developer-side tools for annotating a local app. Pinloom is for the client on staging — and brings the note back to the studio.
- **[Marker.io](https://marker.io/) / [BugHerd](https://bugherd.com/)** route issues to trackers. Pinloom routes them to your inbox, chat and agent, at a flat studio price.

Our [market research](docs/research/00-market-research-synthesis.md) covers 20+ competitors, pricing, the 2026 agent-annotation wave and the open gap.

---

## What is in this repository?

| Path | What it is |
|---|---|
| [`apps/web`](apps/web) | TanStack Start 1.170 + Vite 8 + React 19 site/API deployed to Cloudflare Workers (live at [pinloom.widget-chat.workers.dev](https://pinloom.widget-chat.workers.dev)) |
| [`apps/web/src/routes/index.tsx`](apps/web/src/routes/index.tsx) | Landing page: hero, problem, live demo, how it works, features, agent handoff, performance, integrations, comparison, pricing, FAQ, final CTA |
| [`apps/web/src/components/InteractiveDemo.tsx`](apps/web/src/components/InteractiveDemo.tsx) | Clickable no-signup demo: pick element → comment → send → studio inbox → fix packet → resolve |
| [`apps/web/src/routes/api/checkout.ts`](apps/web/src/routes/api/checkout.ts) | Dodo Payments hosted-checkout creator (graceful 503 + UI fallback when unconfigured) |
| [`apps/web/src/routes/docs.tsx`](apps/web/src/routes/docs.tsx) | Quickstart contract, concepts, architecture, agent/MCP, security, Dodo, Composio, roadmap |
| [`apps/web/src/routes/brand.tsx`](apps/web/src/routes/brand.tsx) | Public brand sheet |
| [`docs/brand.md`](docs/brand.md) | Name rationale, voice, palette, typography, logo rules |
| [`docs/architecture.md`](docs/architecture.md) | Stack, widget design, data model, API, security, Dodo, Composio, Cloudflare costs |
| [`docs/roadmap.md`](docs/roadmap.md) | Five phases with scope, acceptance criteria and metrics |
| [`docs/research/`](docs/research) | Raw + synthesized research reports (28 Dec 2026) |
| [`packages/`](packages) | Planned: `widget`, `mcp`, `shared` (Phase 1+) |

**Stack:** TanStack Start, Vite 8, React 19, Tailwind CSS v4, TypeScript 6, Cloudflare Workers + Vite plugin 2.2 (`cloudflare.config.ts`, `cf` CLI), Dodo Payments 2.68, Composio 0.36 (Phase 3), Fontsource variable fonts (Bricolage Grotesque, Instrument Sans, Geist Mono). **No Next.js.**

---

## Local development

Requirements: Node 22.12+ and pnpm 12 (Bun is not required; npm/yarn may work but the lockfile is pnpm).

```bash
pnpm install
pnpm dev          # http://localhost:3000 (Vite + Cloudflare plugin/workerd)
pnpm typecheck    # tsc --noEmit
pnpm build        # client + SSR + Worker output under apps/web/.cloudflare
pnpm deploy       # build + cf deploy --prebuilt (requires Cloudflare auth)
```

> **Cloudflare config note (Dec 2026):** `@cloudflare/vite-plugin@2.2.3` no longer reads `wrangler.jsonc`. This repo uses `apps/web/cloudflare.config.ts` + the `cf` CLI (`cf deploy --prebuilt`). Adding a `wrangler.jsonc` back will make the build fail with “Found wrangler.jsonc but no cloudflare.config.ts”. See [architecture §3.1](docs/architecture.md#31-cloudflare-config).

### Environment / secrets

Copy [`apps/web/.dev.vars.example`](apps/web/.dev.vars.example) to `apps/web/.dev.vars` for local development and fill in Dodo values if you want live checkout. Never commit `.dev.vars` or real keys. In production, add secrets via the `cf` CLI/dashboard.

Without Dodo credentials, checkout buttons show the “Founding studios are opening” dialog instead of failing silently. With all six Dodo values set, `/api/checkout` creates a real hosted Dodo checkout session.

### Dodo setup (owner)

1. Create four subscription products in Dodo: Studio Monthly **$19**, Studio Annual **$180**, Agency Monthly **$49**, Agency Annual **$490**. Put them in one Product Collection; enable Adaptive Currency + per-product PPP.
2. Set env/secrets: `DODO_PAYMENTS_ENVIRONMENT` (`test_mode`/`live_mode`), `DODO_PAYMENTS_API_KEY`, `DODO_STUDIO_MONTHLY_PRODUCT_ID`, `DODO_STUDIO_ANNUAL_PRODUCT_ID`, `DODO_AGENCY_MONTHLY_PRODUCT_ID`, `DODO_AGENCY_ANNUAL_PRODUCT_ID`, `APP_URL`.
3. Phase 2 adds the webhook (`DODO_PAYMENTS_WEBHOOK_KEY`) and workspace entitlements. The landing page currently creates checkout sessions only.

---

## Pricing (proposed and wired)

| Plan | Monthly | Annual | Limits |
|---|---|---|---|
| **Free** | $0 | — | 1 active site, ~20 feedback items/month, 1 integration, unlimited client reviewers, “Powered by Pinloom” badge |
| **Studio** | **$19/mo** | **$15/mo** ($180/yr) | 5 active sites, unlimited feedback, white-label widget/review link, email + Slack + Google Chat, fix-packet export |
| **Agency** | **$49/mo** | **$41/mo** ($490/yr) | Unlimited sites, team members + shared inbox, MCP/agent handoff, Composio app integrations, priority support |

Unlimited client reviewers on every plan. No $20 lifetime deal. Dodo Payments handles tax and local currency.

---

## Roadmap at a glance

| Phase | Outcome | Status |
|---|---|---|
| **0 · Foundation** | Brand, research, landing, live demo, pricing, checkout path, docs, deploy artifacts | ✅ Built |
| **1 · Core loop** | Real widget (≤15 kB gzip, Shadow DOM), ingest API, signed review links, studio inbox, email + Slack + Google Chat, resolve loop, markdown fix packets | 🔜 Next |
| **2 · Accounts & billing** | Auth, workspaces, projects, Dodo webhooks/entitlements, customer portal, white-label, regional pricing | Planned |
| **3 · Agent bridge** | MCP server, fix-packet v1 schema, Composio allow-listed actions (Slack, Linear, GitHub, Google Chat, Jira, Notion, Gmail), client status page | Planned |
| **4 · Hardening** | Turnstile, queue retries, audit log, export, usage limits, load/perf budgets, self-host guide, independent security review | Planned |

Full tasks, acceptance criteria and metrics: [`docs/roadmap.md`](docs/roadmap.md).

---

## Testing

- `pnpm typecheck` and `pnpm build` pass locally.
- Landing and demo were exercised in the user’s Ardia browser at 1440×1000 and 390×844: full note loop, sample review, agent handoff + clipboard copy, resolve/reopen, annual pricing toggle, checkout fallback modal, Escape close, zero console errors, zero horizontal document overflow.
- `/api/checkout`: invalid origin → 403, invalid payload → 400, missing Dodo env → 503 JSON, UI modal.
- Automated unit/E2E tests arrive with Phase 1 (`packages/widget` size-limit + Playwright).

## Contributing

Issues and PRs are welcome once the repo is published. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Security reports: [`SECURITY.md`](SECURITY.md).

## Credits

- Design, code and research by [Falak Gala](https://falakgala.dev) / [Morrowood Studio](https://morrowoodstudio.dev).
- Fonts: Bricolage Grotesque, Instrument Sans and Geist Mono via Fontsource (SIL Open Font License).
- Icons: Lucide (ISC).
- The product category is lucky to have thoughtful references in Pastel, Agentation and React Grab; Pinloom’s brand and implementation are original.

## License

[MIT](LICENSE) © 2026 Falak Gala.
