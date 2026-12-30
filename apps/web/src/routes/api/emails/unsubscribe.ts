import { createFileRoute } from '@tanstack/react-router'

import { dbRun } from '../../../server/db.server'
import { verifyUnsubscribeToken } from '../../../server/email.server'
import { env, getAppUrl } from '../../../server/env.server'
import { jsonResponse } from '../../../server/http.server'

function htmlPage(title: string, body: string, status = 200): Response {
  const appUrl = getAppUrl()
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex,nofollow" />
  <title>${title} | Pinloom</title>
  <style>
    body{margin:0;padding:48px 16px;background:#FAF8F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#141312;display:flex;justify-content:center}
    main{max-width:460px;width:100%;background:#fff;border:1px solid #E5E2DF;border-radius:16px;padding:32px}
    .brand{display:inline-flex;align-items:center;gap:8px;font-weight:700;margin-bottom:20px}
    .dot{width:24px;height:24px;border-radius:6px;background:#E54D2E;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:13px}
    h1{margin:0 0 10px;font-size:22px;letter-spacing:-0.02em}
    p{margin:0 0 20px;font-size:15px;line-height:1.55;color:#504B46}
    a.btn{display:inline-block;padding:10px 18px;border-radius:10px;background:#E54D2E;color:#fff;text-decoration:none;font-weight:600;font-size:14px}
  </style>
</head>
<body>
  <main>
    <div class="brand"><span class="dot">P</span>pinloom</div>
    <h1>${title}</h1>
    <p>${body}</p>
    <a class="btn" href="${appUrl}/">Back to Pinloom</a>
  </main>
</body>
</html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } },
  )
}

async function handleUnsubscribe(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const token = (url.searchParams.get('token') ?? '').trim()
  const wantsJson = (request.headers.get('accept') ?? '').includes('application/json')

  const verified = token ? await verifyUnsubscribeToken(token, env) : null
  if (!verified) {
    if (wantsJson) return jsonResponse({ ok: false, error: 'invalid_token' }, 400)
    return htmlPage(
      'Invalid unsubscribe link',
      'This unsubscribe link is expired or invalid. If you need help updating email preferences, email hello@morrowoodstudio.dev.',
      400,
    )
  }

  await dbRun(
    'UPDATE users SET marketing_unsubscribed_at = COALESCE(marketing_unsubscribed_at, ?) WHERE id = ?',
    Date.now(),
    verified.userId,
  )

  if (wantsJson) return jsonResponse({ ok: true, unsubscribed: true })
  return htmlPage(
    'You are unsubscribed',
    'We stopped onboarding tip emails for your account. Important security and billing emails will still be delivered.',
  )
}

export const Route = createFileRoute('/api/emails/unsubscribe')({
  server: {
    handlers: {
      GET: ({ request }) => handleUnsubscribe(request),
      POST: ({ request }) => handleUnsubscribe(request),
    },
  },
})
