export type FaqItem = { q: string; a: string }

export const HOME_FAQS: FaqItem[] = [
  {
    q: 'Do my clients need an account?',
    a: 'No. Send a private review link and clients open it, point at any element, type a note, and leave their name once. Unlimited client reviewers are included with zero logins or browser extensions.',
  },
  {
    q: 'Will it work on my client’s site?',
    a: 'Yes, if it renders HTML. WordPress, Webflow, Shopify, Squarespace, Next.js, Astro, and plain HTML all work with one deferred 15.2 KB gzipped Shadow DOM widget. It stays isolated from site styles and hidden from normal visitors.',
  },
  {
    q: 'How do notes reach my studio?',
    a: 'Notes land in your Pinloom inbox with the exact CSS selector, page URL, viewport, and browser attached. You can also deliver one tidy summary per review round to email, Slack, or Google Chat, or connect tools like Linear, GitHub, Jira, Notion, and Gmail via Composio.',
  },
  {
    q: 'How does the fix packet work?',
    a: 'Pinloom converts every open note into a structured Markdown fix packet with the CSS selector, element text, page URL, viewport, status, and your client’s words. Paste it into Claude Code, Cursor, Codex, or connect directly over remote MCP.',
  },
  {
    q: 'How do pricing, refunds, and free self-hosting work?',
    a: 'Pinloom Cloud has no free tier. Pro is a flat $10/month (or $70/year, saving $50) with unlimited sites, notes, screenshots, team members, Composio apps, badge removal, and remote MCP access. Enterprise offers custom SLAs and dedicated deployments. Every Cloud payment is covered by a 7-day full refund policy via Dodo Payments. Want it free? Self-host our MIT codebase with one curl command or on your own Cloudflare account with every Pro feature unlocked.',
  },
  {
    q: 'Is Pinloom open source?',
    a: 'Yes, under the MIT License. Use managed Pinloom Cloud for convenience, or self-host the entire app, 15.2 KB gzipped widget, email OTP auth, and remote MCP server with one curl command or on your own Cloudflare account for $0.',
  },
  {
    q: 'How is Pinloom different from Pastel, BugHerd, or Marker.io?',
    a: 'Pinloom is MIT open source and self-hostable for $0 with one curl command or on Cloudflare, with flat $10/mo ($70/yr) Cloud Pro pricing (and a 7-day refund policy) instead of per-seat agency tiers — plus native Markdown fix packets and a full-product remote MCP server for AI coding agents.',
  },
  {
    q: 'Can Claude Code, Cursor, or Codex fix client feedback automatically?',
    a: 'Yes. Connect Claude Code, Cursor, or Codex to Pinloom’s remote Streamable HTTP MCP server at https://pinloom.morrowoodstudio.dev/api/mcp with a scoped token. Agents get 23 tools, 3 resources, and 3 prompts covering projects, review links, notes, fix packets, deliveries, and team — and the same bearer token unlocks the full REST API under /api/app/*. Discovery: /agent-instructions.md, /openapi.json, /api/agent.',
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
    a: 'Generate a scoped API token in Settings → Agent access and pass it as a Bearer token to https://pinloom.morrowoodstudio.dev/api/mcp — or to any REST route under /api/app/*. Tokens belong to a single workspace, are stored hashed, and can be revoked anytime.',
  },
  {
    q: 'How is MCP access priced?',
    a: 'Both Markdown fix packets and the 23-tool remote MCP server are included on Pinloom Cloud Pro ($10/mo or $70/yr with a 7-day full refund policy) and unlocked for $0 on MIT self-hosted deployments.',
  },
  {
    q: 'Does my agent deploy or resolve notes without me?',
    a: 'Only when you ask it to. You decide when to pull open notes with list_notes, review the diff, answer clients via reply_to_note, and call resolve_note once shipped.',
  },
  {
    q: 'Can I self-host the MCP server too?',
    a: 'Yes. Run the entire Pinloom app, remote Streamable HTTP MCP endpoint (/api/mcp), and bearer-authenticated REST API with one curl command (`curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash`) or deploy to your own Cloudflare account — MIT open source with zero billing limits.',
  },
]

export const COMPARE_INDEX_FAQS: FaqItem[] = [
  {
    q: 'What is the best open-source alternative to Pastel or BugHerd?',
    a: 'Pinloom is MIT open source and self-hostable with one curl command or on your own Cloudflare account (Cloudflare Workers, D1, R2, KV) for $0 with every Pro feature unlocked. Managed Pinloom Cloud Pro is a flat $10/month ($70/year) backed by a 7-day full refund policy, with unlimited sites, notes, screenshots, and teammates.',
  },
  {
    q: 'How does flat-rate studio pricing compare to per-seat agency tools?',
    a: 'Per-seat visual feedback tools increase your monthly bill every time you add a designer, developer, or project manager. Pinloom Cloud Pro charges a flat $10/month, or $70/year, covering unlimited sites, notes, screenshots, and teammates so growing studios keep predictable costs.',
  },
  {
    q: 'Does Pinloom offer a refund policy on paid plans?',
    a: 'Yes. Every Pinloom Cloud payment (monthly or annual) is backed by a 7-day full refund policy from the date of payment, processed through Dodo Payments (our merchant of record).',
  },
  {
    q: 'Which website feedback tools support MCP for AI coding agents?',
    a: 'Several tools now offer AI agent or MCP workflows, including Pastel, Marker.io, BugHerd, Feedbucket, Userback, Agentation, and Pinloom. Pinloom stands out for combining a remote Streamable HTTP MCP server at https://pinloom.morrowoodstudio.dev/api/mcp with Markdown fix packets, flat $10/mo Cloud Pro pricing, and free MIT self-hosting.',
  },
]
