export type EmailContent = {
  subject: string
  html: string
  text: string
}

const BRAND_PRIMARY = '#E54D2E'
const BRAND_INK = '#141312'
const BRAND_BODY = '#2E2B28'
const BRAND_MUTED = '#78716B'
const BRAND_BG = '#FAF8F6'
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
  return `<p style="margin:24px 0 0;">
    <a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 20px;border-radius:8px;background:${BRAND_PRIMARY};color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:14px;font-weight:600;line-height:1.2;text-decoration:none;">${escapeHtml(label)}</a>
  </p>`
}

function renderOtp(code: string, caption: string): string {
  return `<p style="margin:18px 0 4px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:34px;font-weight:700;line-height:1.1;letter-spacing:0.26em;color:${BRAND_INK};">${escapeHtml(code)}</p>
  <p style="margin:0;font-size:13px;color:${BRAND_MUTED};">${escapeHtml(caption)}</p>`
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
  const eyebrow = options.eyebrow
    ? `<p style="margin:0 0 10px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:${BRAND_PRIMARY};">${escapeHtml(options.eyebrow)}</p>`
    : ''
  const heading = escapeHtml(options.heading)
  const footerNote = options.footerNote
    ? `<p style="margin:0 0 8px;font-size:12px;line-height:1.55;color:${BRAND_MUTED};">${escapeHtml(options.footerNote)}</p>`
    : ''
  const unsub = options.unsubscribeUrl
    ? ` &middot; <a href="${escapeHtml(options.unsubscribeUrl)}" style="color:${BRAND_MUTED};text-decoration:underline;">Unsubscribe</a>`
    : ''

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light only" />
  <meta name="supported-color-schemes" content="light only" />
  <title>${heading}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND_BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:${BRAND_BODY};-webkit-font-smoothing:antialiased;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${preheader}</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND_BG};">
    <tr>
      <td align="center" style="padding:36px 20px 44px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
          <tr>
            <td style="padding:0 0 34px;">
              <a href="https://pinloom.morrowoodstudio.dev" style="display:inline-block;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:20px;font-weight:800;letter-spacing:-0.03em;line-height:1;color:${BRAND_INK};text-decoration:none;">pinloom<span style="color:${BRAND_PRIMARY};">.</span></a>
            </td>
          </tr>
          <tr>
            <td style="font-size:15px;line-height:1.65;color:${BRAND_BODY};">
              ${eyebrow}
              <h1 style="margin:0 0 18px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:28px;font-weight:700;line-height:1.16;letter-spacing:-0.03em;color:${BRAND_INK};">${heading}</h1>
              ${options.bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="padding:34px 0 0;font-size:12px;line-height:1.6;color:${BRAND_MUTED};">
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

function p(content: string): string {
  return `<p style="margin:0 0 14px;">${content}</p>`
}

function link(href: string, label: string): string {
  return `<a href="${escapeHtml(href)}" style="color:${BRAND_PRIMARY};text-decoration:underline;">${escapeHtml(label)}</a>`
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
    'Enter this 6-digit code to verify your email:',
    '',
    `    ${input.code}`,
    '',
    `Expires in ${input.expiresMinutes} minutes. If you didn't create an account, ignore this email.`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your verification code is ${input.code}.`,
    eyebrow: 'Verify email',
    heading: 'Verify your email',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p('Enter this 6-digit code to verify your email address:')}
      ${renderOtp(input.code, `Expires in ${input.expiresMinutes} minutes`)}
      <p style="margin:22px 0 0;font-size:13px;color:${BRAND_MUTED};">If you didn't create an account, ignore this email.</p>
    `,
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
    'Use this one-time code to sign in:',
    '',
    `    ${input.code}`,
    '',
    `Expires in ${input.expiresMinutes} minutes and works once. If you didn't try to sign in, ignore this email.`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your sign-in code is ${input.code}.`,
    eyebrow: 'Sign in',
    heading: 'Your sign-in code',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p('Use this one-time code to sign in to Pinloom:')}
      ${renderOtp(input.code, `Expires in ${input.expiresMinutes} minutes · Single use`)}
      <p style="margin:22px 0 0;font-size:13px;color:${BRAND_MUTED};">If you didn't try to sign in, ignore this email.</p>
    `,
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
    'Reset your Pinloom password with this code:',
    '',
    `    ${input.code}`,
    '',
    `Or open: ${input.resetUrl}`,
    `Expires in ${input.expiresMinutes} minutes. If you didn't ask for this, ignore this email.`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Use code ${input.code} to reset your password.`,
    eyebrow: 'Password reset',
    heading: 'Reset your password',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p('Use this code to choose a new password:')}
      ${renderOtp(input.code, `Expires in ${input.expiresMinutes} minutes`)}
      ${renderButton('Reset password', input.resetUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">If you didn't ask for this, ignore this email. Your password stays the same.</p>
    `,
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
    'Your Pinloom password was just changed. All other active sessions were signed out.',
    '',
    `If you didn't do this, email ${STUDIO_EMAIL} right away.`,
    '',
    `Open Pinloom: ${input.appUrl}/app`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'Your Pinloom password was updated.',
    eyebrow: 'Security',
    heading: 'Password updated',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p('Your Pinloom password was changed. All other active sessions were signed out.')}
      ${renderButton('Open Pinloom', `${input.appUrl}/app`)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">Didn't do this? Email ${link(`mailto:${STUDIO_EMAIL}`, STUDIO_EMAIL)} right away.</p>
    `,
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
  const subject = 'Welcome to Pinloom'
  const greeting = safeGreeting(input.name)
  const active = input.hasActivePlan || input.isSelfHosted
  const ctaLabel = active ? 'Open workspace' : 'Activate Pro'
  const ctaUrl = active ? `${input.appUrl}/app` : `${input.appUrl}/app/settings?tab=billing`
  const statusLine = input.isSelfHosted
    ? 'Your self-hosted edition includes every Pro feature.'
    : input.hasActivePlan
      ? 'Your Pro workspace is active.'
      : 'Activate Pro ($19 one-time or $5/month, 7-day full refund) to start collecting feedback. Or self-host free under MIT.'

  const text = [
    greeting,
    '',
    `Your workspace "${input.workspaceName}" is ready.`,
    '',
    'Add one script tag, share a review link, and clients can pin feedback directly on the element.',
    '',
    statusLine,
    '',
    `${ctaLabel}: ${ctaUrl}`,
    `Self-hosting guide: ${input.appUrl}/self-host`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your Pinloom workspace ${input.workspaceName} is ready.`,
    eyebrow: 'Welcome',
    heading: 'Welcome to Pinloom',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`Your workspace <strong>${escapeHtml(input.workspaceName)}</strong> is ready. Add one script tag, share a review link, and clients can pin feedback on the exact element.`)}
      ${p(escapeHtml(statusLine))}
      ${renderButton(ctaLabel, ctaUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">Prefer to run it yourself? ${link(`${input.appUrl}/self-host`, 'Self-host under MIT')}.</p>
    `,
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
  const subject = `${input.inviterName} invited you to ${input.workspaceName}`
  const text = [
    'Hi,',
    '',
    `${input.inviterName} invited you to join ${input.workspaceName} on Pinloom as ${roleLabel}.`,
    '',
    `Accept the invite: ${input.url}`,
    '',
    `Expires ${expires}. Use ${input.to} when you sign up or sign in.`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Join ${input.workspaceName} on Pinloom.`,
    eyebrow: 'Team invite',
    heading: `Join ${input.workspaceName}`,
    bodyHtml: `
      ${p(`<strong>${escapeHtml(input.inviterName)}</strong> invited you to join <strong>${escapeHtml(input.workspaceName)}</strong> as ${roleLabel}.`)}
      ${renderButton('Accept invite', input.url)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">Expires ${escapeHtml(expires)}. Use ${escapeHtml(input.to)} when you sign up or sign in.</p>
    `,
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
  const subject = `${input.memberName} joined ${input.workspaceName}`
  const greeting = safeGreeting(input.inviterName)
  const roleLabel = input.role.toUpperCase() === 'ADMIN' ? 'Admin' : 'Member'
  const text = [
    greeting,
    '',
    `${input.memberName} (${input.memberEmail}) joined ${input.workspaceName} as ${roleLabel}.`,
    '',
    `Manage team: ${input.appUrl}/app/settings?tab=members`,
  ].join('\n')

  const html = renderLayout({
    preheader: `${input.memberName} joined ${input.workspaceName}.`,
    eyebrow: 'Team',
    heading: `${input.memberName} joined your team`,
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`<strong>${escapeHtml(input.memberName)}</strong> (${escapeHtml(input.memberEmail)}) joined <strong>${escapeHtml(input.workspaceName)}</strong> as ${escapeHtml(roleLabel)}.`)}
      ${renderButton('Open team settings', `${input.appUrl}/app/settings?tab=members`)}
    `,
  })

  return { subject, html, text }
}

export function memberRemovedEmail(input: {
  memberName?: string | null
  workspaceName: string
  appUrl: string
}): EmailContent {
  const subject = `Your access to ${input.workspaceName} ended`
  const greeting = safeGreeting(input.memberName)
  const text = [
    greeting,
    '',
    `You were removed from ${input.workspaceName} on Pinloom and no longer have access to its projects, inbox, or integrations.`,
    '',
    'If this seems wrong, contact the workspace owner.',
  ].join('\n')

  const html = renderLayout({
    preheader: `Access to ${input.workspaceName} ended.`,
    eyebrow: 'Team',
    heading: `Removed from ${input.workspaceName}`,
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`You were removed from <strong>${escapeHtml(input.workspaceName)}</strong> on Pinloom and no longer have access to its projects, inbox, or integrations.`)}
      ${p('If this seems wrong, contact the workspace owner.')}
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 3. Onboarding & Drop-off Emails
// ---------------------------------------------------------------------------

export function onboardingDay1Email(input: {
  name?: string | null
  appUrl: string
  unsubscribeUrl: string
  hasProjects: boolean
}): EmailContent {
  const subject = input.hasProjects ? 'Send your first client review link' : 'Add Pinloom to your site in 2 minutes'
  const greeting = safeGreeting(input.name)
  const scriptTag = `<script src="${input.appUrl}/widget.js" data-pinloom-key="pk_live_..." defer></script>`
  const text = [
    greeting,
    '',
    input.hasProjects
      ? 'Open your project, create a review link, and send it to your client.'
      : 'Add one script tag to your site to start collecting visual feedback.',
    '',
    scriptTag,
    '',
    `Open projects: ${input.appUrl}/app/projects`,
    `Unsubscribe: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'One script tag. Zero client logins.',
    eyebrow: 'Getting started · 1/3',
    heading: input.hasProjects ? 'Send your first review link' : 'Add Pinloom to your site',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(
        input.hasProjects
          ? 'Open your project, create a review link, and send it to your client. They can pin notes directly on the page.'
          : 'Add this one script tag to your site. Normal visitors never see it.',
      )}
      <p style="margin:16px 0;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;line-height:1.6;color:${BRAND_INK};word-break:break-all;">${escapeHtml(scriptTag)}</p>
      ${renderButton(input.hasProjects ? 'Create review link' : 'Add your first project', `${input.appUrl}/app/projects`)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">Guides: ${link(`${input.appUrl}/use-cases/webflow`, 'Webflow')} · ${link(`${input.appUrl}/use-cases/shopify`, 'Shopify')} · ${link(`${input.appUrl}/use-cases/wordpress`, 'WordPress')} · ${link(`${input.appUrl}/use-cases/nextjs`, 'Next.js')}</p>
    `,
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

export function onboardingDay3Email(input: {
  name?: string | null
  appUrl: string
  unsubscribeUrl: string
}): EmailContent {
  const subject = 'Turn client notes into fixes with AI'
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'Every Pinloom note includes the exact selector, page, and viewport.',
    '',
    'Copy a Markdown fix packet from your inbox, or connect Claude Code, Cursor, or Codex to our MCP server.',
    '',
    `MCP guide: ${input.appUrl}/agents`,
    `Unsubscribe: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'Fix packets and MCP for Claude Code, Cursor, and Codex.',
    eyebrow: 'Getting started · 2/3',
    heading: 'Turn notes into fixes with AI',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p('Every Pinloom note includes the exact selector, page, and viewport.')}
      ${p('Copy a Markdown fix packet from your inbox, or connect Claude Code, Cursor, or Codex to the Pinloom MCP server.')}
      ${renderButton('See MCP setup', `${input.appUrl}/agents`)}
    `,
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
  const subject = input.isPro ? 'Connect your tools and invite your team' : 'Activate Pro or self-host for free'
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    'A few ways to get more from Pinloom:',
    '- Connect Email, Slack, or Google Chat in Settings.',
    '- Invite your team to a shared inbox.',
    input.isPro
      ? 'Every payment is covered by our 7-day full refund policy.'
      : `Activate Pro ($19 one-time or $5/month, 7-day refund) or self-host under MIT for free: ${input.appUrl}/self-host`,
    '',
    `Open settings: ${input.appUrl}/app/settings`,
    `Unsubscribe: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: input.isPro ? 'Connect your tools and invite your team.' : 'Activate Pro or self-host for free.',
    eyebrow: 'Getting started · 3/3',
    heading: input.isPro ? 'Get more from Pinloom' : 'Choose how to run Pinloom',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p('A few ways to get more from Pinloom:')}
      <ul style="margin:0 0 16px;padding-left:20px;">
        <li style="margin:0 0 8px;">Connect Email, Slack, or Google Chat in Settings.</li>
        <li style="margin:0 0 8px;">Invite your team to a shared inbox.</li>
        <li style="margin:0;">Connect Linear, GitHub, Jira, Notion, or Gmail.</li>
      </ul>
      <p style="margin:0 0 14px;font-size:13px;color:${BRAND_MUTED};">${
        input.isPro
          ? `Every payment is covered by our ${link(`${input.appUrl}/refund-policy`, '7-day full refund policy')}.`
          : `Activate Pro ($19 one-time or $5/month, ${link(`${input.appUrl}/refund-policy`, '7-day refund')}) or ${link(`${input.appUrl}/self-host`, 'self-host under MIT for free')}.`
      }</p>
      ${renderButton(input.isPro ? 'Open integrations' : 'View plans', input.isPro ? `${input.appUrl}/app/settings?tab=integrations` : `${input.appUrl}/app/settings?tab=billing`)}
    `,
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

export function onboardingAbandonedEmail(input: {
  name?: string | null
  workspaceName: string
  appUrl: string
  unsubscribeUrl: string
}): EmailContent {
  const subject = `Finish setting up ${input.workspaceName}`
  const greeting = safeGreeting(input.name)
  const setupUrl = `${input.appUrl}/onboarding`
  const text = [
    greeting,
    '',
    `You started setting up ${input.workspaceName} but didn't finish.`,
    'Your progress is saved. Pick up where you left off:',
    '',
    setupUrl,
    '',
    `Unsubscribe: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'Your workspace setup is saved. Pick up where you left off.',
    eyebrow: 'Setup reminder',
    heading: 'Finish setting up your workspace',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`You started setting up <strong>${escapeHtml(input.workspaceName)}</strong> but didn't finish. Your progress is saved.`)}
      ${renderButton('Continue setup', setupUrl)}
    `,
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

export function paymentAbandonedEmail(input: {
  name?: string | null
  workspaceName: string
  appUrl: string
  unsubscribeUrl: string
  startedCheckout?: boolean
}): EmailContent {
  const subject = input.startedCheckout
    ? `Your checkout wasn't completed - ${input.workspaceName} is still inactive`
    : `Activate ${input.workspaceName} on Pinloom`
  const greeting = safeGreeting(input.name)
  const billingUrl = `${input.appUrl}/app/settings?tab=billing`
  const intro = input.startedCheckout
    ? `You opened checkout for ${input.workspaceName} but didn't finish. No charge was made.`
    : `${input.workspaceName} is ready. Activate Pinloom to start collecting feedback.`

  const text = [
    greeting,
    '',
    intro,
    '',
    'Pro is $19 one-time or $5/month with a 7-day full refund policy. Prefer free? Self-host under MIT.',
    '',
    `Finish activation: ${billingUrl}`,
    `Self-hosting: ${input.appUrl}/self-host`,
    `Unsubscribe: ${input.unsubscribeUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: input.startedCheckout
      ? 'No charge was made. Finish activating your workspace.'
      : 'Your Pinloom workspace is ready to activate.',
    eyebrow: 'Activation reminder',
    heading: input.startedCheckout ? 'Finish activating your workspace' : 'Unlock your workspace',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(escapeHtml(intro))}
      ${p(`Pro is $19 one-time or $5/month with a ${link(`${input.appUrl}/refund-policy`, '7-day full refund policy')}. Prefer free? ${link(`${input.appUrl}/self-host`, 'Self-host under MIT')}.`)}
      ${renderButton('Finish activation', billingUrl)}
    `,
    unsubscribeUrl: input.unsubscribeUrl,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 4. Billing & Refund Emails
// ---------------------------------------------------------------------------

export function subscriptionActiveEmail(input: {
  name?: string | null
  workspaceName: string
  interval?: 'lifetime' | 'monthly' | null
  periodEnd?: number | null
  isRenewal: boolean
  appUrl: string
}): EmailContent {
  const isLifetime = input.interval === 'lifetime'
  const subject = input.isRenewal
    ? `Pinloom Pro renewed for ${input.workspaceName}`
    : `Pinloom Pro is active for ${input.workspaceName}`
  const greeting = safeGreeting(input.name)
  const priceText = isLifetime
    ? '$19 one-time'
    : input.interval === 'monthly'
      ? '$5/month'
      : 'Pro'
  const renewLine = isLifetime
    ? 'Pay once. No recurring charges or renewals.'
    : input.periodEnd
      ? `Next renewal: ${shortDate(input.periodEnd)}.`
      : 'Manage billing in the customer portal.'
  const text = [
    greeting,
    '',
    isLifetime
      ? `Your Pinloom Pro lifetime access (${priceText}) for ${input.workspaceName} is active. Pay once - no recurring charges.`
      : input.isRenewal
        ? `Your Pinloom Pro subscription (${priceText}) for ${input.workspaceName} renewed.`
        : `Pinloom Pro (${priceText}) is now active for ${input.workspaceName}.`,
    '',
    renewLine,
    'Every payment is covered by a 7-day full refund policy.',
    '',
    `Manage billing: ${input.appUrl}/app/settings?tab=billing`,
  ].join('\n')

  const html = renderLayout({
    preheader: input.isRenewal
      ? `Pinloom Pro for ${input.workspaceName} renewed.`
      : `Pinloom Pro is active for ${input.workspaceName}.`,
    eyebrow: 'Billing',
    heading: input.isRenewal ? 'Subscription renewed' : 'Pinloom Pro is active',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(
        isLifetime
          ? `Your <strong>Pinloom Pro</strong> lifetime access (${escapeHtml(priceText)}) for <strong>${escapeHtml(input.workspaceName)}</strong> is active. Pay once - no recurring charges.`
          : input.isRenewal
            ? `Your <strong>Pinloom Pro</strong> subscription (${escapeHtml(priceText)}) for <strong>${escapeHtml(input.workspaceName)}</strong> renewed.`
            : `<strong>${escapeHtml(input.workspaceName)}</strong> now has full Pinloom Pro access.`,
      )}
      ${p(escapeHtml(renewLine))}
      ${p(`Covered by our ${link(`${input.appUrl}/refund-policy`, '7-day full refund policy')}.`)}
      ${renderButton('Manage billing', `${input.appUrl}/app/settings?tab=billing`)}
    `,
  })

  return { subject, html, text }
}

export function paymentFailedEmail(input: {
  name?: string | null
  workspaceName: string
  graceEndsAt?: number | null
  appUrl: string
}): EmailContent {
  const subject = `Payment issue for ${input.workspaceName}`
  const greeting = safeGreeting(input.name)
  const graceLine = input.graceEndsAt
    ? `Your workspace stays active until ${shortDate(input.graceEndsAt)}.`
    : 'Update your payment method to keep access.'

  const text = [
    greeting,
    '',
    `We could not process the latest payment for ${input.workspaceName}.`,
    graceLine,
    '',
    `Update payment method: ${input.appUrl}/app/settings?tab=billing`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Update your payment method for ${input.workspaceName}.`,
    eyebrow: 'Billing',
    heading: 'Payment didn’t go through',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`We could not process the latest payment for <strong>${escapeHtml(input.workspaceName)}</strong>. ${escapeHtml(graceLine)}`)}
      ${renderButton('Update payment method', `${input.appUrl}/app/settings?tab=billing`)}
    `,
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
    ? `You keep Pro access until ${shortDate(input.periodEnd)}.`
    : 'Your subscription will not renew.'

  const text = [
    greeting,
    '',
    `Your Pinloom Pro subscription for ${input.workspaceName} was cancelled.`,
    accessLine,
    '',
    `Refunds (7 days): ${input.appUrl}/refund-policy`,
    `Self-host free: ${input.appUrl}/self-host`,
    `Manage billing: ${input.appUrl}/app/settings?tab=billing`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your Pinloom Pro subscription for ${input.workspaceName} was cancelled.`,
    eyebrow: 'Billing',
    heading: 'Subscription cancelled',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`Your Pinloom Pro subscription for <strong>${escapeHtml(input.workspaceName)}</strong> was cancelled. ${escapeHtml(accessLine)}`)}
      ${p(`Payments within 7 days qualify for a full refund - see the ${link(`${input.appUrl}/refund-policy`, 'refund policy')}. You can also ${link(`${input.appUrl}/self-host`, 'self-host for free under MIT')}.`)}
      ${renderButton('View billing', `${input.appUrl}/app/settings?tab=billing`)}
    `,
  })

  return { subject, html, text }
}

export function subscriptionExpiredEmail(input: {
  name?: string | null
  workspaceName: string
  appUrl: string
}): EmailContent {
  const subject = `Pinloom Pro for ${input.workspaceName} ended`
  const greeting = safeGreeting(input.name)
  const billingUrl = `${input.appUrl}/app/settings?tab=billing`

  const text = [
    greeting,
    '',
    `Your Pinloom Pro subscription for ${input.workspaceName} ended and the workspace is inactive.`,
    '',
    `Reactivate: ${billingUrl}`,
    `Self-host free: ${input.appUrl}/self-host`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your Pinloom Pro subscription for ${input.workspaceName} ended.`,
    eyebrow: 'Billing',
    heading: 'Subscription ended',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`Your Pinloom Pro subscription for <strong>${escapeHtml(input.workspaceName)}</strong> ended and the workspace is now inactive.`)}
      ${renderButton('Reactivate Pro', billingUrl)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">Or ${link(`${input.appUrl}/self-host`, 'self-host Pinloom for free under MIT')}.</p>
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
  const subject = `Refund processed for ${input.workspaceName}`
  const greeting = safeGreeting(input.name)
  const amountText = input.amountFormatted ? ` of ${input.amountFormatted}` : ''
  const text = [
    greeting,
    '',
    `A refund${amountText} for ${input.workspaceName} was processed through Dodo Payments.`,
    'Funds usually arrive within 5–10 business days.',
    '',
    `Reactivate anytime: ${input.appUrl}/app/settings?tab=billing`,
    `Self-host free: ${input.appUrl}/self-host`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Your refund for ${input.workspaceName} was processed.`,
    eyebrow: 'Billing',
    heading: 'Refund processed',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`We processed a refund${escapeHtml(amountText)} for <strong>${escapeHtml(input.workspaceName)}</strong> through Dodo Payments. It usually arrives within 5–10 business days.`)}
      ${renderButton('Open billing', `${input.appUrl}/app/settings?tab=billing`)}
      <p style="margin:20px 0 0;font-size:13px;color:${BRAND_MUTED};">Or ${link(`${input.appUrl}/self-host`, 'self-host Pinloom for free under MIT')}.</p>
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 5. Enterprise Emails
// ---------------------------------------------------------------------------

export function enterpriseInquiryEmail(input: {
  name: string
  email: string
  company: string
  teamSize: string
  message: string
  submittedAt: number
}): EmailContent {
  const subject = `[Enterprise] ${input.company} - ${input.name}`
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
      ${p(`<strong>${escapeHtml(input.name)}</strong> · ${link(`mailto:${input.email}`, input.email)}`)}
      ${p(`Company: ${escapeHtml(input.company)}<br />Team size: ${escapeHtml(input.teamSize)}`)}
      <p style="margin:20px 0 0;white-space:pre-wrap;">${escapeHtml(input.message)}</p>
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
  const subject = `We received your Pinloom Enterprise inquiry`
  const greeting = safeGreeting(input.name)
  const text = [
    greeting,
    '',
    `Thanks for reaching out about Pinloom Enterprise for ${input.company}. We'll reply within one business day.`,
    '',
    `In the meantime, you can self-host Pinloom for free under MIT: ${input.appUrl}/self-host`,
  ].join('\n')

  const html = renderLayout({
    preheader: 'We received your Enterprise inquiry and will reply shortly.',
    eyebrow: 'Enterprise',
    heading: 'Thanks for reaching out',
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`We received your inquiry about Pinloom Enterprise for <strong>${escapeHtml(input.company)}</strong>. We'll reply within one business day.`)}
      ${renderButton('Self-hosting guide', `${input.appUrl}/self-host`)}
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 6. Client Review Digest & Integration Test
// ---------------------------------------------------------------------------

export function clientSignoffEmail(input: {
  projectName: string
  workspaceName: string
  projectId: string
  decision: 'approved' | 'changes_requested'
  reviewerName: string | null
  comment: string | null
  openNoteCount: number
  totalNoteCount: number
  resolvedNoteCount: number
  verifiedFixedCount: number
  device: string | null
  targetUrl: string | null
  appUrl: string
}): EmailContent {
  const reviewer = input.reviewerName?.trim() || 'Your client'
  const approved = input.decision === 'approved'
  const subject = approved
    ? `${reviewer} approved ${input.projectName}`
    : `${reviewer} requested changes on ${input.projectName}`
  const projectUrl = `${input.appUrl}/app/projects/${input.projectId}`
  const counts = `${input.totalNoteCount} ${input.totalNoteCount === 1 ? 'note' : 'notes'}: ${input.openNoteCount} open, ${input.resolvedNoteCount} resolved, ${input.verifiedFixedCount} confirmed fixed.`
  const text = [
    approved ? `${reviewer} approved the review round for ${input.projectName}.` : `${reviewer} requested changes on ${input.projectName}.`,
    '',
    counts,
    ...(input.comment ? ['', `Comment: ${input.comment}`] : []),
    '',
    ...(input.targetUrl ? [`Page: ${input.targetUrl}`] : []),
    ...(input.device ? [`Device: ${input.device}`] : []),
    '',
    `Open the project: ${projectUrl}`,
  ]
    .filter((line, index, lines) => !(line === '' && lines[index - 1] === ''))
    .join('\n')

  const html = renderLayout({
    preheader: approved
      ? `${reviewer} approved ${input.projectName}.`
      : `${reviewer} requested changes on ${input.projectName}.`,
    eyebrow: approved ? 'Client approval' : 'Changes requested',
    heading: approved ? `${escapeHtml(reviewer)} approved the round` : `${escapeHtml(reviewer)} requested changes`,
    bodyHtml: `
      ${p(`<strong>${escapeHtml(input.projectName)}</strong> in ${escapeHtml(input.workspaceName)}.`)}
      ${p(escapeHtml(counts))}
      ${input.comment ? p(`<strong>Comment:</strong> ${escapeHtml(input.comment)}`) : ''}
      ${input.targetUrl ? p(`<span style="font-size:13px;color:${BRAND_MUTED};">Page: ${escapeHtml(input.targetUrl)}</span>`) : ''}
      ${input.device ? p(`<span style="font-size:13px;color:${BRAND_MUTED};">Device: ${escapeHtml(input.device)}</span>`) : ''}
      ${renderButton('Open the project', projectUrl)}
    `,
  })

  return { subject, html, text }
}

export function clientVerificationEmail(input: {
  projectName: string
  workspaceName: string
  projectId: string
  noteOrdinal: number
  noteText: string
  state: 'fixed' | 'still_broken'
  reviewerName: string | null
  comment: string | null
  appUrl: string
}): EmailContent {
  const reviewer = input.reviewerName?.trim() || 'Your client'
  const fixed = input.state === 'fixed'
  const subject = fixed
    ? `${reviewer} confirmed a fix on ${input.projectName}`
    : `${reviewer} says note #${input.noteOrdinal} is still broken`
  const projectUrl = `${input.appUrl}/app/projects/${input.projectId}`
  const text = [
    fixed
      ? `${reviewer} confirmed note #${input.noteOrdinal} looks fixed on ${input.projectName}.`
      : `${reviewer} says note #${input.noteOrdinal} on ${input.projectName} is still broken. It was reopened.`,
    '',
    `Note #${input.noteOrdinal}: ${input.noteText}`,
    ...(input.comment ? ['', `Comment: ${input.comment}`] : []),
    '',
    `Open the project: ${projectUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: fixed
      ? `${reviewer} confirmed note #${input.noteOrdinal} looks fixed.`
      : `${reviewer} says note #${input.noteOrdinal} is still broken.`,
    eyebrow: fixed ? 'Fix confirmed' : 'Still broken',
    heading: fixed ? `${escapeHtml(reviewer)} confirmed a fix` : `${escapeHtml(reviewer)} says it is still broken`,
    bodyHtml: `
      ${p(`<strong>${escapeHtml(input.projectName)}</strong> in ${escapeHtml(input.workspaceName)}.`)}
      ${p(`Note #${input.noteOrdinal}: ${escapeHtml(input.noteText)}`)}
      ${input.comment ? p(`<strong>Comment:</strong> ${escapeHtml(input.comment)}`) : ''}
      ${renderButton('Open the project', projectUrl)}
    `,
  })

  return { subject, html, text }
}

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
      heading: 'Email integration connected',
      bodyHtml: `
        ${p(`New feedback for <strong>${escapeHtml(input.projectName)}</strong> will arrive at this address as one recap per review round.`)}
        ${renderButton('Open Pinloom', `${input.appUrl}/app`)}
      `,
    })
    return { subject, html, text }
  }

  const count = input.notes.length
  const countLabel = `${count} ${count === 1 ? 'note' : 'notes'}`
  const subject = `New feedback for ${input.projectName}`
  const lines = [`New feedback for ${input.projectName}`, `${countLabel} from your client${input.workspaceName ? ` (${input.workspaceName})` : ''}`, '']
  for (const note of input.notes) {
    lines.push(`${note.ordinal}. [${note.type}] ${note.text}`)
    if (note.selector) lines.push(`   Selector: ${note.selector}`)
    if (note.url) lines.push(`   Page: ${note.url}`)
  }
  lines.push('', `Open the inbox: ${input.appUrl}/app`)
  const text = lines.join('\n')

  const items = input.notes
    .map((note) => {
      const selector = note.selector
        ? `<p style="margin:4px 0 0;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;color:${BRAND_MUTED};">${escapeHtml(note.selector)}</p>`
        : ''
      const page = note.url
        ? `<p style="margin:3px 0 0;font-size:12px;color:${BRAND_MUTED};word-break:break-all;">${escapeHtml(note.url)}</p>`
        : ''
      return `<li style="margin:0 0 18px;">
        <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${BRAND_PRIMARY};">#${note.ordinal} &middot; ${escapeHtml(note.type)}</p>
        <p style="margin:0;font-size:15px;line-height:1.5;white-space:pre-wrap;color:${BRAND_INK};">${escapeHtml(note.text)}</p>
        ${selector}${page}
      </li>`
    })
    .join('')

  const html = renderLayout({
    preheader: `${countLabel} on ${input.projectName} ready for review.`,
    eyebrow: 'Client feedback',
    heading: `New feedback for ${input.projectName}`,
    bodyHtml: `
      ${p(`<span style="font-size:14px;color:${BRAND_MUTED};">${escapeHtml(countLabel)} from your client${input.workspaceName ? ` in ${escapeHtml(input.workspaceName)}` : ''}.</span>`)}
      <ol style="margin:20px 0 0;padding:0;list-style:none;">${items}</ol>
      ${renderButton('Open the inbox', `${input.appUrl}/app`)}
    `,
  })

  return { subject, html, text }
}

// ---------------------------------------------------------------------------
// 7. Team Mentions, Due Reminders & Studio Digest
// ---------------------------------------------------------------------------

export function noteMentionEmail(input: {
  name?: string | null
  actorName?: string | null
  projectName?: string | null
  noteText?: string | null
  messageBody: string
  appUrl: string
}): EmailContent {
  const actor = input.actorName?.trim() || 'A teammate'
  const project = input.projectName?.trim() || 'Pinloom'
  const subject = `${actor} mentioned you on ${project}`
  const greeting = safeGreeting(input.name)
  const noteExcerpt = input.noteText?.trim() ? input.noteText.trim().slice(0, 400) : null
  const messageBody = input.messageBody.trim().slice(0, 2000)
  const inboxUrl = `${input.appUrl}/app`

  const text = [
    greeting,
    '',
    `${actor} mentioned you on ${project}.`,
    ...(noteExcerpt ? ['', `Note: ${noteExcerpt}`] : []),
    '',
    messageBody,
    '',
    `Open Pinloom: ${inboxUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: `${actor} mentioned you on ${project}.`,
    eyebrow: 'Mention',
    heading: `${actor} mentioned you`,
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`<strong>${escapeHtml(actor)}</strong> mentioned you on <strong>${escapeHtml(project)}</strong>.`)}
      ${noteExcerpt ? p(`<span style="font-size:13px;color:${BRAND_MUTED};">Note: ${escapeHtml(noteExcerpt)}</span>`) : ''}
      <p style="margin:0 0 14px;padding:14px 16px;border-radius:8px;background:#FFFFFF;white-space:pre-wrap;">${escapeHtml(messageBody)}</p>
      ${renderButton('Open Pinloom', inboxUrl)}
    `,
  })

  return { subject, html, text }
}

export function noteDueReminderEmail(input: {
  name?: string | null
  projectName: string
  noteOrdinal: number
  noteText: string
  dueAt: number
  appUrl: string
  projectId?: string | null
}): EmailContent {
  const due = shortDate(input.dueAt)
  const subject = `Due ${due}: note #${input.noteOrdinal} on ${input.projectName}`
  const greeting = safeGreeting(input.name)
  const noteText = input.noteText.trim().slice(0, 1000) || 'Note'
  const projectUrl = input.projectId
    ? `${input.appUrl}/app/projects/${input.projectId}`
    : `${input.appUrl}/app`

  const text = [
    greeting,
    '',
    `Note #${input.noteOrdinal} on ${input.projectName} was due ${due}.`,
    '',
    noteText,
    '',
    `Open the project: ${projectUrl}`,
  ].join('\n')

  const html = renderLayout({
    preheader: `Note #${input.noteOrdinal} on ${input.projectName} was due ${due}.`,
    eyebrow: 'Due date',
    heading: `Note #${input.noteOrdinal} is due`,
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`<strong>${escapeHtml(input.projectName)}</strong> &middot; due ${escapeHtml(due)}`)}
      ${p(escapeHtml(noteText))}
      ${renderButton('Open the project', projectUrl)}
    `,
  })

  return { subject, html, text }
}

export function studioDigestEmail(input: {
  name?: string | null
  workspaceName: string
  appUrl: string
  projects: Array<{
    name: string
    openNotes: number
    totalNotes: number
    pendingVerification?: number
    stillBroken?: number
  }>
  totalOpen: number
  totalWaiting: number
  unsubscribeUrl?: string | null
}): EmailContent {
  const greeting = safeGreeting(input.name)
  const openLabel = `${input.totalOpen} open ${input.totalOpen === 1 ? 'note' : 'notes'}`
  const waitingLabel = `${input.totalWaiting} waiting on client verification`
  const subject = `Your Pinloom digest for ${input.workspaceName}: ${openLabel}`
  const appUrl = input.appUrl
  const inboxUrl = `${appUrl}/app`

  const projectLines = input.projects.map((project) => {
    const pending = Number(project.pendingVerification ?? 0)
    const broken = Number(project.stillBroken ?? 0)
    const extras: string[] = []
    if (pending > 0) extras.push(`${pending} awaiting verification`)
    if (broken > 0) extras.push(`${broken} still broken`)
    return `${project.name}: ${project.openNotes} open / ${project.totalNotes} total${extras.length ? ` (${extras.join(', ')})` : ''}`
  })

  const text = [
    greeting,
    '',
    `Here is what is happening in ${input.workspaceName}.`,
    '',
    `${openLabel} across ${input.projects.length} ${input.projects.length === 1 ? 'project' : 'projects'}. ${waitingLabel}.`,
    '',
    ...projectLines,
    '',
    `Open Pinloom: ${inboxUrl}`,
    ...(input.unsubscribeUrl ? [`Unsubscribe: ${input.unsubscribeUrl}`] : []),
  ].join('\n')

  const projectItems = input.projects
    .map((project) => {
      const pending = Number(project.pendingVerification ?? 0)
      const broken = Number(project.stillBroken ?? 0)
      const details: string[] = []
      if (pending > 0) details.push(`${pending} awaiting verification`)
      if (broken > 0) details.push(`${broken} still broken`)
      return `<li style="margin:0 0 12px;">
        <p style="margin:0;font-size:15px;font-weight:600;color:${BRAND_INK};">${escapeHtml(project.name)}</p>
        <p style="margin:2px 0 0;font-size:13px;color:${BRAND_MUTED};">${project.openNotes} open / ${project.totalNotes} total${details.length ? ` &middot; ${escapeHtml(details.join(' · '))}` : ''}</p>
      </li>`
    })
    .join('')

  const html = renderLayout({
    preheader: `${openLabel} in ${input.workspaceName}.`,
    eyebrow: 'Studio digest',
    heading: `Your digest for ${input.workspaceName}`,
    bodyHtml: `
      ${p(escapeHtml(greeting))}
      ${p(`<strong>${escapeHtml(openLabel)}</strong> across ${input.projects.length} ${input.projects.length === 1 ? 'project' : 'projects'}. ${escapeHtml(waitingLabel)}.`)}
      <ul style="margin:20px 0 0;padding:0;list-style:none;">${projectItems}</ul>
      ${renderButton('Open Pinloom', inboxUrl)}
    `,
    unsubscribeUrl: input.unsubscribeUrl ?? undefined,
  })

  return { subject, html, text }
}
