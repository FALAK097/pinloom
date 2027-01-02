export type BlogSection = {
  heading: string
  paragraphs?: string[]
  bullets?: string[]
}

export type BlogPost = {
  slug: string
  title: string
  description: string
  published: string
  readingTime: string
  sections: BlogSection[]
}

export const blogPosts: BlogPost[] = [
  {
    slug: 'client-feedback-guide',
    title: 'Complete guide to getting client feedback on a website',
    description:
      'A practical workflow for collecting clear, actionable website feedback from clients without screenshots, email threads, or lost context.',
    published: '2027-01-02',
    readingTime: '6 min read',
    sections: [
      {
        heading: 'Why website feedback gets messy',
        paragraphs: [
          'Most client feedback arrives as a mix of screenshots, timestamped emails, and messages like "move that button a bit left". By the time a studio turns those into tasks, the page, viewport, and element context are often gone.',
          'A good feedback process keeps the note attached to the exact element on the live page, and keeps the conversation with the note so the designer, developer, and client share one source of truth.',
        ],
      },
      {
        heading: '1. Share one private review link per client or round',
        paragraphs: [
          'Clients should not need an account or a browser extension. Send a private link that opens the live site with the pin tool enabled. Label the link so you know which client or round it belongs to.',
        ],
        bullets: [
          'Name the link after the client or page set, for example Homepage round 1.',
          'Set an expiry date when the review window is short.',
          'Revoke the link when the round is done.',
        ],
      },
      {
        heading: '2. Ask for notes on the page, not in email',
        paragraphs: [
          'When a client clicks an element and leaves a note, Pinloom captures the CSS selector, element text, page URL, viewport, and optional screenshot. That means a developer can find the exact element without guessing.',
        ],
        bullets: [
          'Use note types: Bug, Change, Copy, and Question.',
          'Ask clients to describe the outcome they want, not the implementation.',
          'Use the same link for follow-up notes in the same round.',
        ],
      },
      {
        heading: '3. Close the loop with replies and verification',
        paragraphs: [
          'Reply on the note when scope is unclear. When the fix ships, mark the note resolved. Clients can then confirm "Looks fixed" or report "Still broken", and the studio sees confirmed and still-broken counts in the inbox and project.',
          'When the round looks right, the client can approve it or request changes from the private status page. The sign-off receipt records who approved, when, the target URL, and how many notes were open or resolved.',
        ],
      },
      {
        heading: '4. Hand a fix packet to a developer or AI agent',
        paragraphs: [
          'Every open note can be copied as a structured Markdown fix packet, or read through the Pinloom MCP server by Claude Code, Cursor, or Codex. The packet includes the selector, element, page, viewport, note, and conversation.',
        ],
      },
    ],
  },
  {
    slug: 'website-qa-checklist',
    title: 'Website QA checklist for studios (with interactive tool)',
    description:
      'The pre-launch website QA checklist Pinloom studios use: links, copy, responsive layout, forms, accessibility, performance, and feedback handoff.',
    published: '2027-01-02',
    readingTime: '5 min read',
    sections: [
      {
        heading: 'Content and links',
        bullets: [
          'No lorem ipsum, placeholder names, or test prices.',
          'Every navigation, footer, and CTA link goes to the intended page.',
          'Meta titles and descriptions are filled in on key pages.',
          'Open Graph image and favicon load correctly when sharing a link.',
        ],
      },
      {
        heading: 'Layout and responsiveness',
        bullets: [
          'Check at 1440px, 1024px, 768px, and 390px widths.',
          'No horizontal scrolling, overlapping text, or clipped buttons.',
          'Images keep their aspect ratio and have useful alt text.',
          'Long headlines and unbreakable URLs wrap instead of breaking the layout.',
        ],
      },
      {
        heading: 'Forms and functionality',
        bullets: [
          'Submit every form and confirm the success and error states.',
          'Required fields, validation messages, and email delivery work.',
          'Buttons have a visible focus state and disabled states behave correctly.',
          'Analytics and conversion events fire once, not twice.',
        ],
      },
      {
        heading: 'Accessibility and performance',
        bullets: [
          'Keyboard navigation reaches every interactive control in order.',
          'Text and background contrast meets WCAG AA.',
          'Images are compressed and lazy-loaded below the fold.',
          'Test on a real phone as well as a desktop browser.',
        ],
      },
      {
        heading: 'Client feedback handoff',
        paragraphs: [
          'Run an interactive checklist before sending the review link, then collect remaining issues as pinned client notes. Use the same review link for sign-off so nothing gets lost in chat.',
        ],
      },
    ],
  },
  {
    slug: 'bugherd-alternative',
    title: 'Open-source BugHerd alternative: Pinloom vs BugHerd',
    description:
      'Compare Pinloom and BugHerd on pricing, self-hosting, AI agent access, client sign-off, and feedback workflow for web studios.',
    published: '2027-01-02',
    readingTime: '5 min read',
    sections: [
      {
        heading: 'The short version',
        paragraphs: [
          'BugHerd is a mature visual feedback tool with a per-seat style agency model. Pinloom is MIT open source, self-hostable for free, and offers Pinloom Cloud Pro at $19 one-time or $5/month with a 7-day full refund policy.',
          'Both let clients pin notes to elements on a website without a technical setup. Pinloom focuses on client review links, sign-off receipts, fix verification, Markdown fix packets, and a remote MCP server for AI coding agents.',
        ],
      },
      {
        heading: 'Where Pinloom is different',
        bullets: [
          'Open-source core under MIT with a curl installer and no Docker requirement.',
          'One-time Cloud price of $19 with no renewals; self-hosting is free forever.',
          'Client sign-off with stored receipts and per-note fix verification.',
          'Remote MCP server and bearer-authenticated REST API for Claude Code, Cursor, and Codex.',
          'No client accounts, no browser extension, no seat fees for client reviewers.',
        ],
      },
      {
        heading: 'When BugHerd may still fit',
        paragraphs: [
          'If your team needs a long-established enterprise workflow, deep custom reporting, or legacy integrations that you already depend on, BugHerd may be the safer choice. Pinloom is deliberately focused on visual website feedback and sign-off for web studios.',
        ],
      },
      {
        heading: 'Moving issues across',
        paragraphs: [
          'Export your BugHerd tasks as CSV, then import them into Pinloom from the Import & export page. Pinloom preserves optional selectors, page URLs, and timestamps, and you can export your entire Pinloom workspace as JSON at any time.',
        ],
      },
    ],
  },
]

export function getBlogPost(slug: string): BlogPost | null {
  return blogPosts.find((post) => post.slug === slug) ?? null
}
