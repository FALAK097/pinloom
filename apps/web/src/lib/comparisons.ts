export type ComparisonCategory = 'visual' | 'qa' | 'workflow'

type ComparisonRow = {
  label: string
  pinloom: string
  them: string
}

type ComparisonReason = {
  title: string
  body: string
}

type ComparisonFaq = {
  q: string
  a: string
}

type ComparisonQuickFacts = {
  freeForever: string
  startingPaid: string
  openSource: string
  mcpReady: string
}

export type Comparison = {
  slug: string
  name: string
  category: ComparisonCategory
  summary: string
  priceSummary: string
  metaTitle: string
  metaDescription: string
  answerSummary: string
  title: string
  lede: string
  rows: Array<ComparisonRow>
  reasons: Array<ComparisonReason>
  fairTake: string
  faqs: Array<ComparisonFaq>
  quickFacts: ComparisonQuickFacts
  relatedSlugs: [string, string, string]
  themUrl: string
  themLinkLabel: string
  checked: string
}

const checked = '30 December 2026'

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
    summary: 'Live website reviews with open-source control and agent-ready fix packets at $19 one-time or $5/month.',
    priceSummary: 'Pastel Pro starts at $29/mo yearly',
    metaTitle: 'Pinloom vs Pastel (2026): Pricing & Open-Source Alternative',
    metaDescription:
      'Compare Pinloom vs Pastel: $19 one-time or $5/month Pro vs $29/mo yearly, MIT open source, zero client logins, and built-in AI fix packets with MCP.',
    answerSummary:
      'Choose Pinloom over Pastel when reviews live on client websites and you want MIT open-source control, one-command curl self-hosting (or Cloudflare), and lower pricing. Pinloom Pro is $19 one-time or $5/month with unlimited sites and automatic screenshots; Pastel Pro starts at $29/mo yearly ($35 monthly) for two users and three canvases. Choose Pastel for PDFs, images, and video.',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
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
        body: 'Pinloom is MIT licensed. Use Pinloom Cloud, or run it with one curl command or on your own Cloudflare account. Pastel is closed source.',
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
    faqs: [
      {
        q: 'Is Pinloom a cheaper alternative to Pastel?',
        a: 'Yes. Pinloom Cloud Pro is $19 one-time or $5/month (backed by a 7-day full refund policy) for unlimited sites, notes, screenshots, team members, and integrations - or $0 when self-hosted under MIT. Pastel Pro starts at $29/mo billed yearly ($35/mo monthly) for two users and three canvases.',
      },
      {
        q: 'Do clients need an account to review sites in Pinloom or Pastel?',
        a: 'No. Both Pinloom and Pastel let unlimited client reviewers open a link and leave feedback without creating an account. Pinloom adds one deferred script tag on the live site so comments stay pinned to real elements.',
      },
      {
        q: 'Does Pinloom support open-source self-hosting and MCP like Pastel?',
        a: 'Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account, whereas Pastel is closed source. Both offer MCP support; on Pro, Pinloom exposes 28 tools across projects, review links, notes, fix packets, integrations, and team at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'Yes, free tier',
      startingPaid: '$29/mo yearly ($35 monthly)',
      openSource: 'No, closed source',
      mcpReady: 'Yes, MCP and CLI',
    },
    relatedSlugs: ['markup-io', 'feedbucket', 'ruttl'],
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
    metaTitle: 'Pinloom vs Marker.io (2026): Lighter Studio Alternative',
    metaDescription:
      'Compare Pinloom vs Marker.io: $19 one-time or $5/month Pro vs $39/mo Starter, MIT open source, zero client logins, and AI fix packets with MCP access.',
    answerSummary:
      'Choose Pinloom over Marker.io for a lightweight, MIT open-source review loop on live client sites without monitoring suites or built-in tracker overhead. Pinloom Cloud Pro is $19 one-time or $5/month with a 7-day refund policy (or $0 self-hosted under MIT), while Marker.io Starter costs $39/mo yearly ($59 monthly) per team. Pick Marker.io for native Jira or Linear routing, session replay, and website audits.',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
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
        body: 'Every line is MIT licensed. Run Pinloom Cloud or host it yourself with one curl command or on Cloudflare. Marker.io is closed source.',
      },
      {
        title: 'Agent-ready from day one',
        body: 'Copy one fix packet per review round and paste it into Claude Code, Codex, Cursor, or any agent. No extra setup.',
      },
      {
        title: 'Simple studio pricing',
        body: 'Cloud Pro is $10 a month (or $70 billed yearly) with a 7-day full refund policy, unlimited sites, notes, screenshots and integrations - or self-host for $0 under MIT. Client reviewers never need a paid seat.',
      },
    ],
    fairTake:
      'If your team lives in Jira or Linear and wants automatic issue creation, website monitoring, and a wider feedback platform, Marker.io is a strong choice. Choose Pinloom if you want a lighter, open-source loop built for client sites.',
    faqs: [
      {
        q: 'How does Pinloom pricing compare to Marker.io?',
        a: 'Pinloom Cloud Pro is flat at $19 one-time or $5/month (7-day refund policy) with unlimited sites, notes, screenshots, and integrations - or self-host free under MIT. Marker.io starts at $39/mo billed yearly ($59/mo monthly) per team.',
      },
      {
        q: 'Do clients need logins to submit feedback in Pinloom or Marker.io?',
        a: 'No. Both tools allow unlimited client feedback without requiring reviewers to sign up for an account. On Pinloom, you share a private link backed by a single script tag on the live website.',
      },
      {
        q: 'Is Pinloom open source and compatible with AI coding agents via MCP?',
        a: 'Yes. Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account, while Marker.io is closed source. Both offer MCP support-Marker.io on every plan, and Pinloom on Pro via https://pinloom.morrowoodstudio.dev/api/mcp with 28 tools including get_fix_packet and reply_to_note.',
      },
    ],
    quickFacts: {
      freeForever: 'No free tier listed',
      startingPaid: '$39/mo yearly ($59 monthly)',
      openSource: 'No, closed source',
      mcpReady: 'MCP on every plan',
    },
    relatedSlugs: ['bugherd', 'userback', 'usersnap'],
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
    metaTitle: 'Pinloom vs BugHerd (2026): Flat-Rate Studio Alternative',
    metaDescription:
      'Compare Pinloom vs BugHerd: $19 one-time or $5/month Pro vs $42/mo yearly, MIT open source, zero client logins, and structured AI fix packets via MCP.',
    answerSummary:
      'Choose Pinloom over BugHerd for a calm inbox and structured fix packets instead of grooming a kanban board. Pinloom Cloud Pro costs $19 one-time or $5/month with a 7-day refund policy, or $0 self-hosted under MIT with one curl command or on Cloudflare. BugHerd starts at $42/mo yearly ($50 monthly) per team and suits agencies needing kanban tasks, video feedback, session replays, and console logs.',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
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
        body: 'Pinloom is MIT licensed, so you can audit it, extend it, or host it yourself with one curl command or on Cloudflare. BugHerd is closed source.',
      },
    ],
    fairTake:
      'If you want a kanban board, session replays, and in-page text edits inside one tool, BugHerd is a better fit. Pinloom is for studios that want less surface, lower pricing, and full control.',
    faqs: [
      {
        q: 'Is Pinloom more affordable than BugHerd for small studios?',
        a: 'Yes. Pinloom Cloud Pro is $19 one-time or $5/month with a 7-day refund policy (or $0 self-hosted under MIT), and client reviewers are always free. BugHerd starts at $42/mo billed yearly ($50/mo monthly) per team.',
      },
      {
        q: 'Do clients need an account to leave pinned notes?',
        a: 'No. Both Pinloom and BugHerd let clients leave visual website feedback without logging in. Pinloom keeps all open notes in a simple inbox and delivers one tidy summary per round.',
      },
      {
        q: 'How do open source and MCP support compare between Pinloom and BugHerd?',
        a: 'Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account, whereas BugHerd is closed source. BugHerd lists its MCP server in beta; Pinloom Pro includes a live MCP server at https://pinloom.morrowoodstudio.dev/api/mcp with 28 tools across projects, review links, notes, fix packets, integrations, and team.',
      },
    ],
    quickFacts: {
      freeForever: 'No free tier listed',
      startingPaid: '$42/mo yearly ($50 monthly)',
      openSource: 'No, closed source',
      mcpReady: 'MCP server in beta',
    },
    relatedSlugs: ['marker-io', 'userback', 'loom-and-email'],
    themUrl: 'https://bugherd.com/pricing',
    themLinkLabel: 'See BugHerd pricing',
    checked,
  },
  {
    slug: 'markup-io',
    name: 'Markup.io',
    category: 'visual',
    summary: 'Open-source live site pins with $0 MIT self-hosting and built-in MCP handoff.',
    priceSummary: 'Markup.io Pro starts around $79/mo',
    metaTitle: 'Pinloom vs Markup.io (2026): Open-Source Alternative',
    metaDescription:
      'Compare Pinloom vs Markup.io: $19 one-time or $5/month Cloud Pro (7-day refund) or $0 MIT self-host vs ~$79/mo, zero client logins, and AI fix packets over MCP.',
    answerSummary:
      'Choose Pinloom over Markup.io for live client websites when you want CSS selectors, element HTML, and $19 one-time or $5/month Pro pricing instead of Pro plans around $79/mo. Pinloom Cloud Pro offers a 7-day full refund policy, and the MIT codebase self-hosts free with one curl command or on Cloudflare with MCP handoff included. Pick Markup.io for PDFs, images, and timestamped videos.',
    title: 'Pinloom vs Markup.io',
    lede: 'Markup.io is a widely used commenting tool covering websites, PDFs, images, and videos. Pinloom focuses strictly on live client websites - one deferred script tag, $19 one-time or $5/month Pro pricing, MIT source code, and agent-ready fix packets.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Live client websites and direct code/agent handoff',
        them: 'Multi-asset creative review across websites, PDFs, video',
      },
      {
        label: 'Free / self-hosted option',
        pinloom: '$0 forever when self-hosted (MIT) with one curl command or on Cloudflare',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Pro plans typically start around $79/mo',
      },
    ],
    reasons: [
      {
        title: 'Engineered for developers and studios',
        body: 'Pinloom captures the exact CSS selector, viewport, URL, and element text so fixes happen fast - without guessing which component a pin hit.',
      },
      {
        title: 'Built for AI coding agents',
        body: 'Turn any review round into a clean markdown fix packet or connect Claude Code, Cursor, or Codex directly over MCP.',
      },
      {
        title: 'Predictable flat pricing',
        body: 'Unlimited sites, notes, screenshots, and team members on Pro for $19 one-time or $5/month. No per-seat surprises.',
      },
      {
        title: 'You own the stack',
        body: 'MIT licensed and built to run with one curl command or on Cloudflare Workers, D1, R2, and KV whenever you want full self-hosted control.',
      },
    ],
    fairTake:
      'If your team needs video timestamp commenting and PDF markup alongside websites, Markup.io is worth evaluating. Choose Pinloom when your reviews live on websites and you want clean code handoffs at a fraction of the price.',
    faqs: [
      {
        q: 'Is there a free self-hosted Markup.io alternative for live websites?',
        a: 'Yes. Pinloom is MIT open source and free forever when self-hosted with one curl command or on Cloudflare with all Pro features unlocked. Managed Pinloom Cloud Pro is $19 one-time or $5/month (7-day refund policy) vs Markup.io Pro starting around $79/mo.',
      },
      {
        q: 'Do clients need an account to pin notes on a website?',
        a: 'No. Both Pinloom and Markup.io support guest commenting without client logins. Every Pinloom note also captures the exact CSS selector, viewport, URL, and element text automatically.',
      },
      {
        q: 'Can I self-host Pinloom and connect AI coding agents?',
        a: 'Yes. Unlike closed-source Markup.io, Pinloom is MIT licensed and runs on Cloudflare Workers, D1, R2, and KV. Cloud Pro and self-hosted MIT instances include markdown fix packets and 28 MCP tools at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'Restricted free tier',
      startingPaid: 'Around $79/mo (Pro)',
      openSource: 'No, closed source',
      mcpReady: 'Limited native handoff',
    },
    relatedSlugs: ['pastel', 'ruttl', 'feedbucket'],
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
    metaTitle: 'Pinloom vs Ruttl (2026): Lightweight Live Site Reviews',
    metaDescription:
      'Compare Pinloom vs Ruttl: 15.2 KB Shadow DOM script vs web proxy, $19 one-time or $5/month Pro, MIT open source, zero client logins, and MCP handoff.',
    answerSummary:
      'Choose Pinloom over Ruttl to comment on your real live DOM via a 15.2 KB deferred Shadow DOM script instead of a browser extension or web proxy. Pinloom costs $19 one-time or $5/month with MIT self-hosting and MCP fix packets, while Ruttl charges per user. Pick Ruttl when in-browser visual CSS and copy editing is essential.',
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
        pinloom: 'No - changes stay cleanly in your repo',
        them: 'Yes, visual style editor',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Paid tiers priced per user',
      },
    ],
    reasons: [
      {
        title: 'Your real live DOM, never a broken proxy',
        body: 'Pinloom runs inside an isolated Shadow DOM on the exact live site your client sees - auth gates, animations, fonts, and dynamic states all work as built.',
      },
      {
        title: 'Keep source code as the source of truth',
        body: 'Rather than temporary visual overrides, Pinloom sends exact element context straight to your team or coding agent so fixes land cleanly in Git.',
      },
      {
        title: 'Open source under MIT',
        body: 'Inspect every line, extend the widget, or self-host with one curl command or on your own Cloudflare account.',
      },
      {
        title: 'Simpler, flatter pricing',
        body: 'One $19 one-time or $5/month Pro plan covers unlimited sites, notes, screenshots, and teammates.',
      },
    ],
    fairTake:
      'If designers want to tweak live CSS visually during a meeting and export those edits, Ruttl is a neat tool. Choose Pinloom if you want a rock-solid script tag, real repo handoffs, and open-source ownership.',
    faqs: [
      {
        q: 'How does Pinloom pricing differ from Ruttl?',
        a: 'Pinloom Cloud Pro is $19 one-time or $5/month with a 7-day refund policy covering unlimited sites, notes, screenshots, and teammates - or $0 when self-hosted under MIT. Ruttl prices its paid plans per user.',
      },
      {
        q: 'Why use a Shadow DOM script instead of a web proxy?',
        a: 'Pinloom loads as a 15.2 KB deferred Shadow DOM script on the actual site, so auth gates, fonts, animations, and dynamic states behave exactly as built. Clients still comment without creating an account.',
      },
      {
        q: 'Is Pinloom open source and ready for AI agent workflows?',
        a: 'Yes. Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account, whereas Ruttl is closed source with standard ticket exports. Pinloom builds markdown fix packets and offers 28 MCP tools on Cloud Pro and self-hosted MIT at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'No free tier listed',
      startingPaid: 'Paid per user',
      openSource: 'No, closed source',
      mcpReady: 'Standard ticket exports',
    },
    relatedSlugs: ['pastel', 'markup-io', 'agentation'],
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
    metaTitle: 'Pinloom vs Agentation (2026): Client Reviews + AI Handoff',
    metaDescription:
      'Compare Pinloom vs Agentation: live client review links, studio inbox, $19 one-time or $5/month Pro, MIT open source, zero client logins, and MCP handoff.',
    answerSummary:
      'Choose Agentation when a developer only needs a local desktop toolbar for free internal use. Choose Pinloom when clients must leave feedback on live websites without accounts, delivered to a studio inbox via email, Slack, or Google Chat. Pinloom is MIT licensed, $0 when self-hosted with one curl command or on Cloudflare, or $19 one-time or $5/month (7-day refund) on Cloud Pro.',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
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
    faqs: [
      {
        q: 'Should I replace Agentation with Pinloom or use both?',
        a: 'They solve different halves of the loop and pair well. Agentation is free for internal dev use on localhost, while Pinloom collects client notes on live sites into a shared inbox and sends one fix packet to your agent.',
      },
      {
        q: 'Can non-technical clients leave feedback in Agentation or Pinloom?',
        a: 'Only Pinloom is built for account-free client review links on live websites, with client names, resolve, and reopen states. Agentation runs as a desktop toolbar for local development only.',
      },
      {
        q: 'How do open-source licensing and MCP access compare?',
        a: 'Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account; Agentation is free for internal use with a commercial license to redistribute. Both support MCP and markdown-Pinloom Pro exposes 28 tools including get_fix_packet, resolve_note, and create_review_link at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'Free for internal use',
      startingPaid: 'Commercial license to redistribute',
      openSource: 'Free internal; commercial license',
      mcpReady: 'Yes, Markdown & MCP',
    },
    relatedSlugs: ['loom-and-email', 'marker-io', 'usersnap'],
    themUrl: 'https://www.agentation.com/',
    themLinkLabel: 'See Agentation',
    checked,
  },
  {
    slug: 'feedbucket',
    name: 'Feedbucket',
    category: 'visual',
    summary: '$0 MIT self-hosting, $19 one-time or $5/month Cloud Pro, and clean agent fix packets.',
    priceSummary: 'Feedbucket Pro starts at $49/mo',
    metaTitle: 'Pinloom vs Feedbucket (2026): Open-Source Alternative',
    metaDescription:
      'Compare Pinloom vs Feedbucket: $19 one-time or $5/month Cloud Pro or $0 MIT self-host vs $49/mo, zero client logins, 7-day refund, and MCP handoff.',
    answerSummary:
      'Choose Pinloom over Feedbucket for $0 MIT self-hosting and $19 one-time or $5/month Cloud Pro pricing (7-day refund) built around markdown fix packets. Feedbucket offers only a 14-day trial before Pro at $49/mo and Business at $89/mo, and fits best when video feedback, annotated screenshots, and deep project management sync are your top priorities.',
    title: 'Pinloom vs Feedbucket',
    lede: 'Feedbucket is a tidy website feedback tool with screenshot and video notes, a 14-day trial, and a long list of project management integrations. Pinloom is MIT open source ($0 self-hosted, $19 one-time or $5/month Cloud Pro with 7-day refunds) built around one script tag and a fix packet for your agent.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Studios that want an open-source, lightweight review loop',
        them: 'Agencies that want screenshot and video feedback with PM tool sync',
      },
      {
        label: 'Free / self-hosted option',
        pinloom: '$0 forever when self-hosted (MIT)',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Pro $49/mo, Business $89/mo',
      },
    ],
    reasons: [
      {
        title: 'Self-host free or Cloud Pro',
        body: 'Deploy Pinloom with one curl command or on Cloudflare for $0 forever under MIT, or use managed Cloud Pro ($19 one-time or $5/month, 7-day full refund policy) with unlimited sites and reviewers.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run it on Pinloom Cloud, or host the whole stack with one curl command or on your own Cloudflare account.',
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
      'If screenshot and video capture plus deep project management sync matter most, Feedbucket is worth a look. If you want a light, open review loop with $0 self-hosting or $19 one-time or $5/month Cloud Pro and a clean agent handoff, choose Pinloom.',
    faqs: [
      {
        q: 'Can I use Pinloom for free unlike Feedbucket?',
        a: 'Yes - by self-hosting Pinloom’s MIT codebase with one curl command or on your own Cloudflare account for $0 with all Pro features unlocked. Managed Pinloom Cloud Pro is $19 one-time or $5/month with a 7-day refund policy, vs Feedbucket Pro at $49/mo.',
      },
      {
        q: 'Do clients need an account in Pinloom or Feedbucket?',
        a: 'No. Both let unlimited client reviewers submit notes without creating an account. Pinloom includes automatic page screenshots on Pro without video recording.',
      },
      {
        q: 'How do open source and MCP support compare?',
        a: 'Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account, whereas Feedbucket is closed source. Feedbucket includes an MCP connector on every plan; Pinloom includes fix packets and a 23-tool MCP server on Cloud Pro and MIT self-hosted at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'No, 14-day trial',
      startingPaid: '$49/mo Pro ($89 Business)',
      openSource: 'No, closed source',
      mcpReady: 'MCP on every plan',
    },
    relatedSlugs: ['pastel', 'markup-io', 'bugherd'],
    themUrl: 'https://feedbucket.app/pricing',
    themLinkLabel: 'See Feedbucket pricing',
    checked,
  },
  {
    slug: 'userback',
    name: 'Userback',
    category: 'qa',
    summary: 'Focused live client reviews, $0 MIT self-host or $19 one-time or $5/month Cloud Pro.',
    priceSummary: 'Userback Team starts at $39/mo yearly',
    metaTitle: 'Pinloom vs Userback (2026): Client Review Alternative',
    metaDescription:
      'Compare Pinloom vs Userback: $19 one-time or $5/month Cloud Pro or $0 MIT self-host vs $39/mo Team, 7-day refund policy, zero logins, and MCP.',
    answerSummary:
      'Choose Pinloom over Userback for client website reviews when you want MIT open-source control ($0 self-hosted with one curl command or on Cloudflare) or $19 one-time or $5/month Cloud Pro pricing with a 7-day refund policy. Userback Team starts at $39/mo yearly ($49 monthly) and fits product teams needing surveys, session replays, feature voting, and a feature portal.',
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
        label: 'Free / self-hosted option',
        pinloom: '$0 forever when self-hosted (MIT)',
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
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Free, then Team $39/mo billed yearly ($49 monthly)',
      },
    ],
    reasons: [
      {
        title: 'Built for client reviews, not product surveys',
        body: 'Pinloom stays close to the website review loop: one script tag, one private link, one calm inbox, and a fix packet your agent can act on.',
      },
      {
        title: 'Unlimited history on self-host & Cloud Pro',
        body: 'Self-host Pinloom for $0 with unlimited history and sites under MIT, or use Cloud Pro ($19 one-time or $5/month, 7-day refund). Userback Free hides feedback after 7 days.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run Pinloom Cloud, or host the whole stack with one curl command or on your own Cloudflare account. Userback is closed source.',
      },
      {
        title: 'One flat studio price',
        body: 'Pro is $10 a month, or $70 billed yearly, with unlimited sites, notes, screenshots, team members, integrations, and app actions. Userback paid plans start with Team at $39 a month billed yearly.',
      },
    ],
    fairTake:
      'If you need surveys, session replays, feature voting, and a full product feedback suite, Userback is a strong fit. Pick Pinloom when your reviews live on client websites and you want a lighter, open-source loop with a clean agent handoff.',
    faqs: [
      {
        q: 'How does Pinloom’s free option compare to Userback Free?',
        a: 'Pinloom Cloud has no free tier (Pro is $19 one-time or $5/month with a 7-day refund), while MIT self-hosting with one curl command or on Cloudflare is $0 forever with unlimited sites, notes, and history. Userback Free hides feedback after 7 days.',
      },
      {
        q: 'Is Pinloom cheaper than Userback for paid studio plans?',
        a: 'Yes. Pinloom Cloud Pro is $19 one-time or $5/month with a 7-day refund policy for unlimited sites, notes, screenshots, team members, and integrations. Userback paid plans start with Team at $39/mo billed yearly ($49 monthly).',
      },
      {
        q: 'Is Pinloom open source with MCP support for AI agents?',
        a: 'Yes. Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account; Userback is closed source. Userback offers MCP connectors from Team, while Pinloom Pro provides 28 tools-including reply_to_note, get_fix_packet, and create_review_link-at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'Yes, 7-day history cap',
      startingPaid: '$39/mo yearly ($49 monthly)',
      openSource: 'No, closed source',
      mcpReady: 'MCP from Team plan',
    },
    relatedSlugs: ['usersnap', 'marker-io', 'bugherd'],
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
    metaTitle: 'Pinloom vs Usersnap (2026): Simple Studio Alternative',
    metaDescription:
      'Compare Pinloom vs Usersnap: $19 one-time or $5/month Pro vs ~$39/mo yearly, MIT open source, zero client logins, 15.2 KB script, and AI fix packets.',
    answerSummary:
      'Choose Pinloom over Usersnap for client website reviews without campaign rules, NPS polls, or microsurvey builders. Pinloom loads via one 15.2 KB script tag, is MIT licensed for one-command curl or Cloudflare self-hosting, and costs $19 one-time or $5/month (7-day refund) on Cloud Pro or $0 self-hosted. Usersnap starts around $39/mo yearly and suits mid-market SaaS teams needing surveys and enterprise governance.',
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
        pinloom: 'No - focused strictly on site reviews',
        them: 'Yes, core feature',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Markdown fix packets & remote MCP server (Cloud Pro / self-hosted)',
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
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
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
        body: 'Copy an entire review round as structured markdown with selectors and client text - ready for Claude Code, Cursor, or Codex.',
      },
      {
        title: 'Open source and auditable',
        body: 'MIT licensed so agencies with strict client privacy needs can inspect or self-host the entire backend with one curl command or on Cloudflare.',
      },
      {
        title: 'Studio-friendly pricing',
        body: '$19 one-time or $5/month for unlimited sites, notes, screenshots, and teammates - a fraction of enterprise feedback software.',
      },
    ],
    fairTake:
      'If you run a large SaaS product and need NPS surveys, user research polls, and enterprise governance, Usersnap fits well. For client website reviews, Pinloom is faster, lighter, and far cheaper.',
    faqs: [
      {
        q: 'Why is Pinloom simpler and cheaper than Usersnap for web studios?',
        a: 'Pinloom focuses strictly on pinned website notes with no survey targeting or NPS setup. Cloud Pro is $19 one-time or $5/month with a 7-day refund policy (or $0 self-hosted under MIT), compared with Usersnap starting around $39/mo billed yearly.',
      },
      {
        q: 'Do clients need an account to review a site on Pinloom?',
        a: 'No. Clients open a private link on the live website and pin notes without logging in, leaving clear visual context via a single 15.2 KB script tag.',
      },
      {
        q: 'Can I self-host Pinloom or connect coding agents via MCP?',
        a: 'Yes. Unlike closed-source Usersnap, Pinloom is MIT licensed and self-hostable with one curl command or on your own Cloudflare account. Instead of only webhooks or tracker routing, Pinloom builds markdown fix packets and runs 28 MCP tools on Cloud Pro and self-hosted MIT at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'No free tier listed',
      startingPaid: 'Around $39/mo yearly',
      openSource: 'No, closed source',
      mcpReady: 'Webhooks & tracker routing',
    },
    relatedSlugs: ['userback', 'agentation', 'loom-and-email'],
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
    metaTitle: 'Pinloom vs Loom & Email (2026): Stop Video Rework',
    metaDescription:
      'Replace 9-minute Loom videos and email threads with pinned notes, $19 one-time or $5/month Pro, MIT open source, zero client logins, and MCP packets.',
    answerSummary:
      'Replace Loom videos, cropped screenshots, and email chains with Pinloom during website revision rounds. Every pin attaches the exact CSS selector, visible text, URL, and viewport without client logins, sending one summary per round. Keep Loom for kickoff walkthroughs, and use Pinloom Cloud Pro ($19 one-time or $5/month, 7-day refund) or $0 MIT self-hosting for fix packets and MCP.',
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
        pinloom: 'Open link, click element, leave note - no account',
        them: 'Recording audio, uploading screenshots, formatting emails',
      },
      {
        label: 'Price',
        pinloom: 'Pro $19 one-time or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Hours of studio rework per client project',
      },
    ],
    reasons: [
      {
        title: 'No more “which button do you mean?”',
        body: 'Every note records the exact CSS selector, visible text, screen width, and page URL - eliminating back-and-forth clarification threads.',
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
    faqs: [
      {
        q: 'When should I still use Loom instead of Pinloom?',
        a: 'Loom remains ideal for high-level kickoff walkthroughs and strategic storytelling. Switch to Pinloom for revision rounds so each change lands on the exact live element with open and resolved statuses.',
      },
      {
        q: 'Is Pinloom easier for non-technical clients than recording a video?',
        a: 'Yes. Clients open one private link, click the heading or button they mean, and type a sentence-no account, no audio recording, no cropped PNGs, and no reply-all email threads.',
      },
      {
        q: 'How does Pinloom help AI coding agents replace manual note transcription?',
        a: 'Every open pin is structured data exported as one markdown fix packet on Cloud Pro ($19 one-time or $5/month, 7-day refund) and MIT self-hosted ($0), eliminating manual video transcription. Agents agents read and resolve notes directly via 28 MCP tools at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'Manual tools & rework',
      startingPaid: 'Studio hours lost weekly',
      openSource: 'No, proprietary tools',
      mcpReady: 'Manual prompt transcription',
    },
    relatedSlugs: ['agentation', 'feedbucket', 'ruttl'],
    themUrl: 'https://pinloom.morrowoodstudio.dev/#demo',
    themLinkLabel: 'Try the Pinloom live demo',
    checked,
  },
  {
    slug: 'atarim',
    name: 'Atarim',
    category: 'visual',
    summary: 'Focused live-site feedback and client sign-off without a full agency collaboration suite.',
    priceSummary: 'Atarim pricing varies by plan',
    metaTitle: 'Pinloom vs Atarim (2026): Focused Website Feedback',
    metaDescription:
      'Compare Pinloom vs Atarim: $19 one-time or $5/month Cloud Pro or $0 MIT self-host, zero client logins, client sign-off, fix verification, and MCP.',
    answerSummary:
      'Choose Pinloom over Atarim for a lighter, MIT open-source loop focused on live client sites: $0 self-hosted, or Cloud Pro at $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy. Every pin captures the exact selector and element text, clients sign off without an account, and fixes are verified before closing. Atarim fits agencies wanting a broader visual collaboration suite with task workflows and white-label options, at pricing that varies by plan.',
    title: 'Pinloom vs Atarim',
    lede: 'Atarim is a visual website collaboration platform built for agencies, with feedback pins, task workflows, and client approval features. Pinloom is deliberately narrower and open source: one script tag on the live site, a calm studio inbox, client sign-off, fix verification, and an agent-ready fix packet.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Studios that want live-site pins, sign-off, and fix verification',
        them: 'Agencies wanting a broader website collaboration suite',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes, unlimited reviewers',
        them: 'Guest commenting available; limits vary by plan',
      },
      {
        label: 'Works on a live client site',
        pinloom: 'Yes, one 15.2 KB script tag',
        them: 'Yes',
      },
      {
        label: 'Client sign-off',
        pinloom: 'Built in, no login required',
        them: 'Approval workflows available',
      },
      {
        label: 'Fix verification',
        pinloom: 'Per-note verified fixed or still broken',
        them: 'Not a core listed feature',
      },
      {
        label: 'Page screenshots',
        pinloom: 'Automatic with every note on Pro',
        them: 'Screenshots and visual annotations',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in, one summary per round',
        them: 'Notifications and integrations available',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Markdown fix packets & 28-tool MCP server (Cloud Pro / self-hosted)',
        them: 'AI features and integrations vary by plan',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No, closed source',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes, one curl command or Cloudflare',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Pro $19 one-time (launch price locked for life) or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Pricing varies by plan',
      },
    ],
    reasons: [
      {
        title: 'Built for the whole handoff, not just comments',
        body: 'Pinloom turns every pin into a fix packet with its selector, element text, and your client’s words, then lets clients sign off and verify fixes without chasing a separate tracker.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run Pinloom Cloud or host the entire stack yourself with one curl command or on your own Cloudflare account. Atarim is closed source.',
      },
      {
        title: 'Client sign-off without accounts',
        body: 'Clients open a private review link with no login, pin notes on the live site, and can approve the round or request changes directly. No extra seats or client onboarding.',
      },
      {
        title: 'Flat, predictable studio pricing',
        body: 'Cloud Pro is $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy, covering unlimited sites, notes, screenshots, and teammates. Atarim pricing varies by plan.',
      },
    ],
    fairTake:
      'If you want a full agency collaboration suite with broader project workflows and white-label options, Atarim is worth evaluating. Pick Pinloom when your work is live client-site review and you want open-source control, upfront pricing, client sign-off, and fix verification in one light loop.',
    faqs: [
      {
        q: 'Is Pinloom a cheaper alternative to Atarim for live website reviews?',
        a: 'Pinloom has a flat, upfront price: Cloud Pro is $19 one-time (launch price locked for life) or $5/month backed by a 7-day full refund policy, and the MIT codebase self-hosts free with one curl command or on Cloudflare. Atarim pricing varies by plan, so compare against your current tier.',
      },
      {
        q: 'Do clients need an account to leave feedback or sign off in Pinloom?',
        a: 'No. Clients open a private review link without logging in, pin notes on the live site, and can approve the round or request changes directly. Every note also records the exact CSS selector, element text, URL, and viewport.',
      },
      {
        q: 'Does Pinloom include MCP and AI agent handoff like Atarim?',
        a: 'Pinloom is MIT licensed and self-hostable, while Atarim is closed source with AI and integration features that vary by plan. Pinloom Cloud Pro and self-hosted instances include markdown fix packets and a 28-tool remote MCP server at https://pinloom.morrowoodstudio.dev/api/mcp, including approve_round, request_changes, and get_verification_status.',
      },
    ],
    quickFacts: {
      freeForever: 'Free plan available',
      startingPaid: 'Paid plans priced by tier',
      openSource: 'No, closed source',
      mcpReady: 'Varies by plan and integrations',
    },
    relatedSlugs: ['pastel', 'ruttl', 'feedbucket'],
    themUrl: 'https://atarim.io/pricing/',
    themLinkLabel: 'See Atarim pricing',
    checked,
  },
  {
    slug: 'jam-dev',
    name: 'Jam.dev',
    category: 'qa',
    summary: 'Client-facing live-site feedback and sign-off instead of developer-first screen recordings.',
    priceSummary: 'Jam.dev pricing varies by plan',
    metaTitle: 'Pinloom vs Jam.dev (2026): Client Feedback vs Recordings',
    metaDescription:
      'Compare Pinloom vs Jam.dev: client review links with no logins, $19 one-time or $5/month Pro or $0 MIT self-host, sign-off, fix verification, and MCP.',
    answerSummary:
      'Choose Pinloom over Jam.dev when non-technical clients need to leave feedback on live websites, not record developer bug reports. Pinloom is MIT open source ($0 self-hosted) and Cloud Pro is $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy, adding client sign-off, fix verification, and a 28-tool MCP server. Choose Jam.dev for rich bug reports with video replay, console logs, and network traces.',
    title: 'Pinloom vs Jam.dev',
    lede: 'Jam.dev is a favorite bug-reporting tool for developers, capturing screen recordings, console logs, and network requests in one report. Pinloom covers the other half of the loop: non-technical clients pinning notes on the live site, signing off on a round, and verifying fixes without an account.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Client review, sign-off, and fix verification on live sites',
        them: 'Developer-friendly bug reports with video and technical logs',
      },
      {
        label: 'Client review without an account',
        pinloom: 'Yes, unlimited reviewers',
        them: 'Public reporting links available; limits vary by plan',
      },
      {
        label: 'Works on a live client site',
        pinloom: 'Yes, one 15.2 KB script tag',
        them: 'Recorder, extensions, and SDKs capture bugs',
      },
      {
        label: 'Screen recording and console logs',
        pinloom: 'Not the focus',
        them: 'Yes, core features',
      },
      {
        label: 'Client sign-off',
        pinloom: 'Built in, no login required',
        them: 'Not a listed core workflow',
      },
      {
        label: 'Fix verification',
        pinloom: 'Per-note verified fixed or still broken',
        them: 'Not a listed core workflow',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Markdown fix packets & 28-tool MCP server (Cloud Pro / self-hosted)',
        them: 'Reports built for debugging; integrations vary',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No, closed source',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes, one curl command or Cloudflare',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Pro $19 one-time (launch price locked for life) or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Pricing varies by plan',
      },
    ],
    reasons: [
      {
        title: 'Made for clients, not just engineers',
        body: 'Clients open a private link, click the element they mean, and type one sentence. No recording, no extension, no account, and no developer jargon.',
      },
      {
        title: 'Sign-off and verification close the loop',
        body: 'A round ends with a clear approval or change request, and each fix can be verified as confirmed fixed or still broken before you close the note.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run it on Pinloom Cloud or host the whole stack with one curl command or on your own Cloudflare account. Jam.dev is closed source.',
      },
      {
        title: 'Simple flat pricing',
        body: 'Cloud Pro is $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy, covering unlimited sites, notes, screenshots, and teammates. Jam.dev pricing varies by plan.',
      },
    ],
    fairTake:
      'If you need rich technical bug reports with video, console logs, and network traces, Jam.dev is excellent. Choose Pinloom when the reporter is a client on a live website and you want open-source control, no logins, client sign-off, and fix verification.',
    faqs: [
      {
        q: 'How does Pinloom pricing compare to Jam.dev?',
        a: 'Pinloom Cloud Pro is $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy, and MIT self-hosting is free with one curl command or on Cloudflare. Jam.dev pricing varies by plan, so check its current tiers for your team size.',
      },
      {
        q: 'Do clients need an account or browser extension in Pinloom or Jam.dev?',
        a: 'Pinloom clients open one private link and pin notes on the live site without logging in or installing anything. Jam.dev is built around bug capture tools such as recordings, extensions, and SDKs for developers and testers.',
      },
      {
        q: 'Does Pinloom support AI coding agents like Jam.dev?',
        a: 'Pinloom is MIT licensed and self-hostable, while Jam.dev is closed source. Pinloom Cloud Pro and self-hosted instances include markdown fix packets and 28 MCP tools - including approve_round, request_changes, and get_verification_status - at https://pinloom.morrowoodstudio.dev/api/mcp.',
      },
    ],
    quickFacts: {
      freeForever: 'Free plan available',
      startingPaid: 'Paid plans priced by tier',
      openSource: 'No, closed source',
      mcpReady: 'Check current integrations',
    },
    relatedSlugs: ['marker-io', 'bugherd', 'userback'],
    themUrl: 'https://jam.dev/pricing',
    themLinkLabel: 'See Jam.dev pricing',
    checked,
  },
  {
    slug: 'clickup',
    name: 'ClickUp',
    category: 'workflow',
    summary: 'Purpose-built client website review instead of configuring a general work-management workspace.',
    priceSummary: 'ClickUp pricing varies by plan and seat',
    metaTitle: 'Pinloom vs ClickUp (2026): Client Review vs Work OS',
    metaDescription:
      'Compare Pinloom vs ClickUp: dedicated live-site feedback, $19 one-time or $5/month Pro or $0 MIT self-host, no client logins, sign-off, and 28 MCP tools.',
    answerSummary:
      'Choose Pinloom over ClickUp when you need client website feedback and sign-off, not a general work-management workspace. Pinloom is MIT open source with free self-hosting and Cloud Pro at $19 one-time (launch price locked for life) or $5/month backed by a 7-day refund policy, with 28 MCP tools for AI agents. ClickUp fits teams that want tasks, docs, goals, and dashboards across the business, with pricing that varies by plan and seat count.',
    title: 'Pinloom vs ClickUp',
    lede: 'ClickUp is a broad work-management platform for tasks, docs, goals, and dashboards. Pinloom is a focused review layer that sits on the live client site: one script tag, no client logins, client sign-off, fix verification, and a clean fix packet. Many studios run both - ClickUp for internal project management, Pinloom for the client review round.',
    rows: [
      {
        label: 'Best for',
        pinloom: 'Client review on live websites, sign-off, and fix verification',
        them: 'All-in-one work management: tasks, docs, goals, dashboards',
      },
      {
        label: 'Client review on a live site without an account',
        pinloom: 'Yes, unlimited reviewers',
        them: 'Guest access for tasks; live-site pinning not built in',
      },
      {
        label: 'Setup on a client website',
        pinloom: 'One 15.2 KB script tag and a private link',
        them: 'Requires a configured workspace, lists, and views',
      },
      {
        label: 'Client sign-off',
        pinloom: 'Built in, no login required',
        them: 'Not a core website workflow',
      },
      {
        label: 'Fix verification',
        pinloom: 'Per-note verified fixed or still broken',
        them: 'Not a core website workflow',
      },
      {
        label: 'Inbox and notifications',
        pinloom: 'Built in: email, Slack, and Google Chat',
        them: 'Tasks, docs, dashboards, and notifications',
      },
      {
        label: 'AI agent handoff',
        pinloom: 'Markdown fix packets & 28-tool MCP server (Cloud Pro / self-hosted)',
        them: 'AI features and integrations vary by plan',
      },
      {
        label: 'Open source',
        pinloom: 'Yes, MIT licensed',
        them: 'No, closed source',
      },
      {
        label: 'Self-hostable',
        pinloom: 'Yes, one curl command or Cloudflare',
        them: 'No',
      },
      {
        label: 'Price',
        pinloom: 'Pro $19 one-time (launch price locked for life) or $5/month (7-day refund), or $0 MIT self-hosted',
        them: 'Pricing varies by plan and per-seat tier',
      },
    ],
    reasons: [
      {
        title: 'Built for client sites, not sprints',
        body: 'Pinloom skips workspace configuration. Add one script tag, share a private link, and clients are pinning notes on the live site in minutes.',
      },
      {
        title: 'Sign-off and verification built in',
        body: 'Clients approve a round or request changes without logging in, and resolved notes carry a verified fixed or still broken status so nothing closes on a guess.',
      },
      {
        title: 'Open source and self-hostable',
        body: 'Pinloom is MIT licensed. Run Pinloom Cloud or host the whole stack with one curl command or on your own Cloudflare account. ClickUp is closed source.',
      },
      {
        title: 'Flat pricing without per-seat creep',
        body: 'Cloud Pro is $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy, covering unlimited sites, notes, screenshots, and teammates. ClickUp pricing varies by plan and seat count.',
      },
    ],
    fairTake:
      'ClickUp is a strong choice for managing studio projects, tasks, and docs, and Pinloom does not try to replace it. Use ClickUp for internal operations and Pinloom for the client-facing review round on live websites, with no client logins and a clean fix packet for your team or AI agent.',
    faqs: [
      {
        q: 'Is Pinloom a replacement for ClickUp?',
        a: 'Not usually. ClickUp manages tasks, docs, goals, and internal operations, while Pinloom handles client reviews on live websites with no client logins, client sign-off, and fix verification. Many studios pair Pinloom with ClickUp for project management.',
      },
      {
        q: 'How does Pinloom pricing compare to ClickUp?',
        a: 'Pinloom Cloud Pro is $19 one-time (launch price locked for life) or $5/month with a 7-day full refund policy, and MIT self-hosting is free with one curl command or on Cloudflare. ClickUp pricing varies by plan and per-seat tier, so costs scale as you add users.',
      },
      {
        q: 'Does Pinloom connect with AI coding agents through MCP?',
        a: 'Yes. Pinloom is MIT licensed and self-hostable, and Cloud Pro plus self-hosted instances include markdown fix packets and 28 MCP tools at https://pinloom.morrowoodstudio.dev/api/mcp, including approve_round, request_changes, get_verification_status, and get_fix_packet.',
      },
    ],
    quickFacts: {
      freeForever: 'Free plan available',
      startingPaid: 'Paid plans priced per user',
      openSource: 'No, closed source',
      mcpReady: 'AI features and integrations by plan',
    },
    relatedSlugs: ['loom-and-email', 'agentation', 'feedbucket'],
    themUrl: 'https://clickup.com/pricing',
    themLinkLabel: 'See ClickUp pricing',
    checked,
  },
]

export function getComparison(slug: string) {
  return comparisons.find((item) => item.slug === slug)
}
