export type ComparisonCategory = 'visual' | 'qa' | 'workflow'

export type ComparisonRow = {
  label: string
  pinloom: string
  them: string
}

export type ComparisonReason = {
  title: string
  body: string
}

export type Comparison = {
  slug: string
  name: string
  category: ComparisonCategory
  summary: string
  priceSummary: string
  title: string
  lede: string
  rows: Array<ComparisonRow>
  reasons: Array<ComparisonReason>
  fairTake: string
  themUrl: string
  themLinkLabel: string
  checked: string
}

const checked = '29 December 2026'

export const comparisonCategories: Array<{ id: 'all' | ComparisonCategory; label: string }> = [
  { id: 'all', label: 'All comparisons' },
  { id: 'visual', label: 'Visual review' },
  { id: 'qa', label: 'Bug & QA trackers' },
  { id: 'workflow', label: 'AI & workflows' },
]

export const comparisons: Array<Comparison> = [
  {
    slug: 'pastel',
    name: 'Pastel',
    category: 'visual',
    summary: 'Live website reviews with open-source control and agent-ready fix packets at $10/mo.',
    priceSummary: 'Pastel Pro starts at $29/mo yearly',
    title: 'Pinloom vs Pastel',
    lede: 'Pastel is a lovely review and approval space for websites, PDFs, images, and video. Pinloom is narrower on purpose: a light review layer for live client sites that ends in a clean handoff. Here is the honest difference.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Client feedback on live websites, then a clean fix',
        them: 'Multi-format review and approval: websites, PDFs, images, video',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes',
        them: 'Yes, unlimited reviewers',
      },
      {
        label: 'Works on a live client site',
        pinloom: 'Yes, one script tag',
        them: 'Yes',
      },
      {
        label: 'Page screenshots',
        pinloom: 'Automatic with every note on Pro',
        them: 'Manual attachments and media review',
      },
      {
        label: 'PDFs, images, and video review',
        pinloom: 'Not the focus',
        them: 'Yes, a core strength',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Webhooks and integrations',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'MCP server and CLI',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'Free, then Pro $35/mo or $29/mo billed yearly',
      },
    ],
    reasons: [
      {
        title: 'Built for the handoff',
        body: 'Pastel keeps comments, versions, and approvals in one tidy place. Pinloom turns each pin into a fix packet with the page, the element, and your client’s words, ready for you or your agent.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Use Pinloom Cloud, or run it on your own Cloudflare account. Pastel is closed source.',
      },
      {
        title: 'Lighter for live sites',
        body: 'No canvases or version stacks. One script tag, one private link, one inbox. If most of your reviews happen on the live site, Pinloom keeps the loop to three moves.',
      },
      {
        title: 'A lower starting price',
        body: 'Pro is $10 a month, or $70 billed yearly, with unlimited sites, notes, screenshots, team members and integrations. Pastel Pro is $35 a month, or $29 billed yearly, for two users and three canvases.',
      },
    ],
    fairTake:
      'If your week is mostly PDFs, images, video, and multi-format approval, Pastel is excellent. Pick Pinloom when your reviews live on websites and you want open-source control plus an agent-ready fix packet.',
    themUrl: 'https://usepastel.com/plans',
    themLinkLabel: 'See Pastel pricing',
    checked,
  },
  {
    slug: 'marker-io',
    name: 'Marker.io',
    category: 'qa',
    summary: 'Lightweight studio review loop instead of a heavy QA issue-routing suite.',
    priceSummary: 'Marker.io starts at $39/mo yearly',
    title: 'Pinloom vs Marker.io',
    lede: 'Marker.io is a polished feedback and issue-routing platform for product teams and agencies. Pinloom is a smaller, open-source layer for web studios that want pins, a tidy inbox, and an agent-ready fix packet.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Web studios reviewing live client sites',
        them: 'Product teams and agencies routing reports to trackers',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes',
        them: 'Yes, unlimited feedback',
      },
      {
        label: 'Issue tracker routing (Jira, Linear, GitHub)',
        pinloom: 'Through Composio on Pro',
        them: 'Yes, built in',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Yes, plus more channels',
      },
      {
        label: 'Page screenshots',
        pinloom: 'Automatic with every note on Pro',
        them: 'Annotated screenshots; session replay on Team',
      },
      {
        label: 'Website monitoring and audits',
        pinloom: 'No',
        them: 'Yes',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'MCP server on every plan',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'Starter $39/mo or $59/mo monthly, billed per team',
      },
    ],
    reasons: [
      {
        title: 'Smaller by design',
        body: 'Pinloom does fewer things: pin, inbox, deliver, hand off. If you do not need monitoring or a full tracker sync, it stays out of the way.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Every line is MIT licensed. Run Pinloom Cloud or host it yourself on Cloudflare. Marker.io is closed source.',
      },
      {
        title: 'Agent-ready from day one',
        body: 'Copy one fix packet per review round and paste it into Claude Code, Codex, Cursor, or any agent. No extra setup.',
      },
      {
        title: 'Simple studio pricing',
        body: 'Start free. Pro is $10 a month, or $70 billed yearly, with unlimited sites, notes, screenshots and integrations. Client reviewers never need a paid seat.',
      },
    ],
    fairTake:
      'If your team lives in Jira or Linear and wants automatic issue creation, website monitoring, and a wider feedback platform, Marker.io is a strong choice. Choose Pinloom if you want a lighter, open-source loop built for client sites.',
    themUrl: 'https://marker.io/pricing',
    themLinkLabel: 'See Marker.io pricing',
    checked,
  },
  {
    slug: 'bugherd',
    name: 'BugHerd',
    category: 'qa',
    summary: 'Calm inbox and flat studio pricing without a kanban board to groom.',
    priceSummary: 'BugHerd starts at $42/mo yearly',
    title: 'Pinloom vs BugHerd',
    lede: 'BugHerd is a full visual feedback and bug tracking board for websites, with screenshots, session replays, and team seats. Pinloom is a lighter, open-source review layer for studios that want a simple client link and a clean fix packet.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Studios that want pins, a tidy inbox, and a fix packet',
        them: 'Agencies that want a full feedback board and bug reports',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes',
        them: 'Yes',
      },
      {
        label: 'Kanban board and task management',
        pinloom: 'No',
        them: 'Yes',
      },
      {
        label: 'Page screenshots',
        pinloom: 'Automatic with every note on Pro',
        them: 'Annotated screenshots and video feedback',
      },
      {
        label: 'Session replays and console logs',
        pinloom: 'Not included',
        them: 'Yes, on Premium',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Yes, plus more channels',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'MCP server in beta',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'From $42/mo or $50/mo monthly, billed per team',
      },
    ],
    reasons: [
      {
        title: 'No board to babysit',
        body: 'Pinloom keeps notes in a simple inbox, lets you resolve them, and sends one message per review round. No columns to groom.',
      },
      {
        title: 'One flat price for the studio',
        body: 'Pro is $10 a month, or $70 billed yearly. Client reviewers are always free.',
      },
      {
        title: 'Made for agent handoff',
        body: 'Every open note becomes part of one markdown fix packet with its selector, element, and your client’s words. Paste it into your agent and go.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed, so you can audit it, extend it, or host it yourself on Cloudflare. BugHerd is closed source.',
      },
    ],
    fairTake:
      'If you want a kanban board, session replays, and in-page text edits inside one tool, BugHerd is a better fit. Pinloom is for studios that want less surface, lower pricing, and full control.',
    themUrl: 'https://bugherd.com/pricing',
    themLinkLabel: 'See BugHerd pricing',
    checked,
  },
  {
    slug: 'markup-io',
    name: 'Markup.io',
    category: 'visual',
    summary: 'Open-source live site pins with a free-forever plan and built-in MCP handoff.',
    priceSummary: 'Markup.io Pro starts around $79/mo',
    title: 'Pinloom vs Markup.io',
    lede: 'Markup.io is a widely used commenting tool covering websites, PDFs, images, and videos. Pinloom focuses strictly on live client websites — one deferred script tag, flat $10/mo Pro pricing, MIT source code, and agent-ready fix packets.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Live client websites and direct code/agent handoff',
        them: 'Multi-asset creative review across websites, PDFs, video',
      },
      {
        label: 'Free plan',
        pinloom: 'Free forever: 1 site, 20 notes/mo, 1 integration',
        them: 'Restricted free tier / trial limits',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes, unlimited reviewers',
        them: 'Yes, guest commenting available',
      },
      {
        label: 'Exact CSS selector & element HTML',
        pinloom: 'Yes, captured on every note',
        them: 'Visual pin position primarily',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'Limited native developer handoff',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in, one summary per round',
        them: 'Slack and project integrations on higher tiers',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes, on Cloudflare',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'Pro plans typically start around $79/mo',
      },
    ],
    reasons: [
      {
        title: 'Engineered for developers and studios',
        body: 'Pinloom captures the exact CSS selector, viewport, URL, and element text so fixes happen fast — without guessing which component a pin hit.',
      },
      {
        title: 'Built for AI coding agents',
        body: 'Turn any review round into a clean markdown fix packet or connect Claude Code, Cursor, or Codex directly over MCP.',
      },
      {
        title: 'Predictable flat pricing',
        body: 'Unlimited sites, notes, screenshots, and team members on Pro for $10/mo ($70/yr). No per-seat surprises.',
      },
      {
        title: 'You own the stack',
        body: 'MIT licensed and built to run on Cloudflare Workers, D1, R2, and KV whenever you want full self-hosted control.',
      },
    ],
    fairTake:
      'If your team needs video timestamp commenting and PDF markup alongside websites, Markup.io is worth evaluating. Choose Pinloom when your reviews live on websites and you want clean code handoffs at a fraction of the price.',
    themUrl: 'https://www.markup.io/pricing/',
    themLinkLabel: 'See Markup.io pricing',
    checked,
  },
  {
    slug: 'ruttl',
    name: 'Ruttl',
    category: 'visual',
    summary: 'Zero-bloat live website reviews without fragile CSS proxy overlays.',
    priceSummary: 'Ruttl paid plans priced per seat',
    title: 'Pinloom vs Ruttl',
    lede: 'Ruttl lets teams comment on live sites, edit CSS visually, and review PDFs and mobile apps. Pinloom skips the heavy proxy editor in favor of one lightweight 15 KB script tag, an open-source backend, and a clean fix packet.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Clean client notes on the real site, handed straight to code',
        them: 'Teams wanting in-browser CSS/copy edits and asset markup',
      },
      {
        label: 'How it loads on your site',
        pinloom: '15.2 KB deferred Shadow DOM script tag',
        them: 'Browser extension or web proxy',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes',
        them: 'Yes, guest commenting available',
      },
      {
        label: 'In-browser live CSS editing',
        pinloom: 'No — changes stay cleanly in your repo',
        them: 'Yes, visual style editor',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'Standard ticket exports',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr flat',
        them: 'Paid tiers priced per user',
      },
    ],
    reasons: [
      {
        title: 'Your real live DOM, never a broken proxy',
        body: 'Pinloom runs inside an isolated Shadow DOM on the exact live site your client sees — auth gates, animations, fonts, and dynamic states all work as built.',
      },
      {
        title: 'Keep source code as the source of truth',
        body: 'Rather than temporary visual overrides, Pinloom sends exact element context straight to your team or coding agent so fixes land cleanly in Git.',
      },
      {
        title: 'Open source under MIT',
        body: 'Inspect every line, extend the widget, or self-host on your own Cloudflare account.',
      },
      {
        title: 'Simpler, flatter pricing',
        body: 'One flat $10/mo ($70/yr) Pro plan covers unlimited sites, notes, screenshots, and teammates.',
      },
    ],
    fairTake:
      'If designers want to tweak live CSS visually during a meeting and export those edits, Ruttl is a neat tool. Choose Pinloom if you want a rock-solid script tag, real repo handoffs, and open-source ownership.',
    themUrl: 'https://ruttl.com/pricing/',
    themLinkLabel: 'See Ruttl pricing',
    checked,
  },
  {
    slug: 'agentation',
    name: 'Agentation',
    category: 'workflow',
    summary: 'Built for live client review links + studio inbox, pairing cleanly with local dev toolbars.',
    priceSummary: 'Agentation is free for internal dev use',
    title: 'Pinloom vs Agentation',
    lede: 'Agentation is a neat toolbar for developers annotating their own app and handing notes to an AI agent. Pinloom is for the other half: sending a client a link, collecting their notes on the live site, and delivering the result to your studio. They work well side by side.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Client review on live websites',
        them: 'Developers annotating a local app for an AI agent',
      },
      {
        label: 'Client review link without an account',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Works on a live client site',
        pinloom: 'Yes, one script tag',
        them: 'Local development only, via a desktop toolbar',
      },
      {
        label: 'Studio inbox and delivery',
        pinloom: 'Built in: email, Slack, and Google Chat',
        them: 'No. Output goes to your clipboard or agent',
      },
      {
        label: 'Agent-ready output',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'Markdown, MCP, webhooks, and schema',
      },
      {
        label: 'Client names, resolve, and reopen',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'License',
        pinloom: 'Open source, MIT',
        them: 'Free for internal use, commercial license to redistribute',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'Free for internal use',
      },
    ],
    reasons: [
      {
        title: 'Made for clients, not just developers',
        body: 'No install and no toolbar. Your client opens a private link, clicks the thing they mean, and writes in their own words.',
      },
      {
        title: 'Your studio gets a real inbox',
        body: 'Notes arrive in Pinloom and in email, Slack, or Google Chat. Nothing lives only in one browser tab.',
      },
      {
        title: 'Works on the real site',
        body: 'Add one script tag and review the live page, not just localhost. That is where your client actually sees their website.',
      },
      {
        title: 'They pair well',
        body: 'Use Pinloom to collect the client’s notes, copy the fix packet, and hand it to your agent, with or without Agentation.',
      },
    ],
    fairTake:
      'If you only need to annotate your own local app and copy notes to an agent, Agentation is a great free fit. Choose Pinloom when clients need to leave the notes, or when you want them collected in one studio inbox.',
    themUrl: 'https://www.agentation.com/',
    themLinkLabel: 'See Agentation',
    checked,
  },
  {
    slug: 'feedbucket',
    name: 'Feedbucket',
    category: 'visual',
    summary: 'Free-forever plan, MIT open source, and clean agent fix packets out of the box.',
    priceSummary: 'Feedbucket Pro starts at $49/mo',
    title: 'Pinloom vs Feedbucket',
    lede: 'Feedbucket is a tidy website feedback tool with screenshot and video notes, a 14-day trial, and a long list of project management integrations. Pinloom is open source, has a free plan, and is built around one script tag and a fix packet for your agent.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Studios that want an open-source, lightweight review loop',
        them: 'Agencies that want screenshot and video feedback with PM tool sync',
      },
      {
        label: 'Free plan',
        pinloom: 'Yes, free forever',
        them: 'No, 14-day free trial',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes',
        them: 'Yes, unlimited client reporters',
      },
      {
        label: 'Screenshot and video feedback',
        pinloom: 'Automatic page screenshots on Pro; no video',
        them: 'Annotated screenshots and video',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Slack, email, and integrations',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'MCP connector on every plan',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'Pro $49/mo, Business $89/mo',
      },
    ],
    reasons: [
      {
        title: 'Start free',
        body: 'Pinloom Free covers one active site, about 20 notes a month, one integration, and unlimited client reviewers. Feedbucket starts with a 14-day trial.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run it on Pinloom Cloud, or host the whole stack on your own Cloudflare account.',
      },
      {
        title: 'A fix packet, not just a comment list',
        body: 'Copy every open note with its selector, element, and your client’s words in one paste. Your agent gets context, not a wall of chat.',
      },
      {
        title: 'Flat studio pricing',
        body: 'Pro is $10 a month, or $70 billed yearly, with Composio app connections, Gmail delivery, screenshots and team access.',
      },
    ],
    fairTake:
      'If screenshot and video capture plus deep project management sync matter most, Feedbucket is worth a look. If you want a light, open review loop with a free plan and a clean agent handoff, start with Pinloom.',
    themUrl: 'https://feedbucket.app/pricing',
    themLinkLabel: 'See Feedbucket pricing',
    checked,
  },
  {
    slug: 'userback',
    name: 'Userback',
    category: 'qa',
    summary: 'Focused live client reviews without 7-day history caps or product survey bloat.',
    priceSummary: 'Userback Team starts at $39/mo yearly',
    title: 'Pinloom vs Userback',
    lede: 'Userback is a broad feedback platform for product teams, with widgets, surveys, session replays, feature requests, and a feature portal. Pinloom is narrower on purpose: a light review layer for web studios that collects client notes on live sites and hands them off ready to fix.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Web studios reviewing live client sites',
        them: 'Product teams collecting feedback, surveys, and feature requests',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes, unlimited reviewers',
        them: 'Yes, unlimited reporters',
      },
      {
        label: 'Free plan',
        pinloom: 'Free forever: 1 site, 20 notes a month, 1 integration',
        them: 'Free Forever: 2 sites, 2 seats, feedback visible for 7 days',
      },
      {
        label: 'Page screenshots',
        pinloom: 'Automatic page screenshot on Pro',
        them: 'Annotated screenshots, video, and session replay',
      },
      {
        label: 'Surveys and feature portal',
        pinloom: 'Not the focus',
        them: 'Surveys on Business; feature portal from Business',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Email and chat notifications; project tools on Business',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'MCP connectors from Team',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr',
        them: 'Free, then Team $39/mo billed yearly ($49 monthly)',
      },
    ],
    reasons: [
      {
        title: 'Built for client reviews, not product surveys',
        body: 'Pinloom stays close to the website review loop: one script tag, one private link, one calm inbox, and a fix packet your agent can act on.',
      },
      {
        title: 'A free plan without a 7-day clock',
        body: 'Pinloom Free keeps one site and 20 notes a month forever, with unlimited client reviewers. Userback Free only keeps feedback visible for 7 days.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run Pinloom Cloud, or host the whole stack on your own Cloudflare account. Userback is closed source.',
      },
      {
        title: 'One flat studio price',
        body: 'Pro is $10 a month, or $70 billed yearly, with unlimited sites, notes, screenshots, team members, integrations, and app actions. Userback paid plans start with Team at $39 a month billed yearly.',
      },
    ],
    fairTake:
      'If you need surveys, session replays, feature voting, and a full product feedback suite, Userback is a strong fit. Pick Pinloom when your reviews live on client websites and you want a lighter, open-source loop with a clean agent handoff.',
    themUrl: 'https://userback.io/pricing',
    themLinkLabel: 'See Userback pricing',
    checked,
  },
  {
    slug: 'usersnap',
    name: 'Usersnap',
    category: 'qa',
    summary: 'Calm, flat-rate studio feedback vs enterprise SaaS surveys and ticket suites.',
    priceSummary: 'Usersnap starts around $39/mo yearly',
    title: 'Pinloom vs Usersnap',
    lede: 'Usersnap serves mid-market and enterprise product teams with microsurveys, NPS ratings, bug capture, and Jira workflows. Pinloom is built for independent web studios that just want clients to pin notes on live sites and get clean fix packets.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Web studios and builders shipping client sites',
        them: 'Enterprise product teams collecting NPS, surveys, and bugs',
      },
      {
        label: 'Setup complexity',
        pinloom: 'One 15.2 KB script tag and a private review link',
        them: 'Campaign rules, targeting, and survey widget configuration',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes',
        them: 'Public feedback widgets supported',
      },
      {
        label: 'Microsurveys & NPS',
        pinloom: 'No — focused strictly on site reviews',
        them: 'Yes, core feature',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Fix packet on every plan, MCP server on Pro',
        them: 'Webhook / issue tracker routing',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Free, then Pro $10/mo or $70/yr flat',
        them: 'Starts around $39/mo billed yearly',
      },
    ],
    reasons: [
      {
        title: 'No survey builder in your way',
        body: 'You don’t need targeting rules or CSAT scores to finish a client landing page. Pinloom keeps the UI calm and laser-focused on visual site notes.',
      },
      {
        title: 'One-click AI fix packets',
        body: 'Copy an entire review round as structured markdown with selectors and client text — ready for Claude Code, Cursor, or Codex.',
      },
      {
        title: 'Open source and auditable',
        body: 'MIT licensed so agencies with strict client privacy needs can inspect or self-host the entire backend on Cloudflare.',
      },
      {
        title: 'Studio-friendly pricing',
        body: '$10/mo ($70/yr) for unlimited sites, notes, screenshots, and teammates — a fraction of enterprise feedback software.',
      },
    ],
    fairTake:
      'If you run a large SaaS product and need NPS surveys, user research polls, and enterprise governance, Usersnap fits well. For client website reviews, Pinloom is faster, lighter, and far cheaper.',
    themUrl: 'https://usersnap.com/pricing',
    themLinkLabel: 'See Usersnap pricing',
    checked,
  },
  {
    slug: 'loom-and-email',
    name: 'Loom & Email',
    category: 'workflow',
    summary: 'Replace 9-minute videos, cropped PNGs, and scattered email threads with exact pinned notes.',
    priceSummary: 'Stop hunting across 4+ apps per round',
    title: 'Pinloom vs Loom & Email',
    lede: 'Most client reviews still happen across a 9-minute Loom recording, three cropped screenshots, a Slack DM, and a “Re: Homepage v3” email thread. Pinloom replaces the hunt with exact pinned notes that stay tied to the live element.',
    rows: [
      {
        label: 'Finding the exact element',
        pinloom: 'Exact CSS selector, text, URL, and viewport attached automatically',
        them: 'Scrubbing video timestamps and zooming into cropped PNGs',
      },
      {
        label: 'Tracking what is done',
        pinloom: 'Open vs Resolved status shared live on the same link',
        them: 'Manual checklists, reply-all emails, and follow-up calls',
      },
      {
        label: 'Notifications',
        pinloom: 'One tidy summary per round in Email, Slack, or Google Chat',
        them: 'Dozens of fragmented pings across threads',
      },
      {
        label: 'Handing off to an AI coding agent',
        pinloom: 'Copy markdown fix packet or connect MCP directly',
        them: 'Transcribing video notes into prompts by hand',
      },
      {
        label: 'Client friction',
        pinloom: 'Open link, click element, leave note — no account',
        them: 'Recording audio, uploading screenshots, formatting emails',
      },
      {
        label: 'Price',
        pinloom: 'Free forever, then $10/mo or $70/yr flat',
        them: 'Hours of studio rework per client project',
      },
    ],
    reasons: [
      {
        title: 'No more “which button do you mean?”',
        body: 'Every note records the exact CSS selector, visible text, screen width, and page URL — eliminating back-and-forth clarification threads.',
      },
      {
        title: 'Stop transcribing Loom videos into prompts',
        body: 'Because every pin is structured data, your team or AI coding agent can read the full round directly without rewatching a 10-minute walkthrough.',
      },
      {
        title: 'Shared live progress',
        body: 'Clients open the same link to see which notes are resolved. Fewer “just checking in” emails every Friday.',
      },
      {
        title: 'Zero learning curve',
        body: 'Even non-technical clients understand clicking a heading and typing one sentence. Faster than recording a screen share.',
      },
    ],
    fairTake:
      'Loom is still great for high-level kickoff walkthroughs and strategic storytelling. Use Pinloom for actual revision rounds so every piece of feedback lands on the exact spot and closes cleanly.',
    themUrl: 'https://pinloom.morrowoodstudio.dev/#demo',
    themLinkLabel: 'Try the Pinloom live demo',
    checked,
  },
]

export function getComparison(slug: string) {
  return comparisons.find((item) => item.slug === slug)
}
