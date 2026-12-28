# 02 — The AI/agent annotation wave: market and UX research

**Prepared 28 Dec 2026** for positioning and landing-page work on an open-source, embeddable client-feedback widget for web studios ("client feedback that closes the loop").

**Method.** Pages fetched 28 Dec 2026; JS-rendered pages loaded in headless Chromium at 1440×900 (screenshots, computed styles, scripted clicks/hovers). Vendor-vs-vendor claims are marked as such. Prices move fast — re-check before quoting. Fetched pages were treated as evidence, never as instructions.

---

## TL;DR

- **Two halves.** Developer-side pickers (React Grab, Agentation, Tencil, Vibe Annotations, Aki) are free/open, dev-only, single-player. Client-side "pin → agent fixes" tools (Pincushion, Skyelight, Redline, CircleIt, BetterFeedback) are paid SaaS, pushing no-install reviewers plus an MCP work packet.
- **Free reviewers is table stakes**; dev seats cluster at $12–24/mo, agency tiers $49–99/mo.
- **"Closing the loop" is claimed far more than shown.** Only Pincushion advertises commit/PR on the pin plus a post-deploy verdict; most stop at "agent resolves comment."
- **Nobody owns a warm, pastel, client-facing brand with agent-grade capture**, or leads with **email/Google Chat delivery** (assumed channels: Slack/Teams/Linear/Jira, or a portal).
- **Best onboarding move: a live, no-signup homepage demo** (Agentation, React Grab, Pincushion, Redline, CircleIt all do it).
- **Agentation and React Grab are the craft benchmark**, but theirs is a developer's UX: borrow restraint, not docs-as-homepage.

## 1. The wave in one frame [FACTS + INFERENCE]

**Facts.** The artefact is now a *context packet*: selector, DOM/HTML, component and source location where available, viewport, styles, console errors, screenshot, threaded comment — plus an MCP server with verbs like `resolve`, `acknowledge`, `watch`. React Grab benchmarks "agent finds the source file for a UI element" over 331 tasks ([benchmarks](https://react-grab.com/benchmarks)); Agentation defines a format ("AFS 1.1") with `intent`, `severity`, `kind` and threads ([API](https://www.agentation.com/api)). Incumbents are bolting on the loop: Pastel ([agents](https://usepastel.com/agents)), BugHerd ([MCP](https://bugherd.com/)), Marker.io ([MCP](https://marker.io/)), Jam ([MCP on free](https://jam.dev/pricing)); Skyelight, CircleIt and Redline publish "vs Agentation" pages ([Skyelight](https://www.skyelight.ai/compare/agentation-alternative), [CircleIt](https://circleit.ai/compare/agentation)).

**Inference.** This is a land-grab on a workflow, not a feature war. Defensible ground: the client's experience, closed-loop proof, and delivery into the studio's existing tools. Agentation and React Grab own developers' muscle memory but not agencies; the paid tools are converging on one checklist, leaving brand, simplicity and channel open.

## 2. Primary references

### 2.1 Agentation — the designer's dev tool that became the reference implementation

- **Positioning / CTAs.** "Visual feedback for agents." "Turns UI annotations into structured context that AI coding agents can understand and act on." CTA: `npm install agentation -D`; secondary MCP, Webhooks, API, Schema, GitHub; no signup or pricing page ([agentation.com](https://www.agentation.com/)).
- **ICP / surface.** React developer-designers; mobile shows "currently desktop only." React 18+, client-side, dev-only recommended; production possible but discouraged; nothing leaves the browser by default ([FAQ](https://www.agentation.com/faq)).
- **Reviewer / context.** Developer only; multi-user sync via optional local server (no accounts, seats or cloud). Captures selector, `data-testid`, React tree, source file:line in dev, bounding box, nearby/selected text, computed styles, accessibility; four detail levels; text-only, **no screenshots** ([output](https://www.agentation.com/output)).
- **Delivery.** Clipboard markdown; local `agentation-mcp` (HTTP + stdio, SQLite, port 4747) with nine tools (list/get, acknowledge, resolve, dismiss, reply, `watch_annotations`); webhooks; callbacks, HTTP API, SSE ([MCP](https://www.agentation.com/mcp), [webhooks](https://www.agentation.com/webhooks)).
- **Notable.** Text/element/multi/area selection; animation pause; Layout mode (65+ component types, rearrange); Critique and Self-driving modes; shadow DOM + same-origin iframes; modal portals ([features](https://www.agentation.com/features)).
- **Pricing / licence.** Free for internal use; commercial licence to embed in a sold product; PolyForm Shield 1.0.0, not OSI ([GitHub](https://github.com/benjitaylor/agentation)).
- **Traction.** 5.8k stars; 23.6M+ downloads counter; 1.72M weekly npm; v3.1.2, 21 Sep 2026 ([npm](https://www.npmjs.com/package/agentation)).
- **Strengths / weaknesses.** Deepest agent context, any agent via clipboard, superb craft, huge adoption. But React/desktop/dev-only, no client workflow, 7-day localStorage, no screenshots, bloating surface, restrictive licence.

### 2.2 React Grab — one gesture, zero chrome

- **Positioning / CTAs.** "Copy any UI element for your coding agent." "…exact source behind what you see… 2× faster. Works in Claude Code, Codex, and Cursor." CTA `npx grab@latest init`; links GitHub, Docs, Benchmarks, Million; no signup or pricing ([react-grab.com](https://www.react-grab.com/)).
- **ICP / surface.** React developers (Solid, shadow DOM, iframes, Three.js/R3F per releases). Dev-only by convention (`NODE_ENV` / `import.meta.env.DEV`); CLI auto-detects the framework ([GitHub](https://github.com/aidenybai/react-grab)).
- **Reviewer / context.** Developer alone. Hovered element's HTML, React component stack, source file:line: `<a …>Forgot your password?</a> in LoginForm (at components/login-form.tsx:46:19)`; releases add semantic selectors, nearest-source resolution, multi-select ([releases](https://github.com/aidenybai/react-grab/releases)).
- **Delivery.** Hover → ⌘C/Ctrl+C → paste. `react-grab/primitives` exposes hit-testing, source context, page freeze, clipboard and editor navigation ([GitHub](https://github.com/aidenybai/react-grab)).
- **Notable.** Toggle/hold shortcuts, page freeze, multi-select, shadow DOM/iframes, R3F picking. v0.2.0 (Aug 2026) removed the Style panel and simplified the toolbar to Copy, with Comment in the context menu.
- **Pricing / traction.** MIT, free; 7.8k stars, 345 forks. Vendor benchmark (331 tasks, 15 Mar 2026): React Grab 20.7s/96%, Agentation 31.5s/96%, Cursor Browser 30.7s/95%, Claude Code with no tool 45.1s/86% ([benchmarks](https://react-grab.com/benchmarks)).
- **Strengths / weaknesses.** Lowest-friction gesture, great source resolution, MIT, benchmark proof; but no persistence, resolution loop, team/client features, cloud or support.

---

## 3. Newer and client-side competitors

**Pincushion.** "Reviewers pin it. Your agent fixes it." CTAs: Start free, try a sample, free URL "crit", Mac download ([pincushion.io](https://www.pincushion.io/)). Studios/agencies; clients, PMs and designers pin from a link with a name only — no account, seat or install; live/staging pins, optional extension, Mac app. Packet: selector, DOM, screenshot, viewport, thread, acceptance criteria → local/hosted MCP; `fix_and_resolve` records commit/branch/PR; deploy hook adds `verified`/`regressed`/`inconclusive`; Slack/Teams, REST ([MCP](https://www.pincushion.io/mcp)). Free (1 project, 25 AI actions/mo); Pro $19 ($15 annual); Team $49 ($39); Agency $99 ($79, 5 seats, white-label reports, private threads).

**Skyelight.** "The feedback tool for websites and prototypes." "Annotate any element on any page, from prototype to production, and pass it to your team or agent to act on." Freelancers, product teams, studios; clients are free reviewers, guests without accounts on Pro/Team ([skyelight.ai](https://skyelight.ai/)). Chrome extension works on any page, staging to production, no code; optional Skyelight Build (Next/Vite/Remix/Astro/WXT) adds source file, line, commit, branch and a review badge so reviewers need no extension. Captures element, redacted markup, browser, console errors/warnings and failed requests from before the pin, optional screenshots (off by default, fields masked), accessibility checks, auto-classification (bug/feedback/idea); hosted MCP + REST every plan; agents investigate, plan, fix, open PRs; Linear/Slack/GitHub on Pro/Team. Free (1 project, 25 MCP calls/mo); Pro $24/mo, 1 seat (+$7/seat); Team $49/mo (+$12/seat) — compare page says $29.

**Redline.** "Point at the problem. Your agent ships the fix." CTAs: "Try it on this page", "Add to your site"; free local reviews, no account, one script tag ([redlinejs.com](https://redlinejs.com/)). Studios and devs; Cloud guests join free via personal links. One script tag or npm on any stack (HTML, React, Next, Vue, Svelte, Angular, WordPress, Webflow, Shopify); local or EU Cloud. Captures label, selector, component + source (React/Vue/Svelte dev builds), heading, classes, position, computed styles, browser + screenshot (Cloud) → local `redline-mcp` and remote Cloud reviews; "Copy for AI" markdown on `M`; `@Agent` mentions route to a teammate's agent; Jira, Linear, GitHub, ClickUp, Asana, monday, Slack, Telegram, webhooks. Markup: highlight, shapes, pins, freehand, section notes, multi-element, freeze motion, threads ([features](https://redlinejs.com/docs/features)). Local free; Cloud Solo free for one person with unlimited guests; Cloud Team $5.99/mo or $59/yr per member.

**CircleIt.** "Circle it. Say it. Your agent fixes it." A running Claude Code or Codex session wakes up with screenshots and exact elements. Start free / try in browser ([circleit.ai](https://circleit.ai/)). Free solo devs; clients/teammates must **install the Chrome/Edge extension** ([compare](https://circleit.ai/compare/agentation)). Captures a screenshot per mark plus selector, text, styles, HTML, source hints; old/new words for text edits. Claude Code plugin wakes idle sessions; Codex queues to a thread; shared inbox, optional owner approval, roles, sender-visible timeline with agent note; "Copy as prompt". Free solo; Team $19/mo (you + 5), Studio $49 (+25), Agency $99 (any number).

**BetterFeedback.** "The feedback tool loved by clients." "Clients click any element… Your AI agent ships the fix." One script line ([betterfeedback.app](https://betterfeedback.app/)). Agencies, freelancers, solo devs, product teams; clients never sign up, unlimited on every plan. Captures element, selector, surrounding text, viewport, position; pins anchor to elements and survive redeploys; dashboard queue; "markdown or JSON your agent implements, then resolves"; Slack/Trello/Asana/monday/Jira only on Custom ([AI coding](https://betterfeedback.app/use-cases/ai-coding)). Free 3 projects (solo); Pro €12 per workspace member/month; Custom. *Read:* cleanest client-first copy, but delivery reads export-based and the black/blue hero still looks like a dev tool.

**Tencil / Aki / Vibe Annotations.** Developer-side, free, local. Tencil: `npx tencil`, Apache-2.0, no server or account, dev-only overlay from a localhost daemon; Next/Vite/script; T3 Code, Claude Code, Codex, Ensemble; component, source, markup, optional screenshot ([tencil.dev](https://tencil.dev/)). Aki: "The sidebar for your AI agents." macOS app (download "coming soon"; Linux beta), FSL-1.1; works in any app via ⇧⌘A, routes marks to the session on that port, MCP + CLI, all local ([useaki.vercel.app](https://useaki.vercel.app/)). Vibe Annotations: Chromium extension + local server, localhost (public URLs beta), optional MCP; selector, React/Vue source, screenshot, design edits, variant previews, HTML/MD export ([vibe-annotations.com](https://vibe-annotations.com/)).

**Inflight — pivot in motion.** Homepage now sells a prototyping tool ("How teams explore what's possible…"; Mac app, side-by-side agent versions, link + pin comments, beta waitlist: [inflight.co](https://inflight.co/)). Yet [pricing](https://inflight.co/pricing), [FAQ](https://inflight.co/faqs) and [MCP](https://inflight.co/mcp) describe a live feedback toolkit: widget on preview builds, Chrome extension, ChatGPT app, remote MCP; free 25 agent calls/week, Pro $16/member/mo yearly ($20 monthly), reviewers free, SOC 2 Type 2. Its 17 Dec 2026 [privacy policy](https://inflight.co/privacy) still details capture: selector, 2,000 chars of text/HTML, styles, attributes, nearby elements, crop, viewport, UA, recordings. *Read:* rich packet, but verify what is live.

**Incumbents adding agents.** Pastel: live-site proxy comments, no-login reviewers, MCP + CLI; Free / Pro $35 / Team $119 / Enterprise $450. BugHerd: pin + screenshot + technical data, task board, replay, MCP, prototypes beta; from $42/mo. Marker.io: screenshot widget/extension + logs, MCP; from $39/mo. Jam: recorder with console, network and events, MCP free, Team $14/creator/mo yearly, 300k+ users. Bird Eats Bug is now "Bug Capture by BrowserStack" (no agent loop). Markup.io: general markup, no MCP found. Also cited (1 Dec 2026): HuddleKit, PinDrop, Yocoolab (client + MCP); LoopBack, Stagewise (dev-side) ([source](https://www.pincushion.io/alternatives/visual-feedback-for-ai-coding-agents)).

## 4. Friendly client UX vs developer-tool UX [OBSERVATION + INFERENCE]

**Observed (screenshots, 28 Dec 2026).** Developer leaders are taste objects: React Grab is a near-empty off-white page with one command; Agentation a quiet docs column with a handwritten wordmark and azure pins. Client-side challengers are bolder, conventional SaaS: Redline uses cream, black and a red pen with a serif italic aside; CircleIt draws a literal red circle round its H1; Pincushion pairs a cartoon tomato logo with navy/red type and dark code panels; Skyelight is monochrome with a giant code screenshot. Pastel, the incumbent, owns the word and a soft illustration style.

**Inference.** Nobody combines a warm, low-anxiety client surface with an agent-grade packet. "Friendly" tools still look built by developers *about* clients (dark code heroes); the whitespace is a pastel-adjacent, plain-language client experience around a credible packet.

## 5. UX/visual teardown — React Grab [OBSERVED, 1440×900]

- **Layout.** One ~620px column centred in a wide, near-white canvas. Top row: wordmark "React Grab" (22px/600) and a lone GitHub icon. No nav or social proof above the fold. Command box → two mock windows → footer links.
- **Type & colour.** Geist; 15px mid-grey body; 39px regular "React Grab" in the demo; monospace only in command/mock chrome. Off-white `#FAFAFA`-ish background, near-black ink, grey secondary text, 1px `#e5e5e5` borders, ~8px radii. One accent: coral/orange outline on the "Claude Code" card. No gradients; barely any shadow.
- **Demo.** Two macOS cards, `localhost:3000` and `Terminal`, with traffic-light dots and a mono title pill. Left: the big word; bottom controls (reset, black pointer pill with chevron, pause). Right: "Claude Code", "Fable 5", "~/Developer/app", `> Grab any element to paste it here.` with blinking caret. It is *live*: clicking the big word printed `> [<h1> in h1 (at components/grab-demo.tsx:72:46)]` into the terminal.
- **Interaction.** Hover → ⌘C/Ctrl+C → paste. No popover, comment list or in-page toolbar; since v0.2.0 the toolbar is basically Copy, with Comment in the context/action menu. The gesture *is* the product.
- **Motion / onboarding / copy.** Typing caret and a pause control; onboarding is one auto-detecting command, then paste, no account. Four engineering sentences: one job, one speed claim, one command.
- **Borrow.** Say one thing; command-as-CTA; interactive proof, not a hero image; one accent; a benchmark link for sceptics.
- **Avoid.** Terminal-only framing: no comment, no resolved state, no human loop, so a studio owner cannot see themselves. Avoid hiding the comment box — writing the note is the emotional core.

## 6. UX/visual teardown — Agentation [OBSERVED, 1440×900]

- **Layout.** Docs three-zone: ~150px sidebar, ~600px main column at x≈456, white space right. Sidebar: script wordmark, docs nav (install, features, output, schema, MCP, API, webhooks, changelog, blog, FAQ), "v3.1.2" + GitHub. Main column opens with a live download counter and `npm install agentation -D` + copy icon; headings sit inline on hairline rules ("How you use it", "Try it").
- **Type & colour.** Inter: H1 20px/500, −0.4px; body 15px `#333`; muted `#737373`; mono for commands/selectors. Palette: white/off-white, ink `#111`, azure `#3c82f7` for markers and primary actions, charcoal `#1a1a1a` for toolbar/popover. Hover: thin azure outline + pale blue wash.
- **Toolbar.** 46px black circular launcher bottom-right; click opens a draggable black pill (~330×40px): pause, layout, visibility, copy, clear, settings, drag dots, close. Icon-only, with dark tooltip chips ("Exit Esc"); `Cmd/Ctrl+Shift+F` toggles it.
- **Hover / select / popover (first-hand on the live "Try it" section).** Hovering "Example Card" drew a ~1.5px azure outline, a dark `demo card` label near the cursor, and a numbered pin at the element's bottom edge after click. The popover is a charcoal card, ~12px radius, soft wide shadow, anchored below the pin: collapse chevron + element label (`demo card`); two-line textarea with bright azure focus ring and placeholder **"What should change?"**; ghost "Cancel" + azure "Add" pill, dimmed until text exists; collapsible computed styles.
- **Motion & demo style.** Markers pop in; resolved annotations animate out via SSE. The homepage *is* the demo: "The toolbar is active on this page. Try annotating these demo elements."
- **Copy & onboarding.** Calm, wry, generous: "Without Agentation, you'd have to describe the element ('the blue button in the sidebar') and hope the agent guesses right." "Agents talk back." Flow: npm + `NODE_ENV` guard → optional MCP + `doctor`. The launch post's "best-shotting" (make every pass count) is the most quotable positioning idea here ([benji.org/agentation](https://benji.org/agentation)).
- **Borrow.** Live on-page demo; signature wordmark; numbered pins + label; one-field popover; semantic colour.
- **Avoid.** Docs-as-homepage hides the value from a non-developer buyer; API/Webhooks/Schema density reads "engineering project"; four detail modes + layout mode is surface a client should never see; React/dev-only, mobile dead end.

## 7. Comparison table

| Product | Wedge | Install / reviewer | Capture → delivery | Price | Loop close |
|---|---|---|---|---|---|
| Agentation | Visual feedback for agents | npm React, dev-only; developer | Selector, source, component tree, styles → clipboard / local MCP / webhook | Free internal; PolyForm | Resolve/dismiss via MCP; no proof |
| React Grab | Copy any UI element for your agent | npm/CLI, dev-only; developer | HTML, component stack, file:line → clipboard | MIT, free | None |
| Pincushion | Reviewers pin it. Your agent fixes it. | Link, no install; client, PM, designer | Selector, DOM, screenshot, viewport, thread → MCP | Free; Pro $19; Team $49; Agency $99 | Commit/PR + deploy verdict |
| Skyelight | Feedback for sites and prototypes | Chrome ext./Build; client, guests | Element, markup, logs, a11y → hosted MCP/REST | Free; Pro $24/seat; Team $49 | Agent fix/PR + reply |
| Redline | Point at the problem. Agent ships the fix. | Script tag, any stack; guest links | Selector, source (dev), styles, screenshot → MCP | Local + Solo free; Team $5.99/seat | Agent reply + status |
| CircleIt | Circle it. Say it. Agent fixes it. | Chrome/Edge ext.; clients install | Screenshots + selector, styles, HTML → inbox | Free solo; Team $19; Studio $49; Agency $99 | Status timeline + note |
| BetterFeedback | Feedback loved by clients | One script line; client, no account | Element, selector, text, viewport → md/JSON export | Free 3 projects; Pro €12/member | Agent resolves |
| Tencil | Iterate on your agent's work in the browser | `npx tencil`, dev-only | Component, source, markup → local threads | Free, Apache-2.0 | Thread resolve; local |
| Inflight | Prototype feedback → next steps | Widget on previews + MCP; team, guests | Selector, markup, styles, crop, recordings | Free 25 calls/wk; Pro $16/member | Next-step check-off |
| Pastel | Client approval, 4.7× faster | Proxy on live site; client, no login | Live-site comments + images → MCP/CLI | Free; Pro $35; Team $119 | Agent acts; human resolves |
| BugHerd / Marker.io | Client feedback / monitoring | Ext. or JS snippet; client, no login | Pin or screenshot + logs, replay → MCP | From $42 / $39/mo | AI triage or prepare fixes |
| Jam | Capture tool for software teams | Ext./Mac/iOS; teammates, customers | Video, console, network, events → MCP | Free; Team $14/creator | Agent reads via MCP |

*Also: Aki and Vibe Annotations are free, local, dev-only pickers. Bird Eats Bug is now BrowserStack Bug Capture (no agent loop advertised).*

## 8. Positioning map and gaps [INFERENCE]

```
                 CLIENT / AGENCY REVIEWERS
                           ▲
        Pastel ●   BugHerd ●   Marker.io ●
        BetterFeedback ●   │   ● Pincushion (verdicts, PR, white-label)
                           │   ● Skyelight (logs, source via Build)
                           │   ● Redline (free Cloud, guests)
                           │   ● CircleIt (ext. required)  ● Inflight (moving)
   MANUAL  ◀───────────────┼────────────────▶  AUTONOMOUS / CLOSED LOOP
  (copy-paste, tickets)    │                 (agent acts, proof returns)
        React Grab ●       │   ● Agentation (MCP + layout mode)
        Tencil ●   Aki ●   │   ● Vibe Annotations
                           ▼
                  DEVELOPER / LOCALHOST
```

1. **Open-source + client-facing + closed loop is empty.** Client-side tools are closed SaaS; open tools are developer-only.
2. **Channel gap: email and Google Chat.** Pincushion routes to Slack/Teams, Skyelight to Slack/Linear/GitHub, Redline to Slack/Telegram/trackers; none leads with email or Google Chat.
3. **Friendliness gap.** Pastel is friendly but not agent-native; agent-native client tools look like dev tools.
4. **Proof gap.** Only Pincushion returns a commit/PR/deploy verdict; CircleIt shows a timeline. Nobody gives the *client* a plain-language "fixed and verified" receipt.
5. **Price gap.** Reviewers free is assumed; $19–24/dev/mo is the norm. An open-source core can undercut and still monetise studios.
6. **Surface gap.** Script-tag tools reach live sites but expose source only in dev builds; dev-only tools never see the client's staging URL. One script that excels across localhost, staging and production is differentiated.

---

## 9. Eight concrete implications for our product and landing page [RECOMMENDATIONS]

1. **Lead with the loop and show the receipt.** Use the three-beat imperative ("Reviewers pin it. Your agent fixes it.") and add the missing return leg. H1 candidate: *"Point. Comment. Fixed — and your client sees it."* Show the fix packet and a pill flipping to "Fixed ✓" with commit/PR. Evidence: Pincushion's verdict, CircleIt's timeline.
2. **Design for the client first, the developer second.** Warm paper/pastel surfaces, one friendly accent, plain words ("What should change?"), a one-field popover, no terminal in the hero; a selector/file chip below the fold as proof of rigour. Evidence: Agentation's popover + React Grab's restraint set the bar; Redline is the warmest client-side brand.
3. **One script tag, any stack, localhost → staging → live.** `<script>` for Webflow/WordPress/Framer/Next/Vite; dev-build source enrichment when available, fallback to selector + DOM + screenshot; no React requirement for the client side. Evidence: Redline and BetterFeedback win on "any stack, one tag"; Agentation/React Grab are React/dev-only.
4. **Make the fix packet the hero artefact; make email/Slack/Google Chat first-class.** Show a real message card: numbered screenshot pin, selector, page, viewport, the ask, acceptance criteria, link back; name email, Slack and Google Chat explicitly — no agent-native competitor does. Evidence: Pincushion's work packet, Redline's integrations, Pincushion Slack/Teams routing.
5. **Reviewers never sign up and never install.** Email-link access, name-only identity, no extension; make it a headline bullet. Evidence: reviewers-free at Pincushion, Skyelight, Redline, Pastel; CircleIt's extension is friction; Skyelight built a badge to remove installs.
6. **Sell with a live, no-signup demo and a command.** Copy "the toolbar is active on this page" / "Try a sample, no signup": let visitors annotate a sample and watch a fix packet materialise; show the install in mono with a copy button. Evidence: React Grab's command-as-CTA; live demos at Agentation, Pincushion, Redline, CircleIt.
7. **Price for studios: free reviewers forever, generous free tier, $12–19/dev, $49–79/agency, open-source core.** Undercut the $19–24 norm; white-label reports, private threads and client-visible status in the agency tier; never meter reviewers. Evidence: Pincushion, BetterFeedback €12, Redline $5.99, Pastel $35–119.
8. **Borrow Agentation's loop language and privacy posture; avoid its surface area.** Adopt "Agents talk back" (acknowledge, ask, resolve with a summary) and mirror it to the client in plain language. Publish a short privacy note (capture, redaction, opt-out, no training, dev-only flag). Ship one pointer, one field, one send action. Evidence: Agentation's MCP tools; Skyelight's privacy FAQ; React Grab's v0.2.0 simplification.
