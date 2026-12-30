import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { emailSchema } from '../../../server/auth.server'
import {
  enterpriseConfirmationEmail,
  enterpriseInquiryEmail,
} from '../../../server/email-templates.server'
import { sendPlatformEmail } from '../../../server/email.server'
import { env, getAppUrl } from '../../../server/env.server'
import {
  createRateLimiter,
  errorResponse,
  isSameOrigin,
  jsonResponse,
  parseWith,
  readJson,
  toErrorResponse,
} from '../../../server/http.server'
import { site } from '../../../lib/site'

const allowAttempt = createRateLimiter(15 * 60_000, 5)

const enterpriseSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(100, 'Name is too long.'),
  email: emailSchema,
  company: z.string().trim().min(1, 'Enter your company or studio name.').max(120, 'Company name is too long.'),
  teamSize: z.enum(['1-5', '6-20', '21-50', '50+']),
  message: z.string().trim().min(10, 'Tell us a bit about what you need (10+ characters).').max(3000, 'Message is too long.'),
})

async function handleEnterpriseContact(request: Request): Promise<Response> {
  try {
    if (!isSameOrigin(request, getAppUrl())) {
      return errorResponse(403, 'invalid_origin', 'Invalid request origin.')
    }
    const ip = request.headers.get('cf-connecting-ip') || 'local'
    if (!allowAttempt(`enterprise:${ip}`)) {
      return errorResponse(429, 'rate_limited', 'Too many requests. Please try again in a few minutes.')
    }

    const body = parseWith(enterpriseSchema, await readJson(request, 16 * 1024))
    const submittedAt = Date.now()
    const appUrl = getAppUrl()

    const internalEmail = enterpriseInquiryEmail({
      name: body.name,
      email: body.email,
      company: body.company,
      teamSize: body.teamSize,
      message: body.message,
      submittedAt,
    })

    const sent = await sendPlatformEmail(env, {
      to: site.email,
      replyTo: body.email,
      subject: internalEmail.subject,
      html: internalEmail.html,
      text: internalEmail.text,
      template: 'enterprise_inquiry',
    })

    if (!sent.ok) {
      return errorResponse(503, 'email_unavailable', `We could not send your inquiry right now. Please email ${site.email} directly.`)
    }

    const confirmation = enterpriseConfirmationEmail({
      name: body.name,
      company: body.company,
      appUrl,
    })
    await sendPlatformEmail(env, {
      to: body.email,
      subject: confirmation.subject,
      html: confirmation.html,
      text: confirmation.text,
      template: 'enterprise_confirmation',
    }).catch(() => {
      // Do not fail the lead submission if confirmation send encounters a transient error.
    })

    return jsonResponse({ ok: true })
  } catch (error) {
    return toErrorResponse(error)
  }
}

export const Route = createFileRoute('/api/contact/enterprise')({
  server: {
    handlers: {
      POST: ({ request }) => handleEnterpriseContact(request),
    },
  },
})
