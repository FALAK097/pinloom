import { describe, expect, it } from 'vitest'

import {
  clientSignoffEmail,
  clientVerificationEmail,
  enterpriseConfirmationEmail,
  enterpriseInquiryEmail,
  inviteAcceptedEmail,
  loginOtpEmail,
  memberRemovedEmail,
  onboardingDay1Email,
  onboardingDay3Email,
  onboardingDay7Email,
  otpVerificationEmail,
  passwordChangedEmail,
  passwordResetEmail,
  paymentFailedEmail,
  refundConfirmedEmail,
  roundSummaryEmail,
  subscriptionActiveEmail,
  subscriptionCancelledEmail,
  welcomeEmail,
  workspaceInviteEmail,
} from '../email-templates.server'

const APP_URL = 'https://pinloom.morrowoodstudio.dev'
const UNSUB = `${APP_URL}/api/emails/unsubscribe?token=abc`

describe('Branded platform email templates', () => {
  const cases = [
    ['otpVerificationEmail', otpVerificationEmail({ name: 'Maya', code: '482910', expiresMinutes: 10 })],
    ['loginOtpEmail', loginOtpEmail({ name: 'Maya', code: '112233', expiresMinutes: 10 })],
    ['passwordResetEmail', passwordResetEmail({ name: 'Maya', code: '998877', resetUrl: `${APP_URL}/forgot-password?code=998877`, expiresMinutes: 10 })],
    ['passwordChangedEmail', passwordChangedEmail({ name: 'Maya', appUrl: APP_URL })],
    ['welcomeEmail', welcomeEmail({ name: 'Maya', workspaceName: 'Kova Studio', appUrl: APP_URL, isSelfHosted: false, hasActivePlan: false })],
    ['workspaceInviteEmail', workspaceInviteEmail({ to: 't@example.com', workspaceName: 'Kova Studio', inviterName: 'Maya', role: 'MEMBER', url: `${APP_URL}/invite/tok`, expiresAt: Date.now() + 86_400_000 })],
    ['inviteAcceptedEmail', inviteAcceptedEmail({ inviterName: 'Maya', memberName: 'Theo', memberEmail: 'theo@example.com', workspaceName: 'Kova Studio', role: 'MEMBER', appUrl: APP_URL })],
    ['memberRemovedEmail', memberRemovedEmail({ memberName: 'Theo', workspaceName: 'Kova Studio', appUrl: APP_URL })],
    ['onboardingDay1Email', onboardingDay1Email({ name: 'Maya', appUrl: APP_URL, unsubscribeUrl: UNSUB, hasProjects: false })],
    ['onboardingDay3Email', onboardingDay3Email({ name: 'Maya', appUrl: APP_URL, unsubscribeUrl: UNSUB })],
    ['onboardingDay7Email', onboardingDay7Email({ name: 'Maya', appUrl: APP_URL, unsubscribeUrl: UNSUB, isPro: false })],
    ['subscriptionActiveEmail', subscriptionActiveEmail({ name: 'Maya', workspaceName: 'Kova Studio', interval: 'monthly', periodEnd: Date.now() + 30 * 86_400_000, isRenewal: false, appUrl: APP_URL })],
    ['paymentFailedEmail', paymentFailedEmail({ name: 'Maya', workspaceName: 'Kova Studio', graceEndsAt: Date.now() + 7 * 86_400_000, appUrl: APP_URL })],
    ['subscriptionCancelledEmail', subscriptionCancelledEmail({ name: 'Maya', workspaceName: 'Kova Studio', periodEnd: Date.now() + 14 * 86_400_000, appUrl: APP_URL })],
    ['refundConfirmedEmail', refundConfirmedEmail({ name: 'Maya', workspaceName: 'Kova Studio', amountFormatted: '$70.00', appUrl: APP_URL })],
    ['enterpriseInquiryEmail', enterpriseInquiryEmail({ name: 'Maya', email: 'maya@example.com', company: 'Kova', teamSize: '21-50', message: 'Need dedicated hosting', submittedAt: Date.now() })],
    ['enterpriseConfirmationEmail', enterpriseConfirmationEmail({ name: 'Maya', company: 'Kova', appUrl: APP_URL })],
    ['roundSummaryEmail', roundSummaryEmail({ projectName: 'Kova Site', notes: [{ ordinal: 1, type: 'bug', text: 'Header overlap', selector: 'header.nav', url: 'https://kova.co' }], workspaceName: 'Kova', appUrl: APP_URL, kind: 'email' })],
    ['clientSignoffEmail', clientSignoffEmail({ projectName: 'Kova Site', workspaceName: 'Kova', projectId: 'prj_1', decision: 'approved', reviewerName: 'Maya', comment: 'Looks good', openNoteCount: 0, totalNoteCount: 3, resolvedNoteCount: 3, verifiedFixedCount: 2, device: 'macOS · Safari', targetUrl: 'https://kova.co', appUrl: APP_URL })],
    ['clientVerificationEmail', clientVerificationEmail({ projectName: 'Kova Site', workspaceName: 'Kova', projectId: 'prj_1', noteOrdinal: 1, noteText: 'Header overlap', state: 'still_broken', reviewerName: 'Maya', comment: 'Still overlaps on mobile', appUrl: APP_URL })],
  ] as const

  it.each(cases)('%s includes Pinloom branding, non-empty subject/text/html', (_name, email) => {
    expect(email.subject.length).toBeGreaterThan(5)
    expect(email.text.length).toBeGreaterThan(20)
    expect(email.html).toContain('#E54D2E')
    expect(email.html).toContain('pinloom')
    expect(email.html).toContain('Morrowood Studio')
    expect(email.html).not.toMatch(/border(?:-(?:top|right|bottom|left))?:\s*\d/)
  })

  it('escapes HTML in user-provided strings to prevent XSS', () => {
    const email = workspaceInviteEmail({
      to: 'x@example.com',
      workspaceName: '<script>alert(1)</script>',
      inviterName: '<b>Eve</b>',
      role: 'ADMIN',
      url: `${APP_URL}/invite/abc`,
      expiresAt: Date.now() + 86_400_000,
    })
    expect(email.html).not.toContain('<script>alert(1)</script>')
    expect(email.html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })

  it('includes unsubscribe URLs on all 3 onboarding emails', () => {
    expect(onboardingDay1Email({ name: 'M', appUrl: APP_URL, unsubscribeUrl: UNSUB, hasProjects: true }).html).toContain(UNSUB)
    expect(onboardingDay3Email({ name: 'M', appUrl: APP_URL, unsubscribeUrl: UNSUB }).html).toContain(UNSUB)
    expect(onboardingDay7Email({ name: 'M', appUrl: APP_URL, unsubscribeUrl: UNSUB, isPro: true }).html).toContain(UNSUB)
  })

  it('mentions the 7-day refund policy in welcome & subscription emails', () => {
    const welcome = welcomeEmail({ name: 'M', workspaceName: 'Studio', appUrl: APP_URL, isSelfHosted: false, hasActivePlan: false })
    const sub = subscriptionActiveEmail({
      name: 'M',
      workspaceName: 'Studio',
      interval: 'monthly',
      periodEnd: Date.now() + 30 * 86_400_000,
      isRenewal: false,
      appUrl: APP_URL,
    })
    const lifetime = subscriptionActiveEmail({ name: 'M', workspaceName: 'Studio', interval: 'lifetime', isRenewal: false, appUrl: APP_URL })
    expect(welcome.text.toLowerCase()).toContain('7-day')
    expect(sub.text.toLowerCase()).toContain('7-day')
    expect(sub.text).toContain('$5/month')
    expect(sub.text).toMatch(/Next renewal:/)
    expect(sub.html).toContain('/refund-policy')
    expect(lifetime.text).toContain('$19 one-time')
    expect(lifetime.text.toLowerCase()).toContain('7-day')
    expect(lifetime.html).toContain('$19 one-time')
    expect(lifetime.html).toContain('/refund-policy')
  })
})
