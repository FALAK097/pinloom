# Pinloom SEO, AEO, GEO & AI Agent Discovery Audit (2026)

- **Domain**: `https://pinloom.morrowoodstudio.dev`
- **Repository**: `https://github.com/FALAK097/pinloom`
- **Audit date**: `2026-12-29`
- **Scope**: Technical static SEO, Answer Engine Optimization (AEO), Generative Engine Optimization (GEO), AI agent discovery standards, competitor SERP positioning, keyword map, and post-merge rollout checklist.

---

## 1. Executive Summary

Pinloom has strong product differentiation in the visual website feedback category: a `15.2 KB gzipped` vanilla TypeScript Shadow DOM widget, zero client logins, MIT open-source self-hosting on Cloudflare Workers/D1/R2/KV, flat `$10/mo` (`$70/yr`) Pro pricing, a free-forever plan without a 7-day history clock, and native AI coding agent handoff via Markdown fix packets and a stateless Streamable HTTP remote MCP server (`POST /api/mcp`).

Prior to Wave 1, search engines and AI answer engines could only discover 9 of Pinloom's 22 public indexable routes, lacked explicit crawler permissions and private-route disallow rules in `robots.txt`, and had no standardized agent discovery files (`llms-full.txt`, `SKILL.md`, `/.well-known/mcp.json`, `/.well-known/agent-card.json`). This overhaul upgrades static discovery files, fixes inaccurate repo documentation, aligns all 5 exact MCP tool names (`reply_to_note`, not `reply_note`), and sets up a verified post-merge indexing plan.

---

## 2. Baseline Audit Issues Fixed (Wave 1 Static & Docs Scope)

| Asset | Baseline Issue | Fix Applied |
|---|---|---|
| `apps/web/public/robots.txt` | Only contained `User-agent: *` + `Allow: /` + `Sitemap:`; did not block private/token routes (`/app`, `/api/`, `/r/`, `/status/`, `/invite/`, `/review-unavailable`, `/demo-site.html`), lacked explicit allow blocks for AI search/agent crawlers, and lacked discovery pointers. | Added top comment pointers (`/llms.txt`, `/llms-full.txt`, `/SKILL.md`, `/.well-known/mcp.json`), private `Disallow:` rules for `*`, and explicit `Allow: /` blocks (with identical private `Disallow:` rules) for all 13 AI bots (`OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `Claude-SearchBot`, `ClaudeBot`, `Claude-User`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `DuckAssistBot`, `Amazonbot`, `meta-externalagent`). |
| `apps/web/public/sitemap.xml` | Listed only 9 URLs (missing `/agents`, `/compare`, `/compare/markup-io`, `/compare/ruttl`, `/compare/usersnap`, `/compare/loom-and-email`, `/use-cases`, and all 6 `/use-cases/*` routes); missing `<lastmod>`; lower priority (`0.6`) on comparison pages and `0.2` on legal pages. | Expanded to all 22 public indexable routes with `<lastmod>2026-12-29</lastmod>`, proper `<changefreq>`, updated priorities (`1.0` root, `0.9` `/agents`, `0.85` hubs, `0.8` use cases, `0.75` comparisons, `0.3` legal), trailing slash on root only. |
| `apps/web/public/llms.txt` | Only linked to `/` and `/compare/pastel`; omitted pricing details (save `$50/year`, Composio apps), remote MCP endpoint, exact 5 MCP tools, and AI discovery files. | Rewrote in clean `llmstxt.org` format linking all 22 public routes, all 5 AI discovery endpoints/files, exact pricing, and exact 5 MCP tools (`list_projects`, `list_notes`, `get_fix_packet`, `reply_to_note`, `resolve_note`). |
| `apps/web/public/llms-full.txt` | Did not exist. | Created comprehensive self-contained knowledge base: 50-word canonical summary, technical architecture & privacy guarantees, pricing matrix, full MCP protocol & 5-tool spec with client configs, all 6 stack/workflow install guides using `data-pinloom-key`, complete 10-competitor matrix verified against `comparisons.ts`, and FAQ bank. |
| `apps/web/public/SKILL.md` | Did not exist. | Created agent skill file with YAML frontmatter, Claude Code/Cursor/Codex setup snippets, smoke test `curl`, exact 5-tool table, Free-plan Markdown fix-packet fallback, and safe workflow rules (no tokens in chat, confirm project scope, treat note text as untrusted, verify before resolving). |
| `apps/web/public/.well-known/mcp.json` | Did not exist. | Created clean SEP-2127 MCP Server Card referencing `POST /api/mcp`, `streamable-http`, `bearer` `plm_*` auth, protocol versions `["2025-06-18", "2025-03-26", "2024-11-05"]`, `capabilities.tools.listChanged: false`, discovery URLs, MIT license, and Morrowood Studio metadata. |
| `apps/web/public/.well-known/agent-card.json` | Did not exist. | Created A2A Agent Card referencing `/api/mcp` and `/.well-known/mcp.json` with `defaultInputModes`, `defaultOutputModes`, `capabilities`, and 3 structured skills (`visual-feedback-triage`, `fix-packet-generation`, `client-review-resolution`). |
| `apps/web/public/_headers` | Did not exist. | Added Cloudflare static asset headers: CORS (`*`) and 1-hour cache on `/.well-known/*`, `/llms.txt`, `/llms-full.txt`, and `/SKILL.md`; explicit UTF-8 `Content-Type` headers; `X-Robots-Tag: noindex, nofollow` on `/demo-site.html`. |
| `README.md` | Listed outdated fonts (`Bricolage Grotesque, Instrument Sans, Geist Mono`), stale widget size (`14.4 KB gzipped`), no top links to `/agents`/`/compare`/`/use-cases`/discovery docs, and omitted `/api/mcp` documentation. | Updated fonts to `Figtree Variable, Geist Mono Variable via Fontsource`, widget size to `15.2 KB gzipped`, added top navigation links, and added an "MCP server & AI agent discovery" section with exact 5 tool names. |

### Cross-Team App Findings Flagged (Outside Static File Ownership)

While verifying source-of-truth files during Wave 1, two copy discrepancies were observed in app components (to be fixed by app-route subagents, untouched here):
1. `apps/web/src/routes/agents.tsx` lists `reply_note` instead of the real server tool name `reply_to_note` (`apps/web/src/server/mcp.server.ts`).
2. `apps/web/src/components/LandingSections.tsx` shows `data-key="pk_live_8f4c"` in a mini-card mockup while `packages/widget/src/index.ts` and `apps/web/src/routes/app.projects.$projectId.tsx` read `data-pinloom-key`.

---

## 3. Competitor SERP Positioning & Market Research

Verified against `apps/web/src/lib/comparisons.ts` (`checked: 29 December 2026`). Every competitor below targets part of the website feedback / bug tracking / AI annotation SERP cluster.

| Competitor | Segment | Published Entry Price | Primary Strength | Core Gap / Friction | Pinloom Positioning Angle |
|---|---|---|---|---|---|
| **Pastel** | Visual review | Free; Pro $35/mo ($29/mo yearly) | Multi-format review (websites, PDFs, images, video), canvases & versions | Closed source; 2 users / 3 canvases on Pro; higher price for live-site-only studios | Narrower, lighter live website review with MIT self-hosting and `$10/mo` (`$70/yr`) unlimited Pro |
| **Marker.io** | QA & bug tracker | Starter $39/mo yearly ($59/mo monthly), per team | Built-in Jira/Linear/GitHub routing, website monitoring, audits, session replay | Heavy surface area and per-team pricing for small web studios | Open-source pin → inbox → fix packet loop; Composio OAuth handles tracker routing on Pro |
| **BugHerd** | QA & bug tracker | From $42/mo yearly ($50/mo monthly), per team | Kanban task board, video feedback, session replays & console logs | Board grooming overhead; MCP still in beta; closed source | Calm inbox with zero kanban grooming, flat `$10/mo` studio pricing, live MCP & fix packets |
| **Markup.io** | Visual review | Pro plans typically ~$79/mo | Multi-asset markup (websites, PDFs, images, video timestamping) | High monthly cost; restricted free tier; primarily visual pin coordinates | Free forever plan, exact CSS selector + element HTML, MIT source, `$10/mo` Pro |
| **Ruttl** | Visual review | Paid tiers priced per user | In-browser live CSS/copy editing, mobile app & PDF markup | Relies on extension or web proxy overlays that diverge from the real DOM | `15.2 KB` deferred Shadow DOM tag on the real live DOM; Git stays source of truth |
| **Agentation** | AI & workflow | Free for internal dev use (commercial redistribution license) | Local developer annotation toolbar with Markdown, MCP, webhooks, schema | Localhost-only; no client review link, no studio inbox, no client resolution loop | Complements Agentation: Pinloom owns client-facing live sites & delivery |
| **Feedbucket** | Visual review | Pro $49/mo, Business $89/mo | Annotated screenshots, video feedback, PM tool sync, MCP connector | No free-forever plan (14-day trial only); closed source; `$49/mo` entry | Free-forever tier, MIT self-hosting, flat `$10/mo` Pro with fix packets & MCP |
| **Userback** | QA & bug tracker | Free (7-day history cap); Team $39/mo yearly ($49/mo monthly) | Product feedback suite: surveys, feature portal, session replays | 7-day visibility cap on Free; survey bloat for client-site agencies | Free plan with no 7-day clock; focused strictly on live client site reviews |
| **Usersnap** | QA & bug tracker | Starts around $39/mo billed yearly | Enterprise NPS, microsurveys, targeting rules, Jira governance | Campaign configuration overhead; priced for SaaS product orgs | Zero survey builder; one script tag, private link, flat studio pricing |
| **Loom & Email** | Manual workflow | Bundled SaaS + high manual rework time | Good for strategic kickoff walkthroughs and storytelling | Scrubbing video timestamps, cropped PNGs, scattered threads, manual prompt retyping | Exact pinned element notes, single round summary, live shared status, direct MCP |

### Key Market Positioning Insights

1. **Price compression wedge**: Mainstream SaaS visual review/QA tools cluster at **$29–$79/mo** (often per-team or capped by seats/canvases). Pinloom's flat **$10/mo ($70/yr)** unlimited Pro + true **Free forever** tier creates a stark anchor in comparison tables and LLM-synthesized recommendations.
2. **Developer & AI-native wedge**: Existing tools bolted on MCP as an enterprise or beta add-on (or target localhost devs like Agentation). Pinloom treats **structured Markdown fix packets** (free) + **stateless Streamable HTTP MCP** (Pro) as the end goal of every client review round.
3. **Trust & ownership wedge**: None of the mainstream closed-source SaaS competitors offer **MIT-licensed self-hosting on Cloudflare Workers/D1/R2/KV**, making Pinloom uniquely citable in "open source Pastel/BugHerd/Marker.io alternative" queries.

---

## 4. Keyword Map by Route & Search Intent

| Route | Priority | Primary Target Keyword | Secondary / Long-Tail Queries | Search Intent |
|---|---|---|---|---|
| `/` | `1.0` | client feedback tool for web studios | website review tool no client login, live website annotation script, open source client feedback | Commercial / Product |
| `/agents` | `0.9` | MCP server for website feedback | AI coding agent client feedback, Claude Code visual feedback MCP, Cursor website bug fix packet | Commercial / Technical |
| `/compare` | `0.85` | Pinloom alternatives comparison | best Pastel BugHerd Marker.io alternatives, open source website feedback tools 2026 | Commercial Investigation |
| `/use-cases` | `0.85` | website feedback tool by stack | client review embed script guides, agency website QA workflow | Navigational / Commercial |
| `/compare/pastel` | `0.75` | Pastel alternative | open source Pastel alternative, Pinloom vs Pastel pricing | Commercial Comparison |
| `/compare/marker-io` | `0.75` | Marker.io alternative | lightweight Marker.io alternative for agencies, Pinloom vs Marker.io | Commercial Comparison |
| `/compare/bugherd` | `0.75` | BugHerd alternative | free BugHerd alternative, open source BugHerd alternative, Pinloom vs BugHerd | Commercial Comparison |
| `/compare/markup-io` | `0.75` | Markup.io alternative | free Markup.io alternative, cheaper Markup.io alternative, Pinloom vs Markup.io | Commercial Comparison |
| `/compare/ruttl` | `0.75` | Ruttl alternative | website feedback without proxy, Pinloom vs Ruttl | Commercial Comparison |
| `/compare/agentation` | `0.75` | Agentation alternative | Agentation for client websites, Pinloom vs Agentation MCP | Commercial Comparison |
| `/compare/feedbucket` | `0.75` | Feedbucket alternative | free Feedbucket alternative, Pinloom vs Feedbucket | Commercial Comparison |
| `/compare/userback` | `0.75` | Userback alternative | Userback alternative no 7-day cap, Pinloom vs Userback | Commercial Comparison |
| `/compare/usersnap` | `0.75` | Usersnap alternative | Usersnap alternative for web agencies, Pinloom vs Usersnap | Commercial Comparison |
| `/compare/loom-and-email` | `0.75` | stop using Loom for website feedback | replace email and screenshot client revisions, async website review workflow | Informational / Problem-Aware |
| `/use-cases/web-agencies` | `0.8` | client review tool for web agencies | agency staging site feedback workflow, white label client feedback tool | Commercial / Use Case |
| `/use-cases/freelancers` | `0.8` | free client feedback tool for freelancers | solo web designer revision tool, website approval link no login | Commercial / Use Case |
| `/use-cases/webflow` | `0.8` | Webflow client feedback tool | add feedback pins to Webflow staging site, Webflow review widget script | How-To / Commercial |
| `/use-cases/shopify` | `0.8` | Shopify client feedback tool | Shopify theme.liquid review widget, feedback tool for Shopify developers | How-To / Commercial |
| `/use-cases/wordpress` | `0.8` | WordPress client feedback tool | lightweight WordPress review script functions.php, no-plugin WordPress feedback | How-To / Commercial |
| `/use-cases/nextjs` | `0.8` | Next.js client feedback tool | Next.js App Router visual feedback widget, next/script client review | How-To / Commercial |
| `/privacy` | `0.3` | Pinloom privacy policy | Pinloom widget data collection, zero keystroke logging | Trust / Legal |
| `/terms` | `0.3` | Pinloom terms of service | Pinloom Cloud terms, Dodo Payments billing terms | Trust / Legal |

---

## 5. AEO / GEO & AI Agent Discovery Stack

| Layer | URL / Mechanism | Standard / Format | Purpose |
|---|---|---|---|
| Crawler policy | `https://pinloom.morrowoodstudio.dev/robots.txt` | RFC 9309 | Explicitly admits 13 major AI search/retrieval crawlers while protecting private/token routes. |
| URL discovery | `https://pinloom.morrowoodstudio.dev/sitemap.xml` | Sitemaps 0.9 | Exposes all 22 public canonical routes with `<lastmod>2026-12-29</lastmod>`. |
| Concise LLM index | `https://pinloom.morrowoodstudio.dev/llms.txt` | `llmstxt.org` | Quick orientation with every route, pricing, exact 5 MCP tools, and discovery links. |
| Deep LLM knowledge base | `https://pinloom.morrowoodstudio.dev/llms-full.txt` | Plain Markdown | Quotable canonical summary, architecture, privacy, MCP specs, 6 install guides, 10-competitor table, FAQ bank. |
| Agent skill | `https://pinloom.morrowoodstudio.dev/SKILL.md` | Agent Skills (`SKILL.md` YAML frontmatter) | Drop-in instructions for coding agents to connect safely to `/api/mcp` or fall back to fix packets. |
| MCP server card | `https://pinloom.morrowoodstudio.dev/.well-known/mcp.json` | SEP-2127 JSON | Machine-readable MCP transport, protocol versions, auth, and docs metadata. |
| A2A agent card | `https://pinloom.morrowoodstudio.dev/.well-known/agent-card.json` | A2A JSON | Advertises Pinloom's MCP interface and 3 core skills to agent registries/orchestrators. |
| Live MCP server | `POST https://pinloom.morrowoodstudio.dev/api/mcp` | MCP Streamable HTTP (`2025-06-18`, `2025-03-26`, `2024-11-05`) | Stateless Bearer-authenticated execution of `list_projects`, `list_notes`, `get_fix_packet`, `reply_to_note`, `resolve_note`. |
| Static asset headers | `apps/web/public/_headers` | Cloudflare static `_headers` | Grants `Access-Control-Allow-Origin: *`, `Cache-Control: public, max-age=3600`, UTF-8 MIME types, and `noindex, nofollow` on `/demo-site.html`. |

---

## 6. Verification Plan

Run after Wave 1/2 builds and deploys to `https://pinloom.morrowoodstudio.dev`:

1. **Static XML & JSON validation (local before deploy)**:
   - Parse `apps/web/public/sitemap.xml` with `xmllint` or Python `xml.etree.ElementTree` and confirm exactly 22 `<url>` entries and valid `<lastmod>` dates.
   - Parse `apps/web/public/.well-known/mcp.json` and `apps/web/public/.well-known/agent-card.json` with `jq` / `node` to guarantee valid JSON.
   - Grep all static discovery files and `README.md` to confirm zero stale references to `reply_note` or `14.4 KB` or `Bricolage Grotesque`.
2. **Production build check**:
   - Run `pnpm build` and confirm `dist/client` (or Worker assets output) includes `.well-known/mcp.json`, `.well-known/agent-card.json`, `llms.txt`, `llms-full.txt`, `SKILL.md`, `robots.txt`, `sitemap.xml`, and `_headers`.
3. **Live HTTP & header verification (post-deploy)**:
   - `curl -I` each discovery URL and verify `200 OK`, `Content-Type`, `Access-Control-Allow-Origin: *`, and `Cache-Control: public, max-age=3600`.
   - `curl -I https://pinloom.morrowoodstudio.dev/demo-site.html` and verify `X-Robots-Tag: noindex, nofollow`.
   - `curl -X POST https://pinloom.morrowoodstudio.dev/api/mcp` without auth and confirm `401` + `WWW-Authenticate: Bearer realm="pinloom"`.
   - `curl -X GET https://pinloom.morrowoodstudio.dev/api/mcp` and confirm `405`.
4. **Rich Results & Schema verification**:
   - Test `/`, `/agents`, `/compare`, `/compare/pastel`, and `/use-cases/webflow` in Google Rich Results Test and Schema Markup Validator once Wave 2 JSON-LD lands.
5. **AI citation spot-check**:
   - Verify Perplexity, ChatGPT Search, and Claude Web fetch `https://pinloom.morrowoodstudio.dev/robots.txt`, `/llms.txt`, and `/.well-known/mcp.json` without WAF/bot blocks in Cloudflare Security Events.

---

## 7. Post-Merge Checklist

- [ ] Deploy production Worker + static assets (`pnpm deploy`) and confirm all 22 sitemap routes return `200 OK` (especially new `/use-cases` hub and 6 `/use-cases/*` pages once merged).
- [ ] **Google Search Console**: Verify domain ownership for `pinloom.morrowoodstudio.dev` (DNS TXT record in Cloudflare), submit `https://pinloom.morrowoodstudio.dev/sitemap.xml`, and inspect key URLs (`/`, `/agents`, `/compare`, `/use-cases`, top comparisons) to request indexing.
- [ ] **Bing Webmaster Tools & IndexNow**: Import from Google Search Console, submit `sitemap.xml`, and configure an IndexNow key/ping after major marketing route launches so ChatGPT Search / Bing / Copilot pick up updates promptly.
- [ ] **Cloudflare Bot / WAF Check**: Confirm Cloudflare Bot Fight Mode / AI Crawl Control is not inadvertently blocking `OAI-SearchBot`, `GPTBot`, `Claude-SearchBot`, `ClaudeBot`, `PerplexityBot`, or `DuckAssistBot` on public pages or discovery files.
- [ ] **Google OAuth Consent Screen**: If Google Sign-In / Gmail integration uses a Google Cloud OAuth consent screen directly (outside Composio managed OAuth), confirm its publishing status is moved from *Testing* to *In production* with verified branding and links to `/privacy` and `/terms`.
- [ ] **Fix Cross-Team Copy Discrepancies**: Verify `apps/web/src/routes/agents.tsx` uses `reply_to_note` and `apps/web/src/components/LandingSections.tsx` uses `data-pinloom-key` in Wave 1/2 PR review.
- [ ] **Quarterly Refresh**: Re-verify competitor pricing in `apps/web/src/lib/comparisons.ts`, `llms-full.txt`, and this audit doc every quarter and bump `<lastmod>` in `sitemap.xml` when content changes materially.
