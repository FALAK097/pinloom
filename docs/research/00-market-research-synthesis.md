# Pinloom — Market research synthesis

**Prepared:** 28 December 2026
**Scope:** visual client-feedback tools for websites, with special attention to Pastel, and the 2026 wave of agent-annotation / “pin it and your agent fixes it” tools.
**Raw research:** [Pastel & direct competitors](./01-pastel-and-direct-competitors.md) · [Agent annotation wave](./02-agent-annotation-wave.md) · [Stack, Dodo, Composio, widget & Cloudflare](./03-stack-dodo-composio-widget.md)

> Vendor pages are written by parties with an interest in the outcome. Prices, feature names and MCP availability were checked against public pages on 28 Dec 2026 and will move. Facts below are sourced; interpretation and recommendations are labelled.

---

## 1. Executive summary

1. **The category is crowded at the generic layer.** Pastel, Marker.io, BugHerd, Userback, Usersnap, Ruttl, MarkUp.io and Feedbucket all collect visual website feedback and route it somewhere. “Click an element, type a comment, send to Slack” is no longer a product thesis.
2. **Pastel is the positioning and UX benchmark, not the template.** It has the sharpest message (“Get client approval on your websites 4.7x faster”), a credible AI second act (“Building with AI is fast. Approval is still slow.”), a genuinely low-friction guest experience and a design-credible brand. It is also a **destination canvas** that proxies a live site or hosts uploaded files, priced per user/canvas.
3. **The 2026 wave has already claimed “client pin → agent fixes.”** Pincushion, Skyelight, Redline, CircleIt, BetterFeedback and Feedbucket MCP all export element context, selectors, screenshots and an agent handoff. Most are closed SaaS; the free tools (Agentation, React Grab, Tencil) are developer-side and local-only.
4. **The remaining open ground is specific, not vague:** an **open-source, embeddable widget** that works on the studio’s own staging or live domain, lands in **email / Slack / Google Chat** at submission, produces a **portable fix packet** (no OAuth needed to paste into an agent), and gives the client a plain-language **closed-loop status**. Nobody combines all four.
5. **The buyer is the studio, not the developer and not the end client.** Best first ICP: 1–10 person web design/dev studios and freelancers with maintenance retainers, currently herding client feedback across WhatsApp, email and screenshots.
6. **Pricing:** a generous Free plan, **Studio $19/mo ($15/mo annual)** and **Agency $49/mo ($41/mo annual)**, unlimited client reviewers on every plan. This is deliberately below the $35–59 entry points of Pastel / Marker.io / BugHerd and avoids their 5-seat cliffs. No $20 lifetime deal.
7. **Brand opportunity:** client-side tools look like conventional SaaS; agent-native tools look like developer tools. Pinloom’s visual and verbal lane is “warm like a pinboard, sharp like a selector”: plain, confident, tactile, with a credible packet under the surface.
8. **Name recommendation:** **Pinloom** (`pinloom.dev`). The `.dev` domain was available via registry RDAP at research time; `pinloom` was unclaimed on npm and GitHub. It is short, pronounceable, ownable, and compresses the product thesis: a **pin** on the exact element, a **loom** weaving client + studio + agent into one loop.

---

## 2. Market map

The products are not all competing for the same job. There are four clusters:

| Cluster | Products | Who uses it | What it is good at | Where it leaves a gap |
|---|---|---|---|---|
| **Client review suites** | Pastel, Marker.io, BugHerd, Feedbucket | Agencies, PMs, product teams | Polished review UX, approvals, task boards, broad inputs | Closed source; proxy/extension/seat/canvas constraints; chat delivery and portable packets are secondary |
| **Product feedback platforms** | Userback, Usersnap | SaaS product teams | Widgets, surveys, session replay, roadmaps, evidence | Over-scoped and priced for a 5-person web studio; product-team-first |
| **AI-native client pin tools** | Pincushion, Skyelight, Redline, CircleIt, BetterFeedback | Studios, AI-forward freelancers | One-line install, element context, MCP/agent handoff, free reviewers | Mostly closed SaaS; developer-looking brands; not open source; rarely lead with email/Google Chat |
| **Developer annotation tools** | Agentation, React Grab, Tencil, Aki, Vibe Annotations | Developers building locally | Zero-friction “point at it” gesture, source-level context, local privacy | No client, no inbox, no delivery, no resolution loop; local/dev only |

**Adjacent:** Jam (recording + console/network + MCP), Bird Eats Bug (now BrowserStack Bug Capture), Webvizio (AI prompts/MCP), Superflow (QA agents), Inflight (pivoting toward prototyping). No single tool does everything; the fight is over workflow ownership.

---

## 3. Pastel deep dive — what to learn and where it is beatable

### 3.1 What Pastel does best

- **Message discipline.** One enemy (vague, scattered feedback), one promise (client approval, faster), one proof mechanism (unlimited guests, no login, share a link). Customer quotes do the heavy lifting; the H1 is outcome-led.
- **The client is the hero.** Unlimited reviewers, comments and views on every plan, including Free; reviewers enter a name + email to receive notifications but create no account.
- **Design credibility.** Restrained white/neutral system, near-black type, one electric blue, real product UI in rounded browser frames, dry agency-insider humour (“Cheaper than a ruined Friday evening with this message…”).
- **A real agent second act.** `/agents` has its own narrative and proof: MCP server with 19 tools, CLI + skills, HTML upload, “Copy as prompt”, and an investigation guide shipped with every comment.
- **Broad review surface.** Live website proxy, images, PDFs, video, email, wireframes, ads, social posts; labels, deadlines, assignments, private team comments, approvals, responsive tester, real-time copy edits.

### 3.2 Where Pastel is beatable

| Pastel constraint | Pinloom opening |
|---|---|
| Live websites are reviewed through Pastel’s proxy; staging must be reachable by Pastel servers, or every reviewer installs a Chrome extension | **Studio-owned embed** on the real page: no proxy, no IP allowlist, no extension, no page copy |
| Feedback loop ends in Pastel’s inbox, email, CSV/PDF, PM tools (Team+) or agent pull via MCP/CLI | **Chat-native delivery** — a rich email / Slack / Google Chat card at submission, plus a **portable fix packet** that needs no OAuth to paste into an agent |
| AI story is pull-based and account-bound (agent authenticates as a Pastel user and queries MCP) | **Push + pull**: copy-as-packet on every paid plan, read-only MCP later, client sees a plain-language resolved receipt |
| Free = 1 user / 1 canvas; Pro = 2 users / 3 canvases; integrations and webhooks gated to Team at $119/mo (5-seat minimum) | **Flat studio pricing:** unlimited client reviewers on every plan, 5 sites on Studio at $19/mo, unlimited sites on Agency at $49/mo |
| Optimised for many file types and formal approvals | **Focused on live client websites and the fix handoff** — narrower, sharper, agent-ready |
| Closed source | **MIT licensed**, self-hostable, auditable widget |

**What not to copy:** Pastel’s feature surface. Deadlines, approvals, responsive testers, video notes and PDF markup are valuable for Pastel’s multi-format buyer, but they would turn Pinloom into a slower-moving clone. Also avoid copying its proxy architecture; the embeddable widget is the wedge.

---

## 4. The agent-annotation wave

### 4.1 The two halves

- **Developer-side pickers — free/open, single-player, local.**
  - **Agentation** (`agentation`, PolyForm Shield — free for internal use): React component, desktop dev tool; selector, React tree, source paths, computed styles; text-only; clipboard markdown or local MCP (9 tools) / webhooks. 5.8k GitHub stars and 1.7M weekly npm downloads at research time.
  - **React Grab** (MIT): `npx grab@latest init`; press ⌘C on a hovered element to copy HTML, component stack and source file:line. One gesture, almost no chrome; 7.8k stars.
  - **Tencil, Aki, Vibe Annotations:** developer-only, local MCP/CLI/extension variants.
- **Client-side “pin → agent fixes” tools — paid SaaS, multi-player.**
  - **Pincushion** (“Reviewers pin it. Your agent fixes it.”): reviewers pin from a link with no account; selector, DOM, screenshot, viewport, thread, acceptance criteria → MCP; `fix_and_resolve` records commit/branch/PR and a deploy verdict. Free / Pro $19 / Team $49 / Agency $99.
  - **Skyelight**: Chrome extension or optional build plugin; element, redacted markup, console/network errors, optional screenshots, a11y checks; hosted MCP/REST every plan. Free / Pro $24 per seat / Team $49.
  - **Redline**: one script tag or npm package on any stack; local free, Cloud Solo free with unlimited guests, Team €5.99-ish/member; local or hosted MCP; many chat/tracker integrations.
  - **CircleIt**: requires a Chrome/Edge extension for reviewers; wakes a running Claude Code/Codex session; shared inbox, approval, status timeline. Free solo / Team $19 / Studio $49 / Agency $99.
  - **BetterFeedback**: one script line, no-signup clients, markdown/JSON export; Free 3 projects, Pro €12/member.
  - **Feedbucket**: closest structural match — script tag or WordPress plugin, client pins, PM two-way sync, MCP with selector + console logs. Pro $49 / Business $89; no free plan.

### 4.2 What is now table stakes

- Unlimited/free client reviewers (almost every tool).
- One-line script tag or extension (most client-side tools).
- Selector + page + viewport + screenshot in the report.
- Some agent handoff (MCP, clipboard prompt, or export).
- A live, no-signup demo on the website (Agentation, React Grab, Pincushion, Redline, CircleIt all do this).

### 4.3 The unclaimed gaps

1. **Open source + client-facing + closed loop.** Client-side tools are closed SaaS; open tools are developer-only.
2. **Channel:** nobody leads with **email and Google Chat** as first-class delivery. Slack is assumed; email and Google Chat are treated as fallbacks.
3. **Warm client UX around an agent-grade packet.** Agent-native tools look like developer tools; Pastel is warm but not embeddable/agent-native in the same way.
4. **Proof for the client.** Only a few return commit/PR/deploy verdicts; almost none give the non-technical client a plain “fixed and verified” receipt.
5. **Price:** $19–24 per developer/seat is the norm; a flat $19 studio plan with unlimited client reviewers is an opening — not because cheap wins, but because the buyer is a 2–5 person studio.
6. **Surface:** a script that works on localhost, staging and production; source enrichment when a build is available, robust selector fallback otherwise.

---

## 5. Competitive pricing snapshot

All prices are monthly list prices unless noted; annual billing is usually cheaper. Verify before quoting publicly.

| Product | Free | Entry paid | Mid / team | Notes |
|---|---|---|---|---|
| **Pinloom (proposed)** | 1 site, ~20 items/mo, 1 integration | **Studio $19/mo** ($15 annual) | **Agency $49/mo** ($41 annual) | Unlimited client reviewers; white-label from Studio; MCP + agent handoff at Agency |
| Pastel | 1 user, 1 canvas | Pro $35/mo ($29 annual) | Team $119/mo ($99 annual) | Unlimited reviewers; integrations/webhooks on Team+ |
| Marker.io | 15-day trial | Starter $39/mo annual ($59 monthly) | Team $149/mo annual | 3 members Starter; monitoring + agency plan at $99/mo annual |
| BugHerd | 7-day trial | $42/mo annual ($50 monthly) | Studio $67/mo; Premium $125/mo annual | Unlimited guests/projects; session replay, console, branding at Premium |
| Feedbucket | 14-day trial | Pro $49/mo | Business $89/mo | Closest structural match; MCP every paid plan |
| Userback | 2 seats, data 7 days | Team $39/mo annual | Business $89/mo annual | Product-team-first; replay/logs at Business |
| Usersnap | No | €49/mo | €129–459/mo | Product-evidence platform, not agency-first |
| Ruttl | 1 project | $18/user/mo | — | Per-user; inconsistent free-plan copy |
| MarkUp.io | No; card required | $79/mo | $499/mo | Broad file types, no visible agent story |
| Pincushion | 1 project, 25 AI actions | Pro $19/mo | Team $49; Agency $99 | Agent fix + deploy verdict; closed source |
| Skyelight | 1 project, 25 MCP calls | Pro $24/mo | Team $49/mo | Chrome extension or build plugin |
| BetterFeedback | 3 projects | Pro €12/member | Custom | Markdown/JSON export; basic delivery |
| Redline | Local free; Cloud Solo free | Team ~€5.99/member/mo | — | Broad stack support; closed source |
| CircleIt | Free solo | Team $19/mo | Studio $49; Agency $99 | Extension required for clients |
| Agentation | Free internal use | Commercial licence to embed | — | Local only; PolyForm Shield |
| React Grab | MIT, free | — | — | Dev-only, clipboard |

**Pricing conclusion:** the proposed Pinloom ladder is correctly positioned. Free must be useful enough to run one real project (not a 7-day data window or a countdown), Studio must feel obviously cheap for a working studio, and Agency must sell team/agent leverage rather than “more seats”.

---

## 6. UX and visual lessons

### 6.1 Borrow from the best

| Source | Borrow |
|---|---|
| **Pastel** | Outcome-led H1, one clear enemy, customer voice, real UI screenshots, a live demo instead of a video, an interactive “Try it” surface, a separate page/narrative for the agent story, unlimited reviewers as a headline fact |
| **Agentation** | The live demo *is* the page; numbered pins; one-field popover (“What should change?”); semantic colour; calm copy; agents can talk back (acknowledge / ask / resolve) |
| **React Grab** | One gesture; command as CTA; interactive proof; one accent; no account or signup; simplify the toolbar to what matters |
| **Pincushion / CircleIt** | Show the receipt at the end: fixed, commit/PR, client-visible status |
| **Redline / BetterFeedback** | “Any stack, localhost → staging → live”; script tag first, no extension |

### 6.2 Avoid

- Developer-only framing in the hero (terminal screenshots, API density, selectors as the first thing a client sees).
- Copying Pastel’s white/blue/Inter system or Agentation’s cream editor look; Pinloom needs its own recognisable brand.
- Feature sprawl that turns a focused feedback loop into a review suite (PDFs, video notes, deadlines, surveys) before the core loop is undeniable.
- Fake social proof, invented statistics, or pretending the widget already ships when it is Phase 1.
- A “cheapest tool” positioning; price is a proof of fit for studios, not the identity.

### 6.3 Pinloom’s design direction

- **Idea:** a tactile pinboard/loom — warm paper, near-black ink, hard offset shadows, pin dots, numbered pins, a hand-drawn underline.
- **Palette:** Paper `#F7F3EB`, Ink `#14151A`, Thread Coral `#FF5A36`, Loom Iris `#2F49FF`, plus Butter / Mint / Sky / Lilac as note-card surfaces. Pastels are surfaces, not decoration.
- **Type:** Bricolage Grotesque (display), Instrument Sans (body), Geist Mono (selectors, code, labels) — self-hosted via Fontsource.
- **Signature interaction:** the landing page’s live demo lets a visitor click a real element in a browser frame, write a note, send it, see the studio inbox receipt, open the agent handoff tab and copy the generated fix packet. No signup, nothing leaves the page.
- **Signature object:** the **fix packet** (`fix-packet.md`) and the **numbered pin** connected to a numbered note in the inbox.

---

## 7. Positioning

**Category:** open-source client review for web studios.
**One-liner:** *Client feedback that lands on the exact element — and closes the loop.*
**Three-beat:** *Point. Pin. Ship.*
**Long description:** Pinloom is an embeddable, open-source feedback widget for web studios. A client clicks the element they mean, writes a note in their own words, and the studio receives the page, selector, element context, viewport and optional screenshot by email, Slack or Google Chat. The same notes export as a fix packet for Claude Code, Codex, Cursor or any MCP-capable agent. The client sees when each note is resolved.

### 7.1 ICP

**Primary:** 1–10 person web design/dev studios and freelancers with a steady queue of client sites and revision rounds. Buyer = studio founder / project lead. Users = studio team + their clients. Free reviewers.
**Secondary:** AI-forward agencies using coding agents for client work; 10–30 person studios needing shared inbox and MCP.
**Not now:** enterprise product teams (Marker.io/Usersnap territory), SMB owners with one site, developers working only in local dev (Agentation/React Grab own this).

### 7.2 Why Pinloom vs each cluster

| Against | Pinloom’s line |
|---|---|
| Pastel | “Pastel is brilliant when the work is PDFs, images, video and approvals. Pinloom is for live client websites and the handoff to the fix — open source, embeddable, and chat-native.” |
| Marker.io / BugHerd | “They route issues to a tracker. We turn a client’s note into a fix packet that reaches your inbox and your agent, at a flat studio price.” |
| Pincushion / Skyelight / Redline | “Same loop, but MIT licensed, self-hostable, and built around email + Google Chat + a portable packet without OAuth.” |
| Agentation / React Grab | “They are for you at localhost. Pinloom is for your client on staging — and it brings the note back to your studio.” |
| Doing nothing | “The cost is the twenty minutes per vague message, the extra revision round, and the Friday-evening ‘quick thing’.” |

---

## 8. Naming

See [the brand guide](../brand.md) for the full system and shortlist. Summary:

- **Chosen:** **Pinloom** — “pin” (exact element marker) + “loom” (weaving client, studio and agent into one loop). Pronounced “PIN-loom”.
- **Registry checks on 28 Dec 2026:** `pinloom.dev` returned 404 from Google Registry RDAP (available at check time); `pinloom` returned 404 on npm; no GitHub user/org/repo `pinloom`; no software product of that name surfaced in search (the phrase “pin loom” refers to a small weaving loom). `pinloom.com` is registered by an unrelated party.
- **Working URLs:** site `https://pinloom.dev`; repo `github.com/FALAK097/pinloom`; npm package (Phase 1) `pinloom` or `@pinloom/widget`; docs `/docs`; brand `/brand`.
- **Action for owner:** register `pinloom.dev` before publishing; the code does not depend on the domain being live yet.

---

## 9. Stack, billing, integrations — decisions

| Area | Decision | Source |
|---|---|---|
| App | **TanStack Start 1.170.x + Vite 8 + @cloudflare/vite-plugin 2.2.x + React 19** — not Next.js | [Tech research](./03-stack-dodo-composio-widget.md) |
| Cloudflare config | `cloudflare.config.ts` with `cf` CLI (`cf deploy --prebuilt`). Note: `@cloudflare/vite-plugin@2.2.3` no longer reads `wrangler.jsonc`; migrating creates `cloudflare.config.ts`. | Verified in this build; the initial `wrangler.jsonc` approach failed at build time. |
| Billing | **Dodo Payments** hosted checkout; products for Studio monthly/annual + Agency monthly/annual; webhook verification + entitlements in Phase 2; customer portal | Waitlyze reference + Dodo research |
| Integrations | **Direct email (Resend) + Slack incoming webhook + Google Chat incoming webhook**; **Composio** for OAuth apps (Gmail, Slack/Google Chat, Linear, Jira, GitHub, Notion) via deterministic allow-listed presets — no LLM, no destructive tools, `manageConnections: false` | Waitlyze reference + Composio research |
| Widget | **Vanilla TypeScript + open Shadow DOM**, separate IIFE; ≤15 kB gzip initial; lazy composer/screenshot; no dependencies in critical path | Widget research |
| Hosted v0 data | One Worker + D1 + private R2 + Queues + Turnstile; no Durable Objects at launch | Cloudflare cost/architecture research |
| Landing | TanStack Start SSR on Cloudflare; self-hosted fonts; interactive demo; docs, brand, privacy, terms; `/api/checkout` Dodo route | Built in Phase 0 |

**Pricing SKU map (Dodo):**

| Plan | Monthly | Annual | Product key |
|---|---|---|---|
| Free | $0 | — | no checkout |
| Studio | $19/mo | $180/yr ($15/mo equivalent) | `DODO_STUDIO_MONTHLY_PRODUCT_ID`, `DODO_STUDIO_ANNUAL_PRODUCT_ID` |
| Agency | $49/mo | $490/yr ($41/mo equivalent) | `DODO_AGENCY_MONTHLY_PRODUCT_ID`, `DODO_AGENCY_ANNUAL_PRODUCT_ID` |

The annual Agency price is derived from the same “two months free” convention as Studio (rounded to $41/mo), so every paid plan can use one monthly/annual toggle. Confirm before creating products in Dodo.

---

## 10. Risks and counterarguments

1. **Crowded fast-follow category.** Pastel, Marker.io, BugHerd and at least five AI-native tools are adding agent handoff. Features will converge. The durable assets are the open-source distribution, the studio niche, the brand/UX, and the speed of the closed loop — not any single feature.
2. **“Open source” is not a business model.** The repo can be MIT while Pinloom Cloud charges for hosting, team inbox, white-label, delivery reliability and MCP. Self-hosters may never pay; that is acceptable if they contribute, report bugs and spread the tool.
3. **Screenshot capture is fragile.** Cross-origin assets, iframes, fonts and canvas limits break DOM-to-image libraries. Default to metadata; make screenshots opt-in with a preview and redaction.
4. **Email/Slack/Google Chat webhooks are commodity.** They are the first channel, not the moat. The moat is the packet + loop + client experience.
5. **Price umbrella risk.** $19 is cheap enough to attract low-intent users and support load. Use plan limits on sites/items, no per-client seats, and keep support self-serve.
6. **Distribution is the bottleneck.** Building the product is the easy part. The studio has an advantage: its own client projects and other agencies are the first design partners. If no 5 studios will use it in 60 days, keep it internal or stop.

---

## 11. Recommendation

**Build it as Pinloom — an open-source, studio-first client review layer — in five phases, starting with this Phase 0 landing page and contract.**

- Phase 0 (this repo): brand, research, landing page with live demo, docs, pricing, Dodo checkout path, Cloudflare deploy, security/CI basics.
- Phase 1: the real widget + ingest + studio inbox + email/Slack/Google Chat + private links + resolve loop.
- Phase 2: accounts, workspaces, Dodo webhooks/entitlements, customer portal, white-label.
- Phase 3: fix-packet export, MCP server, Composio integrations, client status page.
- Phase 4: hardening, self-host guide, Turnstile, queue retries, audit, usage limits, performance budgets.

Full tasks and acceptance criteria: [roadmap](../roadmap.md).

---

## 12. Sources

**Primary competitor pages**
- Pastel: [home](https://usepastel.com/) · [plans](https://usepastel.com/plans) · [agents](https://usepastel.com/agents) · [FAQ](https://usepastel.com/faq) · [MCP guide](https://help.usepastel.com/en/articles/16399713-connect-your-ai-agent-to-pastel-mcp-server) · [CLI guide](https://help.usepastel.com/en/articles/17630511-connect-your-ai-agent-to-pastel-cli) · [About](https://usepastel.com/about)
- Marker.io: [home](https://marker.io/) · [pricing](https://marker.io/pricing) · [MCP](https://marker.io/marker-mcp)
- BugHerd: [home](https://bugherd.com/) · [pricing](https://bugherd.com/pricing)
- Feedbucket: [home](https://feedbucket.app/) · [pricing](https://feedbucket.app/pricing/) · [MCP](https://feedbucket.app/features/mcp)
- Userback: [pricing](https://www.userback.io/pricing/)
- Usersnap: [pricing](https://usersnap.com/pricing)
- Ruttl: [pricing](https://ruttl.com/pricing/)
- MarkUp.io: [pricing](https://markup.io/pricing)
- Pincushion: [home](https://www.pincushion.io/) · [MCP](https://www.pincushion.io/mcp) · [alternative comparison](https://www.pincushion.io/alternatives/react-grab)
- Skyelight: [home](https://www.skyelight.ai/) · [vs Agentation](https://www.skyelight.ai/compare/agentation-alternative)
- Redline: [home](https://redlinejs.com/) · [docs](https://redlinejs.com/docs/features)
- CircleIt: [vs Agentation](https://circleit.ai/compare/agentation)
- BetterFeedback: [home](https://betterfeedback.app/) · [AI coding](https://betterfeedback.app/use-cases/ai-coding)
- Agentation: [home](https://www.agentation.com/) · [features](https://www.agentation.com/features) · [FAQ](https://www.agentation.com/faq) · [MCP](https://www.agentation.com/mcp)
- React Grab: [home](https://www.react-grab.com/) · [GitHub](https://github.com/aidenybai/react-grab) · [1.0](https://www.react-grab.com/blog/1-0)
- Tencil: [vs Agentation](https://tencil.dev/compare/agentation) · Aki: [vs Agentation](https://useaki.vercel.app/vs/aki-vs-agentation) · Jam: [pricing](https://jam.dev/pricing)

**Technology**
- Cloudflare: [TanStack Start guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/) · [Vite plugin changelog for TanStack Start](https://developers.cloudflare.com/changelog/post/2025-10-24-tanstack-start/) · [Vercel → Workers migration](https://developers.cloudflare.com/workers/static-assets/migration-guides/vercel-to-workers/tanstack-start/)
- TanStack Start: [hosting docs](https://tanstack.com/start/latest/docs/framework/react/guide/hosting)
- Dodo Payments + Composio patterns: see [tech research](./03-stack-dodo-composio-widget.md) and the Waitlyze reference repo.

**Internal reference**
- Waitlyze repo (Dodo billing patterns, Composio integration patterns): `github.com/FALAK097/waitlyze` (inspected 28 Dec 2026).
