export type EmailContent = {
  subject: string
  html: string
  text: string
}

const BRAND_PRIMARY = '#E54D2E'
const BRAND_INK = '#141312'
const BRAND_INK_2 = '#2E2B28'
const BRAND_MUTED = '#504B46'
const BRAND_BG = '#FAF8F6'
const BRAND_SURFACE = '#F5F2EF'
const BRAND_BORDER = '#E5E2DF'
const STUDIO_EMAIL = 'hello@morrowoodstudio.dev'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function safeGreeting(name?: string | null): string {
  const trimmed = (name ?? '').trim()
  if (!trimmed) return 'Hi,'
  const first = trimmed.split(/\s+/)[0] || trimmed
  return `Hi ${first},`
}

function shortDate(timestamp: number): string {
  try {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return 'soon'
  }
}

function renderButton(label: string, href: string): string {
  const url = escapeHtml(href)
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0 6px;">
    <tr>
      <td style="border-radius:10px;background:${BRAND_PRIMARY};">
        <a href="${url}" style="display:inline-block;padding:12px 22px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;line-height:1.2;color:#FFFFFF;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
      </td>
    </tr>
  </table>`
}

function renderOtpBox(code: string, caption?: string): string {
  return `<div style="margin:20px 0;padding:20px 16px;border-radius:12px;background:${BRAND_SURFACE};border:1px solid ${BRAND_BORDER};text-align:center;">
    <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:0.28em;color:${BRAND_INK};padding-left:0.28em;">${escapeHtml(code)}</div>
    ${caption ? `<div style="margin-top:8px;font-size:12px;color:${BRAND_MUTED};">${escapeHtml(caption)}</div>` : ''}
  </div>`
}

function renderCallout(title: string, body: string): string {
  return `<div style="margin:18px 0;padding:14px 16px;border-radius:10px;background:${BRAND_SURFACE};border-left:3px solid ${BRAND_PRIMARY};font-size:13px;line-height:1.55;color:${BRAND_INK_2};">
    <strong style="color:${BRAND_INK};">${escapeHtml(title)}</strong><br />
    ${body}
  </div>`
}

function renderLayout(options: {
  preheader: string
  eyebrow?: string
  heading: string
  bodyHtml: string
  footerNote?: string
  unsubscribeUrl?: string
}): string {
  const preheader = escapeHtml(options.preheader)
  const eyebrow = escapeHtml(options.eyebrow ?? 'Pinloom')
  const heading = escapeHtml(options.heading)
  const footerNote = options.footerNote
    ? `<p style="margin:0 0 8px;font-size:12px;line-height:1.5;color:${BRAND_MUTED};">${escapeHtml(options.footerNote)}</p>`
    : ''
  const unsub = options.unsubscribeUrl
    ? ` &nbsp;&middot;&nbsp; <a href="${escapeHtml(options.unsubscribeUrl)}" style="color:${BRAND_MUTED};text-decoration:underline;">Unsubscribe</a>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND_BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${BRAND_INK};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND_BG};padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:#FFFFFF;border:1px solid ${BRAND_BORDER};border-radius:16px;overflow:hidden;">
          <tr>
            <td style="padding:20px 28px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="width:26px;height:26px;border-radius:7px;background:${BRAND_PRIMARY};text-align:center;vertical-align:middle;font-size:14px;font-weight:800;color:#FFFFFF;">P</td>
                  <td style="padding-left:9px;font-size:16px;font-weight:700;letter-spacing:-0.02em;color:${BRAND_INK};">pinloom</td>
                  <td style="padding-left:10px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND_MUTED};">&middot;&nbsp;${eyebrow}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 28px 28px;font-size:15px;line-height:1.6;color:${BRAND_INK_2};">
              <h1 style="margin:0 0 14px;font-size:23px;font-weight:700;line-height:1.25;letter-spacing:-0.02em;color:${BRAND_INK};">${heading}</h1>
              ${options.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:18px 28px;background:${BRAND_SURFACE};border-top:1px solid ${BRAND_BORDER};font-size:12px;line-height:1.55;color:${BRAND_MUTED};">
              ${footerNote}
              <p style="margin:0;">Pinloom by <a href="https://morrowoodstudio.dev" style="color:${BRAND_MUTED};text-decoration:underline;">Morrowood Studio</a> &middot; <a href="mailto:${STUDIO_EMAIL}" style="color:${BRAND_MUTED};text-decoration:underline;">${STUDIO_EMAIL}</a>${unsub}</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`
}

// ---------------------------------------------------------------------------
// 1. Auth & Security Emails
// ---------------------------------------------------------------------------

export function otpVerificationEmail(input: {
  name?: string | null
  code: string
  expiresMinutes: number
}): EmailContent {
  const subject = `${input.code} is your Pinloom verification code`
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'Welcome to Pinloom! Enter this 6-digit code to verify your email address:',
    '',
    `    ${input.code}`,
    '',
    `This code expires in ${input.expiresMinutes} minutes.`,
    '',
    'If you did not create a Pinloom account, you can safely ignore this email.',
    '',
    `— The Pinloom team (${STUDIO_EMAIL})`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your Pinloom verification code is ${input.code}.`,
    eyebrow: 'Verify email',
    heading: 'Verify your email address',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 8px;">Enter the 6-digit code below to verify your email and finish setting up your Pinloom workspace.</p>
      ${renderOtpBox(input.code, `Expires in ${input.expiresMinutes} minutes`)}
      <p style="margin:14px 0 0;font-size:13px;color:${BRAND_MUTED};">If you didn't request this code, you can safely ignore this email. No account will be activated without it.</p>
    `,
    footerNote: 'This is a transactional security email for your Pinloom account.',
  })

  return { subject, html, text }
}

export function loginOtpEmail(input: {
  name?: string | null
  code: string
  expiresMinutes: number
}): EmailContent {
  const subject = `${input.code} is your Pinloom sign-in code`
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'Use this one-time 6-digit code to sign in to your Pinloom account:',
    '',
    `    ${input.code}`,
    '',
    `This code expires in ${input.expiresMinutes} minutes and can only be used once.`,
    '',
    'If you did not try to sign in, you can safely ignore this email.',
    '',
    `— The Pinloom team (${STUDIO_EMAIL})`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your one-time sign-in code is ${input.code}.`,
    eyebrow: 'Sign in',
    heading: 'Your one-time sign-in code',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 8px;">Enter this code on the Pinloom sign-in page to access your workspace without a password.</p>
      ${renderOtpBox(input.code, `Expires in ${input.expiresMinutes} minutes · Single use`)}
      <p style="margin:14px 0 0;font-size:13px;color:${BRAND_MUTED};">Didn't request this? Someone may have mistyped your email. Your account remains safe.</p>
    `,
    footerNote: 'This is a transactional security email for your Pinloom account.',
  })

  return { subject, html, text }
}

export function passwordResetEmail(input: {
  name?: string | null
  code: string
  resetUrl: string
  expiresMinutes: number
}): EmailContent {
  const subject = `Reset your Pinloom password (code ${input.code})`
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'We received a request to reset your Pinloom password.',
    '',
    `Verification code: ${input.code}`,
    `Or open this link directly: ${input.resetUrl}`,
    '',
    `This code expires in ${input.expiresMinutes} minutes.`,
    '',
    'If you did not request a password reset, you can safely ignore this email — your password has not changed.',
  ].join('\n')

  const html = renderLayout({
    preheader: `Use code ${input.code} to reset your Pinloom password.`,
    eyebrow: 'Password reset',
    heading: 'Reset your password',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 8px;">Use the 6-digit verification code below — or click the button — to choose a new password for your Pinloom account.</p>
      ${renderOtpBox(input.code, `Expires in ${input.expiresMinutes} minutes`)}
      ${renderButton('Reset password', input.resetUrl)}
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND_MUTED};">If you didn't ask to reset your password, ignore this email. Your existing password stays active.</p>
    `,
    footerNote: 'For your security, resetting your password signs out all other active sessions.',
  })

  return { subject, html, text }
}

export function passwordChangedEmail(input: {
  name?: string | null
  appUrl: string
}): EmailContent {
  const subject = 'Your Pinloom password was changed'
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'This confirms that the password for your Pinloom account was just updated.',
    '',
    'All other active sessions were signed out for your security.',
    '',
    `If you did not make this change, reply to ${STUDIO_EMAIL} immediately so we can help secure your account.`,
    '',
    `Open Pinloom: ${input.appUrl}/login`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'Your Pinloom password was just updated.',
    eyebrow: 'Security alert',
    heading: 'Your password was changed',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">This confirms that the password for your Pinloom account was just updated. All other active sessions have been signed out.</p>
      ${renderButton('Open Pinloom', `${input.appUrl}/app`)}
      <p style="margin:16px 0 0;font-size:13px;color:${BRAND_MUTED};">Didn't do this? Contact <a href="mailto:${STUDIO_EMAIL}" style="color:${BRAND_PRIMARY};text-decoration:underline;">${STUDIO_EMAIL}</a> right away.</p>
    `,
    footerNote: 'This is a transactional security notification.',
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 2. Welcome & Team Emails
// ---------------------------------------------------------------------------

export function welcomeEmail(input: {
  name?: string | null
  workspaceName: string
  appUrl: string
  isSelfHosted: boolean
  hasActivePlan: boolean
}): EmailContent {
  const subject = 'Welcome to Pinloom — pin client feedback directly on live sites'
  const greeting = safeGreeting(input.name)
  const billingLine = input.isSelfHosted
    ? 'Your self-hosted MIT edition includes every Pro feature with no billing limits.'
    : input.hasActivePlan
      ? 'Your workspace is active and ready for unlimited sites, notes, screenshots, team members, and MCP.'
      : 'Pinloom Cloud Pro is $10/month (or $70/year) with a 7-day full refund policy from payment. Prefer to self-host? Pinloom is MIT open source and free to run with one curl command or on your own Cloudflare account.'
  const ctaLabel = input.hasActivePlan || input.isSelfHosted ? 'Open your workspace' : 'Activate Pro or explore billing'
  const ctaUrl = input.hasActivePlan || input.isSelfHosted ? `${input.appUrl}/app` : `${input.appUrl}/app/billing`

  const text = [
    greeting,
    '',
    `Welcome to Pinloom! Your workspace "${input.workspaceName}" is ready.`,
    '',
    'How to run your first review in 2 minutes:',
    '1. Create a project and paste the 15.2 KB deferred script tag onto your staging or live site.',
    '2. Send your client a private review link (zero client logins needed).',
    '3. Read pinned notes with exact CSS selectors, screenshots, and fix packets in your inbox.',
    '',
    billingLine,
    '',
    `${ctaLabel}: ${ctaUrl}`,
    `Self-hosting guide: ${input.appUrl}/self-host`,
    `AI Agents & MCP: ${input.appUrl}/agents`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your workspace ${input.workspaceName} is ready on Pinloom.`,
    eyebrow: 'Welcome',
    heading: 'Welcome to Pinloom',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 16px;">Your workspace <strong>${escapeHtml(input.workspaceName)}</strong> is verified and ready. Here is how to run your first review round in under two minutes:</p>
      <ol style="margin:0 0 16px;padding-left:20px;">
        <li style="margin:0 0 8px;"><strong>Drop one script tag</strong> — paste the 15.2 KB deferred Shadow DOM snippet on any site.</li>
        <li style="margin:0 0 8px;"><strong>Share a private review link</strong> — clients pin feedback directly on elements with zero logins.</li>
        <li style="margin:0;"><strong>Ship faster</strong> — reply in one inbox, notify Slack/Email, or hand fix packets to Claude Code, Cursor, or Codex over MCP.</li>
      </ol>
      ${renderCallout(
        input.isSelfHosted ? 'Self-hosted MIT edition' : input.hasActivePlan ? 'Workspace active' : 'Simple pricing & 7-day refund policy',
        escapeHtml(billingLine) +
          (input.isSelfHosted
            ? ''
            : ` <a href="${escapeHtml(`${input.appUrl}/self-host`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">Self-hosting guide</a>`),
      )}
      ${renderButton(ctaLabel, ctaUrl)}
    `,
    footerNote: 'Reply to this email anytime — a real human reads every message.',
  })

  return { subject, html, text }
}

export function workspaceInviteEmail(input: {
  to: string
  workspaceName: string
  inviterName: string
  role: 'ADMIN' | 'MEMBER'
  url: string
  expiresAt: number
}): EmailContent {
  const roleLabel = input.role === 'ADMIN' ? 'an admin' : 'a member'
  const expires = shortDate(input.expiresAt)
  const subject = `${input.inviterName} invited you to ${input.workspaceName} on Pinloom`
  const text = [
    'Hi,',
    '',
    `${input.inviterName} invited you to join ${input.workspaceName} on Pinloom as ${roleLabel}.`,
    '',
    'Accept the invite:',
    input.url,
    '',
    `This invite expires on ${expires}. Use ${input.to} when you create your account or sign in.`,
    '',
    'If you were not expecting this invite, you can ignore this email.',
  ].join('\n')

  const html = renderLayout({
    preheader: `${input.inviterName} invited you to join ${input.workspaceName} on Pinloom.`,
    eyebrow: 'Team invite',
    heading: `Join ${input.workspaceName} on Pinloom`,
    bodyHtml: `
      <p style="margin:0 0 14px;"><strong>${escapeHtml(input.inviterName)}</strong> invited you to join <strong>${escapeHtml(input.workspaceName)}</strong> as ${roleLabel}. You will share the inbox, client review links, projects, and integrations with the rest of the team.</p>
      ${renderButton('Accept invite', input.url)}
      <p style="margin:18px 0 0;font-size:13px;color:${BRAND_MUTED};">Expires on ${escapeHtml(expires)}. Use <strong>${escapeHtml(input.to)}</strong> when you sign up or sign in.</p>
      <p style="margin:10px 0 0;font-size:12px;color:${BRAND_MUTED};">Or paste this link into your browser:<br /><span style="word-break:break-all;">${escapeHtml(input.url)}</span></p>
    `,
    footerNote: 'If you were not expecting this invitation, you can safely ignore this email.',
  })

  return { subject, html, text }
}

export function inviteAcceptedEmail(input: {
  inviterName?: string | null
  memberName: string
  memberEmail: string
  workspaceName: string
  role: string
  appUrl: string
}): EmailContent {
  const subject = `${input.memberName} joined ${input.workspaceName} on Pinloom`
  const greeting = safeGreeting(input.inviterName)
  const roleLabel = input.role.toUpperCase() === 'ADMIN' ? 'Admin' : 'Member'
  const text = [
    greeting,
    '',
    `${input.memberName} (${input.memberEmail}) accepted their invite and joined ${input.workspaceName} as ${roleLabel}.`,
    '',
    `Manage your team: ${input.appUrl}/app/team`,
  ].join('\n')

  const html = renderLayout({
    preheader: `${input.memberName} accepted your invite to ${input.workspaceName}.`,
    eyebrow: 'Team update',
    heading: `${input.memberName} joined your team`,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;"><strong>${escapeHtml(input.memberName)}</strong> (${escapeHtml(input.memberEmail)}) accepted their invite and joined <strong>${escapeHtml(input.workspaceName)}</strong> as <strong>${escapeHtml(roleLabel)}</strong>.</p>
      ${renderButton('Open team settings', `${input.appUrl}/app/team`)}
    `,
  })

  return { subject, html, text }
}

export function memberRemovedEmail(input: {
  memberName?: string | null
  workspaceName: string
  appUrl: string
}): EmailContent {
  const subject = `Your access to ${input.workspaceName} on Pinloom ended`
  const greeting = safeGreeting(input.memberName)
  const text = [
    greeting,
    '',
    `You have been removed from the ${input.workspaceName} workspace on Pinloom. You no longer have access to its projects, inbox, or integrations.`,
    '',
    'If you think this was a mistake, reach out to the workspace owner.',
    '',
    `Open Pinloom: ${input.appUrl}/app`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Access to ${input.workspaceName} on Pinloom has been removed.`,
    eyebrow: 'Team update',
    heading: `Removed from ${input.workspaceName}`,
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">Your membership in <strong>${escapeHtml(input.workspaceName)}</strong> has ended, so you no longer have access to its projects, inbox, or integrations.</p>
      <p style="margin:0;font-size:13px;color:${BRAND_MUTED};">If this seems unexpected, please contact the workspace owner directly.</p>
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 3. Onboarding Sequence (Day 1, Day 3, Day 7)
// ---------------------------------------------------------------------------

export function onboardingDay1Email(input: {
  name?: string | null
  appUrl: string
  unsubscribeUrl: string
  hasProjects: boolean
}): EmailContent {
  const subject = input.hasProjects
    ? 'Ready to send your first client review link?'
    : 'Install Pinloom on any site in 2 minutes'
  const greeting = safeGreeting(input.name)
  const scriptTag = `<script src="${input.appUrl}/widget.js" data-pinloom-key="pk_live_..." defer></script>`

  const text = [
    greeting,
    '',
    input.hasProjects
      ? 'You already created a project in Pinloom — nice! The fastest win is sending your first private review link so your client can pin feedback directly on the live page (no logins needed).'
      : 'Pinloom adds visual feedback to any live website with one 15.2 KB deferred Shadow DOM script tag — completely invisible to normal visitors.',
    '',
    'Your snippet:',
    scriptTag,
    '',
    'Platform guides:',
    `- Webflow: ${input.appUrl}/use-cases/webflow`,
    `- Shopify: ${input.appUrl}/use-cases/shopify`,
    `- WordPress: ${input.appUrl}/use-cases/wordpress`,
    `- Next.js: ${input.appUrl}/use-cases/nextjs`,
    '',
    `Open Pinloom: ${input.appUrl}/app/projects`,
    '',
    `Unsubscribe from onboarding tips: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'One 15.2 KB script tag, zero client logins, any stack.',
    eyebrow: 'Getting started · 1/3',
    heading: input.hasProjects ? 'Send your first review link' : 'Set up Pinloom in 2 minutes',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">${
        input.hasProjects
          ? 'Your first project is set up — awesome! Open it, create a private review link, and send it to your client. They click any element and leave a note with zero logins.'
          : 'Pinloom works on any live site or CMS with a single 15.2 KB deferred script tag inside an isolated Shadow DOM. Normal visitors never see it.'
      }</p>
      <div style="margin:16px 0;padding:12px 14px;border-radius:10px;background:#141312;color:#FAF8F6;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;line-height:1.5;word-break:break-all;">${escapeHtml(scriptTag)}</div>
      <p style="margin:0 0 10px;font-size:14px;">Copy-paste guides for your stack:</p>
      <p style="margin:0 0 6px;font-size:14px;">
        <a href="${escapeHtml(`${input.appUrl}/use-cases/webflow`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">Webflow</a> &middot;
        <a href="${escapeHtml(`${input.appUrl}/use-cases/shopify`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">Shopify</a> &middot;
        <a href="${escapeHtml(`${input.appUrl}/use-cases/wordpress`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">WordPress</a> &middot;
        <a href="${escapeHtml(`${input.appUrl}/use-cases/nextjs`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">Next.js</a>
      </p>
      ${renderButton(input.hasProjects ? 'Create a review link' : 'Add your first project', `${input.appUrl}/app/projects`)}
    `,
    footerNote: 'Onboarding tip 1 of 3. You can unsubscribe anytime.',
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

export function onboardingDay3Email(input: {
  name?: string | null
  appUrl: string
  unsubscribeUrl: string
}): EmailContent {
  const subject = 'Hand client feedback straight to Claude Code, Cursor, or Codex'
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'Stop translating cropped screenshots into prompts by hand. Every Pinloom note captures the exact CSS selector, element text, HTML snippet, route, and viewport.',
    '',
    'Two ways to ship fixes with AI agents:',
    '1. Copy a structured Markdown Fix Packet straight from your inbox.',
    `2. Connect Claude Code, Cursor, or Codex to Pinloom's remote MCP server at ${input.appUrl}/api/mcp with a scoped token from Settings → Agent access.`,
    '',
    `Read the full MCP guide: ${input.appUrl}/agents`,
    `Unsubscribe from onboarding tips: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'Fix packets + remote MCP server for Claude Code, Cursor & Codex.',
    eyebrow: 'Getting started · 2/3',
    heading: 'Turn client pins into clean PRs over MCP',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">Every pinned note captures the exact CSS selector, visible text, element HTML, route, and viewport — ready for your coding agent on the very first try.</p>
      <ul style="margin:0 0 16px;padding-left:20px;">
        <li style="margin:0 0 8px;"><strong>Markdown fix packets:</strong> copy an entire open round in one click and paste into any agent.</li>
        <li style="margin:0;"><strong>Remote MCP server:</strong> connect Claude Code, Cursor, or Codex so agents call <code>list_notes</code>, <code>get_fix_packet</code>, <code>reply_to_note</code>, and <code>resolve_note</code>.</li>
      </ul>
      ${renderButton('See MCP setup guide', `${input.appUrl}/agents`)}
    `,
    footerNote: 'Onboarding tip 2 of 3. You can unsubscribe anytime.',
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

export function onboardingDay7Email(input: {
  name?: string | null
  appUrl: string
  unsubscribeUrl: string
  isPro: boolean
}): EmailContent {
  const subject = input.isPro
    ? 'Connect Slack, Linear, GitHub & invite your team'
    : 'Cloud Pro (7-day refund) or self-host Pinloom for free'
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'A quick roundup to help you get the most out of Pinloom:',
    `- Direct channels: Email, Slack, and Google Chat webhooks deliver one tidy recap per review round (${input.appUrl}/app/integrations).`,
    '- Composio apps: Connect Linear, GitHub, Jira, Notion, or Gmail in one OAuth click.',
    `- Shared team inbox: Invite unlimited teammates with Owner, Admin, and Member roles (${input.appUrl}/app/team).`,
    '',
    input.isPro
      ? 'Remember: every Pinloom Cloud payment is covered by our 7-day full refund policy from payment.'
      : `Pinloom Cloud Pro is $10/month ($70/year) with a 7-day full refund policy. Or self-host the entire MIT codebase for free with one curl command or on your own Cloudflare account: ${input.appUrl}/self-host`,
    '',
    `Refund policy: ${input.appUrl}/refund-policy`,
    `Unsubscribe from onboarding tips: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: input.isPro
      ? 'Route feedback rounds to Slack, Linear, GitHub, and your whole team.'
      : 'Everything in Pinloom Pro — with a 7-day refund policy or free MIT self-hosting.',
    eyebrow: 'Getting started · 3/3',
    heading: input.isPro ? 'Close the loop with your whole team' : 'Two ways to run Pinloom',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">Here are three power features that make client revision rounds effortless:</p>
      <ul style="margin:0 0 16px;padding-left:20px;">
        <li style="margin:0 0 8px;"><strong>One recap per round:</strong> route feedback to Email, Slack, or Google Chat webhooks.</li>
        <li style="margin:0 0 8px;"><strong>Composio app sync:</strong> open issues in Linear, GitHub, Jira, or Notion automatically.</li>
        <li style="margin:0;"><strong>Shared studio inbox:</strong> invite unlimited teammates with zero per-seat surcharges.</li>
      </ul>
      ${renderCallout(
        input.isPro ? '7-day refund policy' : 'Managed Cloud or Free MIT Self-Host',
        input.isPro
          ? `Every payment is covered by our <a href="${escapeHtml(`${input.appUrl}/refund-policy`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">7-day full refund policy</a>. Need a hand or custom enterprise setup? Just reply to this email.`
          : `Go live on Pinloom Cloud Pro ($10/mo or $70/yr) with a <a href="${escapeHtml(`${input.appUrl}/refund-policy`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">7-day full refund policy</a> — or <a href="${escapeHtml(`${input.appUrl}/self-host`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">self-host for free with one curl command or on Cloudflare (MIT)</a>.`,
      )}
      ${renderButton(input.isPro ? 'Open integrations' : 'View plans & self-hosting', input.isPro ? `${input.appUrl}/app/integrations` : `${input.appUrl}/app/billing`)}
    `,
    footerNote: 'Onboarding tip 3 of 3. Thanks for building with Pinloom!',
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 4. Billing & Refund Emails (Dodo Payments)
// ---------------------------------------------------------------------------

export function subscriptionActiveEmail(input: {
  name?: string | null
  workspaceName: string
  interval?: 'monthly' | 'annual' | string | null
  periodEnd?: number | null
  isRenewal: boolean
  appUrl: string
}): EmailContent {
  const subject = input.isRenewal
    ? `Pinloom Pro renewed for ${input.workspaceName}`
    : `Pinloom Pro is active for ${input.workspaceName}`
  const greeting = safeGreeting(input.name)
  const priceText =
    input.interval === 'annual' ? '$70/year' : input.interval === 'monthly' ? '$10/month' : 'Pro plan'
  const renewLine = input.periodEnd ? `Next renewal date: ${shortDate(input.periodEnd)}.` : 'Manage billing anytime in your customer portal.'

  const text = [
    greeting,
    '',
    input.isRenewal
      ? `Your Pinloom Pro subscription (${priceText}) for ${input.workspaceName} has renewed.`
      : `Thanks for upgrading! Pinloom Pro (${priceText}) is now active for ${input.workspaceName}.`,
    '',
    renewLine,
    '',
    '7-Day Refund Policy: Every Pinloom Cloud payment is covered by a full refund within 7 days of payment via Dodo Payments. Read more or request a refund:',
    `${input.appUrl}/refund-policy`,
    '',
    `Open billing: ${input.appUrl}/app/billing`,
  ].join('\n')

  const html = renderLayout({
    preheader: input.isRenewal
      ? `Your Pinloom Pro subscription for ${input.workspaceName} renewed.`
      : `Pinloom Pro is now active for ${input.workspaceName}.`,
    eyebrow: 'Billing',
    heading: input.isRenewal ? 'Subscription renewed' : 'Pinloom Pro is active',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">${
        input.isRenewal
          ? `Your <strong>Pinloom Pro</strong> subscription (${escapeHtml(priceText)}) for <strong>${escapeHtml(input.workspaceName)}</strong> has renewed.`
          : `Thanks for supporting Pinloom! <strong>${escapeHtml(input.workspaceName)}</strong> now has unlimited sites, notes, automatic screenshots, team members, Composio integrations, badge removal, and remote MCP access.`
      }</p>
      <p style="margin:0 0 14px;font-size:14px;color:${BRAND_MUTED};">${escapeHtml(renewLine)}</p>
      ${renderCallout(
        '7-day full refund guarantee',
        `Every Pinloom Cloud payment is eligible for a full refund within 7 calendar days of payment, processed through Dodo Payments (our merchant of record). <a href="${escapeHtml(`${input.appUrl}/refund-policy`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">View refund policy</a>.`,
      )}
      ${renderButton('Manage billing', `${input.appUrl}/app/billing`)}
    `,
    footerNote: 'Billing receipts and VAT invoices are issued by Dodo Payments.',
  })

  return { subject, html, text }
}

export function paymentFailedEmail(input: {
  name?: string | null
  workspaceName: string
  graceEndsAt?: number | null
  appUrl: string
}): EmailContent {
  const subject = `Action needed: payment issue for ${input.workspaceName} on Pinloom`
  const greeting = safeGreeting(input.name)
  const graceLine = input.graceEndsAt
    ? `Your workspace stays active during a grace period until ${shortDate(input.graceEndsAt)}.`
    : 'Please update your payment method in the billing portal to avoid interruption.'

  const text = [
    greeting,
    '',
    `We could not process the latest payment for ${input.workspaceName} on Pinloom.`,
    graceLine,
    '',
    `Update payment method: ${input.appUrl}/app/billing`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Please update your payment method for ${input.workspaceName}.`,
    eyebrow: 'Billing alert',
    heading: 'We could not process your payment',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">The latest renewal payment for <strong>${escapeHtml(input.workspaceName)}</strong> did not go through. ${escapeHtml(graceLine)}</p>
      ${renderButton('Update payment method', `${input.appUrl}/app/billing`)}
    `,
    footerNote: `Need help? Reply to ${STUDIO_EMAIL}.`,
  })

  return { subject, html, text }
}

export function subscriptionCancelledEmail(input: {
  name?: string | null
  workspaceName: string
  periodEnd?: number | null
  appUrl: string
}): EmailContent {
  const subject = `Pinloom Pro cancelled for ${input.workspaceName}`
  const greeting = safeGreeting(input.name)
  const accessLine = input.periodEnd
    ? `Your workspace keeps full Pro access until ${shortDate(input.periodEnd)}.`
    : 'Your subscription has been cancelled and will not renew.'

  const text = [
    greeting,
    '',
    `Your Pinloom Pro subscription for ${input.workspaceName} has been cancelled.`,
    accessLine,
    '',
    `Need a refund? Payments made within the last 7 days qualify for a full refund: ${input.appUrl}/refund-policy`,
    `Want to keep running Pinloom for free? Self-host our MIT codebase with one curl command or on Cloudflare: ${input.appUrl}/self-host`,
    '',
    `Manage billing: ${input.appUrl}/app/billing`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your Pinloom Pro subscription for ${input.workspaceName} was cancelled.`,
    eyebrow: 'Billing',
    heading: 'Subscription cancelled',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">Your Pinloom Pro subscription for <strong>${escapeHtml(input.workspaceName)}</strong> has been cancelled. ${escapeHtml(accessLine)}</p>
      ${renderCallout(
        'Refunds & free self-hosting',
        `If your payment was within the last 7 days, email us for a full refund (<a href="${escapeHtml(`${input.appUrl}/refund-policy`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">refund policy</a>). You can also <a href="${escapeHtml(`${input.appUrl}/self-host`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">self-host Pinloom for free (MIT)</a> anytime.`,
      )}
      ${renderButton('View billing', `${input.appUrl}/app/billing`)}
    `,
  })

  return { subject, html, text }
}

export function refundConfirmedEmail(input: {
  name?: string | null
  workspaceName: string
  amountFormatted?: string | null
  appUrl: string
}): EmailContent {
  const subject = `Refund processed for ${input.workspaceName} on Pinloom`
  const greeting = safeGreeting(input.name)
  const amountText = input.amountFormatted ? ` of ${input.amountFormatted}` : ''
  const text = [
    greeting,
    '',
    `A refund${amountText} for ${input.workspaceName} has been processed via Dodo Payments.`,
    'Depending on your bank or card issuer, funds typically appear within 5–10 business days.',
    '',
    `If you still want to use Pinloom, you can resubscribe anytime at ${input.appUrl}/app/billing or self-host the MIT open-source edition for free at ${input.appUrl}/self-host.`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your Pinloom refund for ${input.workspaceName} has been processed.`,
    eyebrow: 'Refund confirmed',
    heading: 'Your refund has been processed',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">We processed a refund${escapeHtml(amountText)} for <strong>${escapeHtml(input.workspaceName)}</strong> through Dodo Payments. Depending on your bank or card provider, it typically arrives in <strong>5–10 business days</strong>.</p>
      <p style="margin:0;font-size:14px;color:${BRAND_MUTED};">You're welcome back anytime on <a href="${escapeHtml(`${input.appUrl}/app/billing`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">Pinloom Cloud</a>, or deploy the <a href="${escapeHtml(`${input.appUrl}/self-host`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">MIT self-hosted edition for free</a>.</p>
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 5. Enterprise Inquiry Emails
// ---------------------------------------------------------------------------

export function enterpriseInquiryEmail(input: {
  name: string
  email: string
  company: string
  teamSize: string
  message: string
  submittedAt: number
}): EmailContent {
  const subject = `[Enterprise] ${input.company} (${input.teamSize}) — ${input.name}`
  const text = [
    'New Pinloom Enterprise inquiry',
    '',
    `Name: ${input.name}`,
    `Email: ${input.email}`,
    `Company: ${input.company}`,
    `Team size: ${input.teamSize}`,
    `Submitted: ${new Date(input.submittedAt).toISOString()}`,
    '',
    'Message:',
    input.message,
  ].join('\n')

  const html = renderLayout({
    preheader: `Enterprise inquiry from ${input.name} at ${input.company}.`,
    eyebrow: 'Enterprise lead',
    heading: `Enterprise inquiry: ${input.company}`,
    bodyHtml: `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;font-size:14px;border-collapse:collapse;">
        <tr><td style="padding:6px 0;color:${BRAND_MUTED};width:110px;">Name</td><td style="padding:6px 0;font-weight:600;color:${BRAND_INK};">${escapeHtml(input.name)}</td></tr>
        <tr><td style="padding:6px 0;color:${BRAND_MUTED};">Work email</td><td style="padding:6px 0;"><a href="mailto:${escapeHtml(input.email)}" style="color:${BRAND_PRIMARY};">${escapeHtml(input.email)}</a></td></tr>
        <tr><td style="padding:6px 0;color:${BRAND_MUTED};">Company</td><td style="padding:6px 0;color:${BRAND_INK};">${escapeHtml(input.company)}</td></tr>
        <tr><td style="padding:6px 0;color:${BRAND_MUTED};">Team size</td><td style="padding:6px 0;color:${BRAND_INK};">${escapeHtml(input.teamSize)}</td></tr>
      </table>
      <div style="padding:14px 16px;border-radius:10px;background:${BRAND_SURFACE};border:1px solid ${BRAND_BORDER};white-space:pre-wrap;font-size:14px;line-height:1.55;">${escapeHtml(input.message)}</div>
    `,
    footerNote: `Reply directly to ${input.email}.`,
  })

  return { subject, html, text }
}

export function enterpriseConfirmationEmail(input: {
  name: string
  company: string
  appUrl: string
}): EmailContent {
  const subject = `We received your Pinloom Enterprise inquiry (${input.company})`
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    `Thanks for reaching out about Pinloom Enterprise for ${input.company}. We received your message and will reply within one business day.`,
    '',
    `In the meantime, you can explore our MIT self-hosting guide (free forever with one curl command or on Cloudflare): ${input.appUrl}/self-host`,
    '',
    `— Morrowood Studio (${STUDIO_EMAIL})`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'We received your Pinloom Enterprise message and will reply shortly.',
    eyebrow: 'Enterprise',
    heading: 'Thanks for reaching out',
    bodyHtml: `
      <p style="margin:0 0 14px;">${escapeHtml(greeting)}</p>
      <p style="margin:0 0 14px;">We received your Enterprise inquiry for <strong>${escapeHtml(input.company)}</strong>. Someone from our team will reply within one business day.</p>
      ${renderCallout(
        'Need to start right away?',
        `Pinloom is 100% MIT open source — you can <a href="${escapeHtml(`${input.appUrl}/self-host`)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">self-host it for free with one curl command or on your own Cloudflare account</a> while we finalize custom terms.`,
      )}
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 6. Client Review Round Digest & Test Email
// ---------------------------------------------------------------------------

export function roundSummaryEmail(input: {
  projectName: string
  notes: Array<{
    ordinal: number
    type: string
    text: string
    selector: string | null
    url: string | null
  }>
  workspaceName?: string
  appUrl: string
  kind: 'email' | 'test'
}): EmailContent {
  if (input.kind === 'test') {
    const subject = 'Pinloom test email'
    const text = [
      'Your Pinloom email integration is working.',
      '',
      `New client feedback for ${input.projectName} will arrive at this address.`,
      '',
      `Open Pinloom: ${input.appUrl}/app`,
    ].join('\n')
    const html = renderLayout({
      preheader: 'Your Pinloom email integration is connected.',
      eyebrow: 'Integration test',
      heading: 'Your email integration is connected',
      bodyHtml: `
        <p style="margin:0 0 14px;">New client feedback for <strong>${escapeHtml(input.projectName)}</strong> will arrive at this address as one tidy recap per review round.</p>
        ${renderButton('Open Pinloom', `${input.appUrl}/app`)}
      `,
    })
    return { subject, html, text }
  }

  const count = input.notes.length
  const countLabel = `${count} ${count === 1 ? 'note' : 'notes'}`
  const subject = `New feedback for ${input.projectName}`
  const lines = [
    `New feedback for ${input.projectName}`,
    `${countLabel} from your client${input.workspaceName ? ` (${input.workspaceName})` : ''}`,
    '',
  ]
  for (const note of input.notes) {
    lines.push(`${note.ordinal}. [${note.type}] ${note.text}`)
    lines.push(`   Selector: ${note.selector ?? 'n/a'}`)
    if (note.url) lines.push(`   Page: ${note.url}`)
  }
  lines.push('', `Open the inbox: ${input.appUrl}/app`)
  const text = lines.join('\n')

  const items = input.notes
    .map((note) => {
      const selector = note.selector
        ? `<div style="margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:${BRAND_MUTED};">${escapeHtml(note.selector)}</div>`
        : ''
      const page = note.url
        ? `<div style="margin-top:3px;font-size:12px;color:${BRAND_MUTED};">${escapeHtml(note.url)}</div>`
        : ''
      return `<li style="margin:0 0 14px;padding:0 0 14px;border-bottom:1px solid ${BRAND_BORDER};">
        <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${BRAND_PRIMARY};">#${note.ordinal} &middot; ${escapeHtml(note.type)}</div>
        <div style="margin-top:4px;font-size:15px;line-height:1.5;white-space:pre-wrap;color:${BRAND_INK};">${escapeHtml(note.text)}</div>
        ${selector}${page}
      </li>`
    })
    .join('')

  const html = renderLayout({
    preheader: `${countLabel} on ${input.projectName} ready for review.`,
    eyebrow: 'Client feedback',
    heading: `New feedback for ${input.projectName}`,
    bodyHtml: `
      <p style="margin:0 0 18px;font-size:14px;color:${BRAND_MUTED};">${escapeHtml(countLabel)} from your client${input.workspaceName ? ` in ${escapeHtml(input.workspaceName)}` : ''}.</p>
      <ol style="margin:0 0 18px;padding:0;list-style:none;">${items}</ol>
      ${renderButton('Open the inbox', `${input.appUrl}/app`)}
    `,
  })

  return { subject, html, text }
}
