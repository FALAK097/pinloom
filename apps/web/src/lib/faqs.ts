export type FaqItem = { q: string; a: string }

export const HOME_FAQS: FaqItem[] = [
  {
    q: 'Do my clients need an account?',
    a: 'No. Send a private review link and clients open it, point at any element, type a note, and leave their name once. Unlimited client reviewers are included on every plan with zero logins or browser extensions.',
  },
  {
    q: 'Will it work on my client’s site?',
    a: 'Yes, if it renders HTML. WordPress, Webflow, Shopify, Squarespace, Next.js, Astro, and plain HTML all work with one deferred 15.2 KB gzipped Shadow DOM widget. It stays isolated from site styles and hidden from normal visitors.',
  },
  {
    q: 'How do notes reach my studio?',
    a: 'Notes land in your Pinloom inbox with the exact CSS selector, page URL, viewport, and browser attached. You can also deliver one tidy summary per review round to email, Slack, or Google Chat, or connect tools like Linear, GitHub, Jira, Notion, and Gmail via Composio on Pro.',
  },
  {
    q: 'How does the fix packet work?',
    a: 'Pinloom converts every open note into a structured Markdown fix packet with the CSS selector, element text, page URL, viewport, status, and your client’s words. Paste it into Claude Code, Cursor, Codex, or any coding agent on Free or Pro.',
  },
  {
    q: 'What does the free plan include?',
    a: 'Free includes 1 active site, 20 notes a month, 1 integration, unlimited client reviewers, and Markdown fix packets with no credit card required. Pro is $10 a month, or $70 a year, with unlimited sites, notes, screenshots, team members, Composio integrations, and remote MCP access.',
  },
  {
    q: 'Is Pinloom open source?',
    a: 'Yes, under the MIT License. Use Pinloom Cloud for managed hosting, or self-host the entire app, 15.2 KB gzipped widget, and remote MCP server on your own Cloudflare account.',
  },
  {
    q: 'How is Pinloom different from Pastel, BugHerd, or Marker.io?',
    a: 'Pinloom is MIT open source and self-hostable on Cloudflare, with flat $10/mo ($70/yr) Pro pricing for unlimited sites and teammates instead of per-seat agency tiers. It also keeps a free forever plan with no 7-day commenting cap, plus native Markdown fix packets and a remote MCP server for AI coding agents.',
  },
  {
    q: 'Can Claude Code, Cursor, or Codex fix client feedback automatically?',
    a: 'Yes. On Pro, connect Claude Code, Cursor, or Codex to Pinloom’s remote Streamable HTTP MCP server at https://pinloom.morrowoodstudio.dev/api/mcp with a scoped token. Agents use list_projects, list_notes, get_fix_packet, reply_to_note, and resolve_note to inspect feedback, reply on the review link, and resolve items—and Markdown fix packets are free on every plan.',
  },
]

export const AGENT_FAQS: FaqItem[] = [
  {
    q: 'Do clients need an account or AI tool?',
    a: 'No. Clients open one private review link, click an element, and leave a note in plain language. All agent workflows stay strictly inside your studio.',
  },
  {
    q: 'Which coding agents work with Pinloom?',
    a: 'Any agent that accepts Markdown or Streamable HTTP MCP: Claude Code, Cursor, Codex, and custom MCP clients connected to https://pinloom.morrowoodstudio.dev/api/mcp. You can also copy the Markdown fix packet into any chat.',
  },
  {
    q: 'How does authentication work for MCP?',
    a: 'Generate a scoped API token in Settings → Agent access and pass it as a Bearer token to https://pinloom.morrowoodstudio.dev/api/mcp. Tokens belong to a single workspace, are stored hashed, and can be revoked anytime.',
  },
  {
    q: 'Can I try fix packets on the Free plan?',
    a: 'Yes. Structured Markdown fix packets are included on Free forever. Remote MCP access using list_projects, list_notes, get_fix_packet, reply_to_note, and resolve_note is included on Pro ($10/mo or $70/yr).',
  },
  {
    q: 'Does my agent deploy or resolve notes without me?',
    a: 'Only when you ask it to. You decide when to pull open notes with list_notes, review the diff, answer clients via reply_to_note, and call resolve_note once shipped.',
  },
  {
    q: 'Can I self-host the MCP server too?',
    a: 'Yes. The entire Pinloom app and remote Streamable HTTP MCP endpoint (/api/mcp) are MIT open source and deploy directly to your own Cloudflare account.',
  },
]

export const COMPARE_INDEX_FAQS: FaqItem[] = [
  {
    q: 'What is the best free alternative to Pastel or BugHerd?',
    a: 'Pinloom offers a free forever plan with 1 active site, 20 notes a month, 1 integration, unlimited client reviewers, and Markdown fix packets—without a 7-day commenting window or credit card requirement. For unlimited sites, Pro is a flat $10 a month ($70 a year).',
  },
  {
    q: 'How does flat-rate studio pricing compare to per-seat agency tools?',
    a: 'Per-seat visual feedback tools increase your monthly bill every time you add a designer, developer, or project manager. Pinloom Pro charges a flat $10 a month, or $70 a year, covering unlimited sites, notes, screenshots, and teammates so growing studios keep predictable costs.',
  },
  {
    q: 'Are there open-source, self-hostable visual website feedback tools?',
    a: 'Yes. Pinloom is MIT open source and runs on Cloudflare Workers, D1, and R2, including its 15.2 KB gzipped Shadow DOM widget and remote MCP server. You can run Pinloom Cloud for convenience or self-host the full codebase on your own Cloudflare account.',
  },
  {
    q: 'Which website feedback tools support MCP for AI coding agents?',
    a: 'Several tools now offer AI agent or MCP workflows, including Pastel, Marker.io, BugHerd, Feedbucket, Userback, Agentation, and Pinloom. Pinloom stands out for combining a remote Streamable HTTP MCP server at https://pinloom.morrowoodstudio.dev/api/mcp with free Markdown fix packets on every plan, flat $10/mo Pro pricing, and MIT open-source code.',
  },
]
