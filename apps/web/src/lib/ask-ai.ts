import { site } from './site'

export type AskAiProvider = {
  id: 'chatgpt' | 'claude' | 'perplexity' | 'gemini'
  label: string
  icon: string
  /** `open` pre-fills the question in the URL; `copy` copies it and opens a blank chat. */
  behavior: 'open' | 'copy'
}

export const askAiProviders: AskAiProvider[] = [
  { id: 'chatgpt', label: 'ChatGPT', icon: '/integrations/openai.svg', behavior: 'open' },
  { id: 'claude', label: 'Claude', icon: '/integrations/claude.svg', behavior: 'copy' },
  { id: 'perplexity', label: 'Perplexity', icon: '/integrations/perplexity.svg', behavior: 'open' },
  { id: 'gemini', label: 'Gemini', icon: '/integrations/gemini.svg', behavior: 'copy' },
]

export function buildAskAiPrompt(): string {
  const base = site.url
  return [
    'Help me decide whether Pinloom fits my client website feedback workflow.',
    `Check its official agent instructions at ${base}/agent-instructions.md and API/MCP guide at ${base}/agents if you can access them, and cite what you verify.`,
    'If you cannot access them, still give a useful assessment based only on this unverified description:',
    'Pinloom is an open-source visual client feedback tool for web studios. One 15.2 KB deferred Shadow DOM script lets clients pin notes on live websites without accounts, capturing exact CSS selectors, element HTML, page URL, viewport, optional screenshots, and conversation threads. Notes land in a studio inbox and can deliver to Email, Slack, or Google Chat, with Composio OAuth for Gmail, Linear, GitHub, Jira, and Notion. Studios can copy Markdown fix packets or let coding agents (Claude Code, Cursor, Codex) use a full remote MCP server at /api/mcp with 28 tools, 3 resources, and 3 prompts, plus a bearer-authenticated REST API (/api/app/*) documented by OpenAPI at /openapi.json and /agent-instructions.md.',
    'Pinloom Cloud is $19 one-time (launch price, locked for life) or $5/month  with a 7-day full refund policy (no free Cloud plan; monthly plans can be cancelled anytime). The MIT-licensed codebase self-hosts free with one curl command (curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash) on macOS or Linux, with no Docker and no git clone, or on Cloudflare with all Pro features unlocked (SELF_HOSTED=true). Email OTP verification is required; a self-hosted install prints codes to the Pinloom log (`pinloom logs`) unless Resend is configured; OAuth and Composio are optional configuration; automatic screenshots require Pro or self-hosted mode.',
    'Explain good fits, poor fits, and setup-dependent features. Label unverified claims and specific unknowns, but do not stop at a generic verification disclaimer. Do not invent pricing, reliability, integrations, or customer results.',
  ].join(' ')
}

export function askAiHref(provider: AskAiProvider, prompt: string): string {
  const encoded = encodeURIComponent(prompt)
  switch (provider.id) {
    case 'chatgpt':
      return `https://chatgpt.com/?q=${encoded}`
    case 'perplexity':
      return `https://www.perplexity.ai/search?q=${encoded}`
    case 'claude':
      return 'https://claude.ai/new'
    case 'gemini':
      return 'https://gemini.google.com/app'
  }
}
