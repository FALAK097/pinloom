# 01 — Pastel & Direct Competitors

**Prepared:** 28 December 2026 · Desktop research only: public pages fetched 28 Dec 2026 (Usersnap pages self-stamp 18–21 Dec 2026) + 1440px screenshots in `./screenshots/`; no accounts created.

**Reading key:** facts carry a source link; **Inference** = my interpretation; **So what** = implication for our embeddable client-feedback widget.

---

## TL;DR

1. **Pastel is the positioning benchmark, not our template.** "Get client approval on your websites 4.7x faster" ([usepastel.com](https://usepastel.com/)), re-aimed at AI builders: "Building with AI is fast. Approval is still slow." ([usepastel.com/agents](https://usepastel.com/agents)).
2. **It is a destination canvas.** Clients open a `usepastel.com` link; Pastel proxies the live site (or hosts uploaded files/HTML). Firewalled staging needs IP allowlisting or a Chrome extension on *every* reviewer's browser ([FAQ](https://usepastel.com/faq); [help](https://help.usepastel.com/en/articles/8168731-pastel-chrome-extension)).
3. **No Slack, Google Chat or fix-packet export is advertised.** Feedback leaves via email, CSV/PDF, PM export (Team+), webhooks, API, or an agent pulling via MCP/CLI — yet every rival reviewed advertises MCP except MarkUp.io ([FAQ](https://usepastel.com/faq); [MCP guide](https://help.usepastel.com/en/articles/16399713-connect-your-ai-agent-to-pastel-mcp-server)).
4. **Price umbrella (self-serve, /mo):** Pastel $0/$35/$119/$450; Feedbucket $49/$89; Marker.io $39/$149 (+$99 Agency); BugHerd $42/$67/$125; Userback $39–$159; MarkUp.io $79/$499; Ruttl $18/user; Usersnap €49–€459; Superflow $0–$39/seat.
5. **The gap:** a studio-owned embed pushing a self-contained record (screenshot, CSS selector, URL, viewport) into Slack / Google Chat / email at submission, then exporting a portable agent-ready fix packet — priced for 2–5 person studios.

---

## 1. Pastel (usepastel.com) — deep dive

### 1.1 Snapshot

| Item | Evidence |
|---|---|
| Company & ICP | Pastel Labs Inc. © 2026, started by freelance designers/developers — "what if leaving feedback on a website was as easy as leaving a sticky note on a piece of paper?" ([About](https://usepastel.com/about)). Target: agencies, PMs, designers, developers and freelancers reviewing websites, PDFs, videos, ads and presentations; it contrasts itself with BugHerd's developer task management and Frame.io's video focus ([FAQ](https://usepastel.com/faq)). |
| Plans | Free (1 user, 1 canvas); Pro $35/mo ($29 annual); Team $119/mo ($99 annual); Enterprise $450/mo annual; 14-day trial, no card ([plans](https://usepastel.com/plans)) |
| Claims | "4.7x faster" approval; "12 million comments & counting"; "Trusted By 1000s of Users"; G2 + SOC 2 badges ([Homepage](https://usepastel.com/)) |
| Third-party (snippets, unverified) | G2 4.5/5 from 14 reviews; G2 pros/cons cites "pricing too high and plans difficult to compare"; Capterra ease of use 4.3 ([G2](https://www.g2.com/products/pastel/reviews), [Capterra](https://capterra.com/p/176456/Pastel/reviews)) |

### 1.2 Homepage narrative and exact copy

Main page ([usepastel.com](https://usepastel.com/)): banner "New: Your AI agent can now act on Pastel comments. See how it works" → `/agents`.

- **H1:** "Get client approval on your websites 4.7x faster". **Subhead is a testimonial:** "Our clients love how they can just drop comments and we turn them into tasks instantly. No more missed updates." — Natasha Golinsky, Founder, On Purpose Projects. **CTAs:** "Start a free trial" / "Watch demo"; "14-day free trial · No credit card required".
- **"Works on any file, device or browser"** — "Landing pages, ads, social posts, PDFs, design work, videos, wireframes, site maps…" **"Trusted by fast moving agencies & marketing teams"** — Clover, Mercury, Databricks, 8020, GE Vernova, University of London.
- **Problem:** "Getting & managing feedback took 80% of project time. It was killing our profits." — Neil Newnham, Fountain Digital — beside a dark "Before" card (Slack ping, "Thoughts.pdf", "Team-feedback.xls", a stressed 3D-style woman) and a pale "After" card (tidy comments, green checks): "Finally, everything in one place."
- **How it works:** "We cut our approval time in half! We don't even use email or have calls anymore." — Alex Murton, Studio Almond. Proof points: Unlimited guests · No login needed · private team-only comments. **"6 ways…":** Pause Comments · Schedule deadlines · Organize with tags · Edit copy in real time · Pastel for AI agents.

**`/agents`** ([usepastel.com/agents](https://usepastel.com/agents)), opened from the banner: **H1** "Building with AI is fast. / Approval is still slow." Subhead: "Pastel solves that. Share one link, get comments with no account needed, and your agent pushes the fix." CTAs: "Connect your agent" / "Watch demo". Hero: a terminal mock with dropped `LandingPage.zip`, pins labelled Designer / Manager / Developer / CEO, and a Claude Code panel running `> pull the pastel feedback and fix it`. "Works with Cursor, Claude, ChatGPT and more." Steps: Connect your agent (MCP or CLI) → Share the link → Action feedback. Reviewers need no account; works with Claude, ChatGPT, Codex, Cursor and Replit.

**`/plans`** ([usepastel.com/plans](https://usepastel.com/plans)): **"Cheaper than a ruined Friday evening with this message…"**.

### 1.3 Product surfaces and advertised features

| Surface | Advertised capability |
|---|---|
| **Live website canvas** | Paste a URL; comments layer over the live site via "custom proxy technology", no copy made. One canvas covers a whole site (Comment ↔ Browse); comments grouped by page ([FAQ](https://usepastel.com/faq)). |
| **Uploaded files** | Images/mockups, PDFs, presentations, video, marketing emails (forward a test email or upload EML), wireframes, social posts, ad creative, print ([FAQ](https://usepastel.com/faq)). |
| **Comments & workflow** | Click-to-pin comments auto-capture screenshot, browser, device and viewport; opening one resizes the viewport to the commenter's screen; attachments; mentions; private team comments; timestamped video notes; edit copy in real time; statuses (Active / In Progress / In Review / Resolved); labels; deadlines; pause comments; password-protected folders; approvals; unlimited versions; responsive tester ([FAQ](https://usepastel.com/faq)). |
| **Guests & access** | Unlimited reviewers, comments and views on every plan; no login; reviewers give name + email to be notified and can only comment/reply; link, password, team-only or private visibility ([plans](https://usepastel.com/plans)). |

**Absent from all advertising:** Slack, Google Chat, Teams, session replay, console/network logs, automated scans, public portal. **Inference:** Pastel stays on human feedback and approval; unlike Marker.io, BugHerd (Premium), Userback (Business) and Feedbucket (Business) it does not market developer telemetry.

### 1.4 The AI/agent layer (2026's most important move)

- **MCP server** at `https://api.usepastel.com/mcp` (OAuth; agent acts as the user). **19 tools** span canvases, comments, replies, statuses, assignees, labels, screenshots and uploads; comments filter by status, assignee, author, page URL, label, privacy and date ([MCP guide](https://help.usepastel.com/en/articles/16399713-connect-your-ai-agent-to-pastel-mcp-server), 5 Oct 2026).
- **Built-in investigation guide** ships with every comment: for websites, which page, which element the comment is pinned to, where the screenshot is; for PDFs the page and position; for video the timestamp; then tells the agent to fix the root cause in the codebase, reply and resolve ([MCP guide](https://help.usepastel.com/en/articles/16399713-connect-your-ai-agent-to-pastel-mcp-server)). **Inference:** this is Pastel's fix packet — prompt context at read time, not an exportable artifact.
- **CLI** (`@usepastel/cli` + `pastel skills install`): `pastel deploy` uploads HTML or a static folder and stores the canvas URL in the project folder, so later rounds are one prompt ("Check all open Pastel comments and fix."). For local agents; MCP for cloud ([CLI guide](https://help.usepastel.com/en/articles/17630511-connect-your-ai-agent-to-pastel-cli), 15 Oct 2026).
- **"Copy as prompt"** bundles a comment's screenshots, pin location, URL and attachments plus formatting instructions for any agent; all logged-in users, all canvas types ([Help](https://help.usepastel.com/en/articles/17777591-copy-pastel-comments-as-a-prompt-for-your-ai-agent), 2 Nov 2026).
- **Uroboro case study (vendor-published):** a 7-person Webflow agency runs QA in Claude via Pastel MCP, reporting ~80% fewer comments needing assignment and ~80% less work on its latest QA round; "we don't open Pastel anymore" ([Uroboro](https://usepastel.com/customers/uroboro)).
- **Inference:** the agent story is pull-based and account-bound — authenticate as a Pastel user, query MCP/CLI, and to fix code already be in the repo. No push into Slack, no standalone fix file, no advertised in-product auto-triage.

### 1.5 Pricing and packaging (verified 28 Dec 2026)

| | **Free** | **Pro** | **Team** | **Enterprise** |
|---|---|---|---|---|
| Monthly / annual | $0 | $35/mo · **$29/mo** ($350/yr) | $119/mo · **$99/mo** ($1,190/yr) | **$450/mo** ($5,400/yr) |
| Users | 1 | 2 | Starts at 5; +$24/user | Starts at 10 |
| Canvases | 1 active (archive to add more) | 3 active | Unlimited | Unlimited |
| Adds | Attachments, CSV export, labels, assignment, mentions, pause, folders, deadlines + reminders, responsive tester, approvals | + 100 GB video | + 500 GB video, webhook export, PM integrations (Trello, Asana, Jira, ClickUp, Monday, Zapier) | SOC 2 report, SAML SSO, custom legal terms, dedicated account rep |

Source: [usepastel.com/plans](https://usepastel.com/plans). All plans: unlimited reviewers/comments/views, unlimited versions, projects.

**Weakness (inference):** pricing meters seats and canvases, not value — a 3-person studio with 6 projects needs Team at $119/mo. G2 reviewers echo price/comparison confusion ([G2](https://www.g2.com/products/pastel/reviews)).

### 1.6 Onboarding flow

Sign up → "New Canvas" → choose website, image, video, PDF or email → paste URL or upload → optional folder → Share ([FAQ](https://usepastel.com/faq)). Reviewers open the link, enter name + email (no account created), see an optional intro video and click to comment. **Friction:** the primary path needs Pastel's servers to reach the site ("As long as Pastel's servers can reach your staging site"; else allowlist Pastel IPs); the Chrome extension fallback ([help](https://help.usepastel.com/en/articles/8168731-pastel-chrome-extension)) must be installed by every reviewer; "no login" still asks name + email.

### 1.7 Integrations and notifications

Trello, Jira, Asana, ClickUp, Monday.com, Zapier, customisable webhook, REST API, CSV/PDF export, Chrome extension, MCP server, CLI ([FAQ](https://usepastel.com/faq)). Email notifications are praised in reviews; **no Slack, Google Chat, Teams or helpdesk integration is listed** — **inference:** the loop is reviewer → canvas → studio inbox → PM tool/agent, not chat-native delivery.

### 1.8 Visible UX and visual design (from screenshots)

- **Palette (sampled):** white; near-black text (#111/#222); warm-grey bands/cards (#F5F5F4); one electric blue **#165DFB** (banner, CTAs); dark neutral **#454745** for nav "Sign up"; pricing green **#12B981** buttons and a lavender **#E9E4FF** Enterprise column; logo = blue circle over a small yellow square. Editorial-minimal, closer to Linear/Vercel than typical B2B SaaS.
- **Type & layout:** Inter (per site CSS); large, tight three-line H1s; regular-weight headings; eyebrow labels ("Problem", "How it works", "Pricing") in grey pills; ~1100px centred column, alternating white / #F5F5F4 bands, two-column rows, a 2×3 grid of pale cards.
- **Imagery & voice:** real product UI with concrete content (a Webflow site, a Shopify store, wireframes, a moodboard) in rounded browser frames; one stylised 3D character in the Before/After — the only illustration; `/agents` uses an editor/terminal mock. Copy is agency-insider, pain-first and funny.

**Tech (inference):** Webflow marketing site, Intercom help centre, app/API at `usepastel.com` / `api.usepastel.com`, MCP at `/mcp` with OAuth, npm `@usepastel/cli`; live review runs through a server-side proxy, PM integrations look one-way. **Crack:** `/reviews`, `/teams`, `/about`, `/signup` still use the old static template while the money pages use the 2025 Webflow build.

### 1.9 Pastel — strengths and weaknesses

| Strengths | Weaknesses / openings |
|---|---|
| Sharpest positioning in the category: one enemy (vague feedback), one promise (faster approvals), plus a credible AI-builder second act; a design-credible brand. | Proxy dependency (IP allowlisting or an extension for every reviewer); not chat-native; no advertised Slack / Google Chat / Teams delivery or portable fix packet. |
| Lowest-friction guest review — no login, no install, unlimited guests/comments even on Free; broad canvas coverage (web, PDF, image, video, email) with versions, approvals, copy edits, deadlines, private comments. | Integrations and webhooks gated to Team ($119/mo, 5-seat minimum); Pro = 2 users, 3 canvases; Free is a demo. |

---

## 2. Direct competitors

**Marker.io — "Fix website mistakes before your customers find them."** ([marker.io](https://marker.io/)) In-house QA teams and agencies report issues via JS snippet or extension; each lands in Jira/Linear/ClickUp/GitHub with screenshot, browser, OS, screen and console logs. Standout: 15+ tracker integrations, session replay + console/network logs (Team), **Website Monitoring** (WCAG, broken links, content quality, rescans) and a $99/mo annual **Agency plan** (15 members, 50 client projects). Pricing: Starter $39/mo annual ($59 monthly; 3 members), Team $149/$199 (15 members), Business custom; 15-day trial. MCP on all plans reads reports and scan results, prepares fixes/PRs ([pricing](https://marker.io/pricing), [MCP](https://marker.io/marker-mcp)). Pricey and heavy for micro-studios. **So what:** match "clients never need an account"; beat it on time-to-first-feedback and studio pricing.

**BugHerd — "Getting client feedback on websites – made ridiculously easy."** ([bugherd.com](https://bugherd.com/)) Agencies pin client comments via extension or snippet; each becomes a Kanban task with screenshot + browser/OS/screen. Standout: "Suggest text edits" (highlight copy, type the replacement), client-facing task board, video and public feedback, Figma/PDF/image review, 21 integrations (Jira, Linear, Slack, MS Teams…), **BugHerd MCP (beta)** on all plans, plus **Prototypes (beta)** for AI-agent builds. Pricing: Standard $42/mo annual ($50 monthly; 5 members), Studio $67/$80 (10), Premium $125/$150 (25; session replay, console logs, branding, private team comments, premium integrations), Custom; unlimited guests/projects; 7-day trial ([pricing](https://bugherd.com/pricing)). Core features sit behind the $125 Premium tier. **So what:** ship "suggest text edits" in v1; never gate private comments or PM sync.

**Userback — "Contextual feedback. Fixed faster."** ([userback.io](https://www.userback.io/)) Built for SaaS product teams, not agencies: a widget collects annotated screenshots, video, surveys and feature votes, with session replay, console logs, network requests, a public roadmap and two-way Jira/ClickUp sync. Pricing: Free Forever (2 sites, 2 seats, feedback visible 7 days); Team $39/mo annual ($49 monthly; 5 seats, MCP); Business $89/$119 (15 seats); Business Plus $159/$199 (25 seats, mobile SDK, REST API, webhooks); Enterprise custom; SOC 2 Type II ([pricing](https://www.userback.io/pricing/)). Product-team-first; Free expires feedback after seven days; replay/logs only start at $89. **So what:** bundle real value in the entry paid tier; avoid surveys/roadmap sprawl.

**Usersnap — "Build the right thing, with the evidence to show why."** ([usersnap.com](https://usersnap.com/)) Enterprise product teams. Pivoted from website feedback to a **"product evidence platform"**: surveys, annotated screenshots and an in-product feedback menu feed an AI opportunity board, scoring, roadmaps and a changelog. Pricing (EUR, no free plan): Starter €49/mo (2 seats), Growth €129 (unlimited seats, 20 channels), Professional €219, Premium €459 (SSO), Enterprise custom ([pricing](https://usersnap.com/pricing)). MCP on all live projects, auto-tagging, AI chat and reports; strong upmarket security (EU hosting, SAML, 99.9% SLA). Over-scoped and over-priced for a 5-person studio. **So what:** rivals fleeing upmarket vacate the studio niche.

**Ruttl — "One tool for all types of website feedback."** ([ruttl.com](https://ruttl.com/)) Pixel-level comments on websites, mobile apps (new, npm package), web apps, images and PDFs; Trello/Slack/Asana/Jira/ClickUp/Zapier. Pricing: Free (1 project, 5 pages, unlimited guests — the page contradicts itself: "up to 5 users" on the card vs 1 user, 10 comments in the table); **Pro $18/user/mo** (1 admin + up to 50 users, unlimited everything); Business custom (SAML). Claims 1M+ businesses; "GDPR coming soon". AI: live sentiment analysis; performance, accessibility and SEO checks "coming soon"; an MCP page exists ([pricing](https://ruttl.com/pricing/)). Inconsistent pricing and "coming soon" AI erode trust. **So what:** don't compete on "more surfaces for less" — it commoditises.

**MarkUp.io — "A better way to collaborate."** ([markup.io](https://markup.io/)) Content, marketing and design teams in larger organisations; owned by Ceros. Create a MarkUp from URL, upload or Chrome extension (30+ file types), pin comments, share, notify. Pricing: Pro $79/mo (50 MarkUps/month, unlimited users, 100 GB), Business $499/mo (200 MarkUps/month, 500 GB, branding, vanity domain, metrics), Enterprise custom (SAML, SOC 2 docs); 14-day trial, **credit card required** ([pricing](https://markup.io/pricing)). AI: none advertised. Unlimited users and enterprise controls (Getty Images, PTC are customers), but steep quotas, no free plan and no visible 2026 agent story. **So what:** "unlimited users, capped projects" is good packaging; our agent story is an easy wedge.

**Feedbucket — "A website feedback tool made for agencies, loved by their clients."** ([feedbucket.app](https://feedbucket.app/)) Web-design agencies. Script tag or WordPress plugin; clients click, annotate or record their screen with no account or extension; curated pins cut duplicates; each item becomes a task in Asana, ClickUp, Jira, Trello, Monday, Linear, GitHub, Slack or others with **two-way sync** (resolving in the PM tool resolves on site and emails the client). Pricing: Pro $49/mo (2 team members, unlimited projects/feedback/reporters, MCP, API); Business $89/mo (25 team members, console logs, custom branding, remove "Powered by", webhooks); Enterprise custom; 14-day trial, no card; EU-hosted ([pricing](https://feedbucket.app/pricing/)). MCP on every paid plan reads screenshot, **CSS selector** and console logs, replies and resolves ([MCP](https://feedbucket.app/features/mcp)). Closest structural match to us; its loop centres on its pins and PM tools, not chat, and there is no free plan. **So what:** our closest threat and best teacher — beat it with chat-native delivery, email-first simplicity and portable fix packets.

**Adjacent:** Superflow (QA agents + human review, free Starter, $24–$32/seat/mo annual — [usesuperflow.ai](https://usesuperflow.ai/)) and Webvizio (visual feedback + auto-generated AI prompts + MCP — [webvizio.com](https://webvizio.com/)) are adjacent; Volley has shut down ([volleyapp.com](https://volleyapp.com/)).

---

## 3. Comparison table (list prices, 28 Dec 2026)

| | **Pastel** | **Marker.io** | **BugHerd** | **Feedbucket** | **Userback** | **Usersnap** | **Ruttl** | **MarkUp.io** | **Superflow** |
|---|---|---|---|---|---|---|---|---|---|
| Free plan | 1 user, 1 canvas | No (15-day trial) | No (7-day trial) | No (14-day trial) | 2 seats, 7-day data | No | 1 project | No (card req.) | 1 seat, 10 credits |
| Entry paid /mo | $35 ($29 annual) | $39 annual ($59 monthly) | $42 annual ($50 monthly) | $49 | $39 annual ($49 monthly) | €49 | $18/user | $79 | $24–29/seat |
| Mid tier /mo | Team $119 annual (5 users) | Team $149 annual (15) | Studio $67 / Premium $125 annual | Business $89 (25) | Business $89 annual (15 seats) | €129–€459 | Pro $18/user (50) | Business $499 | Scale $32–39/seat |
| Delivery | Proxy canvas; email; PM export Team+ | Snippet + ext; Slack/Teams; 15+ trackers | Snippet + ext; Slack/Teams; Kanban | Snippet; two-way 15+ PM tools; Slack | Snippet + ext; Slack/Teams; two-way Jira/ClickUp | Snippet + ext; evidence platform; 50+ integrations | URL/ext; Slack + 5 PM tools | URL/ext; 30+ file types; unlimited users | Snippet + QA agents; Slack, email, MCP |
| Agent/MCP | Yes (19 tools + CLI + skills) | Yes (all plans) | Yes (beta) + Prototypes | Yes (all paid) | Yes (Team+) | Yes (all projects) | MCP page; AI "soon" | Not advertised | Yes + QA agents |
| Automated QA | No | Yes (WCAG, links, content) | No | No | No | — | "Soon" | No | Yes (7–13 agents, diffs) |

---

## 4. What Pastel does best

1. **Message discipline.** One enemy (scattered feedback, vague emails, Friday "quick thoughts"), one promise (no login, no training, share a link) — repeated with a customer quote and a real screenshot.
2. **Making the client the hero.** Proof is quote after quote about non-tech clients actually using it ([Reviews](https://usepastel.com/reviews)); unlimited guests, comments and versions on every plan, including Free ([plans](https://usepastel.com/plans)).
3. **A real second act for AI.** MCP + CLI + skills + HTML deploy + Copy as prompt + an investigation guide, launched with its own landing page, headline and case study instead of an "AI-powered" badge ([agents](https://usepastel.com/agents), [Uroboro](https://usepastel.com/customers/uroboro)).
4. **Design that earns design buyers' trust.** Inter, restrained neutrals, one electric blue, real UI, humour — it looks like the tools its buyers aspire to.

---

## 5. Where Pastel is beatable

1. **Destination canvas vs. studio-owned embed.** Pastel asks clients to visit a Pastel URL and proxies the agency's site inside its frame. A one-line script on the studio's own staging domain removes the allowlist/extension/proxy failure modes ([FAQ](https://usepastel.com/faq)).
2. **Chat-native delivery.** Pastel's loop ends in its inbox, email or a PM tool (Team+). A rich Slack/Google Chat card (screenshot, URL, selector, viewport) arriving at submission is a workflow Pastel does not advertise.
3. **Agent-ready fix packets, not just agent access.** Pastel offers MCP tools and a prompt-time guide; Feedbucket and Webvizio offer MCP with selectors and generated prompts. A portable packet (Markdown + JSON + annotated screenshot + selector + viewport + console tail + acceptance checklist) pasted into Slack, Jira or a coding agent *without OAuth* is an artifact none of them sell.
4. **Pricing for 2–5 person studios.** Free = 1 user/1 canvas; Pro = 2 users/3 canvases; integrations need Team at $119/mo with a 5-seat minimum. A flat studio plan with unlimited sites, clients and chat/PM delivery on the first paid tier undercuts Pastel.

---

## 6. Seven product and landing-page implications

1. **Lead with the approval-speed promise attached to a named workflow.** Own the outcome *we* deliver: "Client feedback on your staging site, in your Slack in 10 seconds." Hero = a real Slack/Google Chat card with screenshot, selector, URL and viewport.
2. **Make the embed the hero, not the dashboard.** One frame: paste a script tag → client clicks and types → chat card arrives. Put a live no-signup demo in the hero and a 45-second video below it.
3. **Ship a named "Fix Packet" export in every paid plan.** One click per comment or round: Markdown + JSON with URL, selector, bounding box, viewport, screenshot, browser/OS, console tail and a copy-as-agent-prompt; "Copy for Claude/Cursor/Codex"; read-only MCP later.
4. **Own "no install, no login, no proxy" in the copy.** Works on password-protected staging, tunnels and agency-owned domains; no IP allowlist, no extension, no page copy, no account step. Counter-position as "works where proxy-based tools break."
5. **Price against the 5-seat cliff.** Free: one project, full features. Studio ~$29–$39/mo: unlimited projects/clients, Slack + Google Chat + email, PM sync, fix packets. Agency ~$79–$99/mo for 5–10 seats — no 5-seat minimum.
6. **Copy Pastel's voice, not its feature list.** Customer-quote headlines, real UI screenshots, Inter-class type, one restrained accent colour, grey eyebrow pills, agency-insider humour. Swap the 3D-character Before/After for an "inbox chaos → Slack thread" visual showing our channel; one design system on every page.
7. **Earn the AI narrative after the core loop is undeniable.** "Building with AI is fast. Approval is still slow." is our long-term story too, but the proof must be the fix packet and an end-to-end demo (comment → card → packet → agent PR → auto-resolve), plus one quantified case study.

---

## 7. Sources

Pastel: [Home](https://usepastel.com/) · [Features](https://usepastel.com/features) · [Plans](https://usepastel.com/plans) · [Agents](https://usepastel.com/agents) · [FAQ](https://usepastel.com/faq) · [Signup](https://usepastel.com/signup) · [Teams](https://usepastel.com/teams) · [About](https://usepastel.com/about) · [Reviews](https://usepastel.com/reviews) · [Customers](https://usepastel.com/case-studies) · [Uroboro](https://usepastel.com/customers/uroboro). Help: [AI Agents collection](https://help.usepastel.com/en/collections/19717381-pastel-for-ai-agents) · [MCP](https://help.usepastel.com/en/articles/16399713-connect-your-ai-agent-to-pastel-mcp-server) · [CLI](https://help.usepastel.com/en/articles/17630511-connect-your-ai-agent-to-pastel-cli) · [HTML upload](https://help.usepastel.com/en/articles/17629923-get-feedback-on-html-files-upload-directly-from-your-ai-agent) · [Copy as prompt](https://help.usepastel.com/en/articles/17777591-copy-pastel-comments-as-a-prompt-for-your-ai-agent) · [Chrome extension](https://help.usepastel.com/en/articles/8168731-pastel-chrome-extension) · [Integrations](https://help.usepastel.com/en/collections/1169728-integrations). Third-party snippets: [G2](https://www.g2.com/products/pastel/reviews) · [Capterra](https://capterra.com/p/176456/Pastel/reviews)

Competitors: [Marker.io](https://marker.io/) · [Marker pricing](https://marker.io/pricing) · [Marker MCP](https://marker.io/marker-mcp) · [BugHerd](https://bugherd.com/) · [BugHerd pricing](https://bugherd.com/pricing) · [Userback](https://www.userback.io/) · [Userback pricing](https://www.userback.io/pricing/) · [Usersnap](https://usersnap.com/) · [Usersnap pricing](https://usersnap.com/pricing) · [Ruttl](https://ruttl.com/) · [Ruttl pricing](https://ruttl.com/pricing/) · [MarkUp.io](https://markup.io/) · [MarkUp pricing](https://markup.io/pricing) · [Feedbucket](https://feedbucket.app/) · [Feedbucket pricing](https://feedbucket.app/pricing/) · [Feedbucket MCP](https://feedbucket.app/features/mcp) · [Superflow](https://usesuperflow.ai/) · [Superflow pricing](https://usesuperflow.ai/pricing) · [Webvizio](https://webvizio.com/) · [Volley](https://volleyapp.com/)

Screenshots (28 Dec 2026): `screenshots/pastel-home-full.png`, `pastel-plans-full.png`, `pastel-agents-full.png`, `pastel-home-hero.png`, `pastel-home-logos-problem.png`, `pastel-home-before-after-how.png`, `pastel-home-features-grid.png`, `pastel-agents-hero.png`, `pastel-plans-hero.png`.
