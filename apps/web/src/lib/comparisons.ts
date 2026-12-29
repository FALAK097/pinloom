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

export const comparisons: Array<Comparison> = [
  {
    slug: 'pastel',
    name: 'Pastel',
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
        label: 'Fix packet for AI agents',
        pinloom: 'Yes, copy as markdown',
        them: 'Agent support plus CLI',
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
        pinloom: 'Free, then Studio $19/mo or $15/mo billed yearly',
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
        body: 'Studio is $19 a month, or $15 a month billed yearly, with unlimited notes and five active sites. Pastel Pro is $35 a month, or $29 billed yearly, for two users and three canvases.',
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
        pinloom: 'Through Composio on Agency',
        them: 'Yes, built in',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Yes, plus more channels',
      },
      {
        label: 'Website monitoring and audits',
        pinloom: 'No',
        them: 'Yes',
      },
      {
        label: 'Fix packet for AI agents',
        pinloom: 'Yes, copy as markdown',
        them: 'MCP server',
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
        pinloom: 'Free, then Studio $19/mo or $15/mo billed yearly',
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
        body: 'Start free. Studio is $19 a month, or $15 billed yearly, with unlimited notes. Client reviewers never need a paid seat.',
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
        label: 'Session replays and console logs',
        pinloom: 'Not included',
        them: 'Yes',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Yes, plus more channels',
      },
      {
        label: 'Fix packet for AI agents',
        pinloom: 'Yes, copy as markdown',
        them: 'MCP',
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
        pinloom: 'Free, then Studio $19/mo or $15/mo billed yearly',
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
        body: 'Studio is $19 a month, or $15 billed yearly. Agency is $49, or $41 billed yearly. Client reviewers are always free.',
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
    slug: 'agentation',
    name: 'Agentation',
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
        pinloom: 'Copy a fix packet, plus Composio connections on Agency',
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
        pinloom: 'Free, then Studio $19/mo or $15/mo billed yearly',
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
        pinloom: 'Not included',
        them: 'Yes, both',
      },
      {
        label: 'Email, Slack, and Google Chat',
        pinloom: 'Built in',
        them: 'Slack, email, and integrations',
      },
      {
        label: 'Fix packet for AI agents',
        pinloom: 'Yes, copy as markdown',
        them: 'MCP connector',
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
        pinloom: 'Free, then Studio $19/mo or $15/mo billed yearly',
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
        body: 'Studio is $19 a month, or $15 billed yearly. Agency is $49, or $41 billed yearly, with Composio app connections and Gmail delivery.',
      },
    ],
    fairTake:
      'If screenshot and video capture plus deep project management sync matter most, Feedbucket is worth a look. If you want a light, open review loop with a free plan and a clean agent handoff, start with Pinloom.',
    themUrl: 'https://feedbucket.app/pricing',
    themLinkLabel: 'See Feedbucket pricing',
    checked,
  },
]

export function getComparison(slug: string) {
  return comparisons.find((item) => item.slug === slug)
}
