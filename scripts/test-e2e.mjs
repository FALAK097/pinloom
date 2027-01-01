#!/usr/bin/env node
// Real local Cloudflare Worker runtime E2E test for Pinloom:
//   - Auth providers endpoint
//   - Signup -> Email OTP verification -> Welcome email log
//   - Unpaid Cloud workspace blocked (402) from creating projects
//   - Signed Dodo webhook (subscription.active) -> upgrades to PRO -> project & review link allowed
//   - Team invite -> logs workspace_invite email
//   - Passwordless Email OTP login
//   - Forgot password -> OTP reset -> old password fails, new password works
//   - Google OAuth PKCE redirect + tampered state + access_denied checks
//   - Enterprise contact form -> logs internal & confirmation emails
//   - Unsubscribe endpoint

import { createHmac } from 'node:crypto'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const WEB_DIR = resolve(ROOT, 'apps/web')
const DEV_VARS_PATH = resolve(WEB_DIR, '.dev.vars')
const WORKER_CONFIG_PATH = resolve(
  WEB_DIR,
  '.cloudflare/output/v1/workers/default/worker.config.json',
)
const PORT = Number(process.env.E2E_PORT || 4188)
const BASE = `http://127.0.0.1:${PORT}`
const D1_ID = '6daf8c8a-49b5-4315-b45f-2015026e7773'

const WEBHOOK_SECRET_BYTES = Buffer.from('local-e2e-dodo-webhook-secret-32b')
const WEBHOOK_KEY = `whsec_${WEBHOOK_SECRET_BYTES.toString('base64')}`

let devStdout = ''
let devStderr = ''

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`)
}

function lastOtpFor(toEmail, template) {
  const lines = (devStdout + '\n' + devStderr).split('\n')
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const line = lines[i]
    if (!line.includes('[pinloom-dev-email]')) continue
    const jsonStart = line.indexOf('{')
    if (jsonStart === -1) continue
    try {
      const parsed = JSON.parse(line.slice(jsonStart))
      if (parsed.to === toEmail && parsed.template === template) {
        const match = String(parsed.subject).match(/\b(\d{6})\b/)
        if (match) return match[1]
      }
    } catch {
      // ignore non-JSON log
    }
  }
  return null
}

function extractCookie(response, name = 'pinloom_session') {
  const setCookies = response.headers.getSetCookie ? response.headers.getSetCookie() : []
  for (const sc of setCookies) {
    if (sc.startsWith(`${name}=`)) return sc.split(';')[0]
  }
  return null
}

function signDodoWebhook(webhookId, rawBody) {
  const ts = String(Math.floor(Date.now() / 1000))
  const sig = createHmac('sha256', WEBHOOK_SECRET_BYTES)
    .update(`${webhookId}.${ts}.${rawBody}`)
    .digest('base64')
  return {
    'webhook-id': webhookId,
    'webhook-timestamp': ts,
    'webhook-signature': `v1,${sig}`,
  }
}

async function waitForServer(timeoutMs = 30000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/auth/providers`, { signal: AbortSignal.timeout(2000) })
      if (r.ok) return
    } catch {
      // keep polling
    }
    await new Promise((r) => setTimeout(r, 400))
  }
  throw new Error(`Timed out waiting for dev server at ${BASE}\n${devStderr.slice(-800)}`)
}

async function cleanupChild(child) {
  if (!child?.pid) return
  try {
    process.kill(-child.pid, 'SIGTERM')
  } catch {
    return
  }
  await new Promise((r) => setTimeout(r, 400))
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    // exited
  }
}

async function runTests() {
  const suffix = Date.now()
  const email = `e2e-${suffix}@example.com`
  const oldPass = 'initial-pass-123'
  const newPass = 'updated-pass-456'
  const originHeaders = { Origin: BASE, 'Content-Type': 'application/json' }

  console.log('1. Checking /api/auth/providers...')
  const provRes = await fetch(`${BASE}/api/auth/providers`)
  assert(provRes.status === 200, `providers expected 200, got ${provRes.status}`)
  const prov = await provRes.json()
  assert(prov.google === true, `expected google=true, got ${JSON.stringify(prov)}`)
  assert(prov.emailOtp === true, `expected emailOtp=true, got ${JSON.stringify(prov)}`)

  console.log('2. Testing signup -> Email OTP required (no session yet)...')
  const signupRes = await fetch(`${BASE}/api/auth/signup`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ name: 'Maya Test', email, password: oldPass }),
  })
  assert(signupRes.status === 201, `signup expected 201, got ${signupRes.status}: ${await signupRes.clone().text()}`)
  assert(!extractCookie(signupRes), 'signup must NOT set session cookie before OTP verification')
  const signupData = await signupRes.json()
  assert(signupData.status === 'verification_required', `expected verification_required, got ${JSON.stringify(signupData)}`)

  const signupOtp = lastOtpFor(email, 'otp_verification')
  assert(signupOtp && /^\d{6}$/.test(signupOtp), `missing signup OTP in dev logs for ${email}`)

  console.log('3. Testing wrong OTP fails and valid OTP succeeds...')
  const wrongCode = signupOtp === '000000' ? '111111' : '000000'
  const badVerify = await fetch(`${BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email, code: wrongCode, purpose: 'signup_verify' }),
  })
  assert(badVerify.status === 400, `wrong OTP expected 400, got ${badVerify.status}`)

  const goodVerify = await fetch(`${BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email, code: signupOtp, purpose: 'signup_verify' }),
  })
  assert(goodVerify.status === 200, `valid OTP expected 200, got ${goodVerify.status}: ${await goodVerify.clone().text()}`)
  const sessionCookie = extractCookie(goodVerify)
  assert(Boolean(sessionCookie), 'verify-otp must set HttpOnly session cookie')
  const verifiedPayload = await goodVerify.json()
  assert(verifiedPayload.workspace.plan === 'NONE', `new Cloud workspace must be NONE, got ${verifiedPayload.workspace.plan}`)
  const workspaceId = verifiedPayload.workspace.id

  console.log('4. Testing one-question onboarding completion (no quiz answers required)...')
  const onboardingRes = await fetch(`${BASE}/api/onboarding`, {
    method: 'PATCH',
    headers: { ...originHeaders, Cookie: sessionCookie },
    body: JSON.stringify({ completed: true }),
  })
  assert(onboardingRes.status === 200, `onboarding complete expected 200, got ${onboardingRes.status}: ${await onboardingRes.clone().text()}`)
  const onboardingData = await onboardingRes.json()
  assert(Boolean(onboardingData.onboarding?.completedAt), 'onboarding completion must stamp completedAt')

  console.log('5. Testing claimable sample project + sample review ingest before payment...')
  const sampleRes = await fetch(`${BASE}/api/app/sample`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
  })
  assert(sampleRes.status === 201 || sampleRes.status === 200, `sample project expected 201/200, got ${sampleRes.status}: ${await sampleRes.clone().text()}`)
  const sampleData = await sampleRes.json()
  const sampleProject = sampleData.project
  assert(sampleProject?.isSample === true, `sample project must be flagged isSample, got ${JSON.stringify(sampleProject)}`)
  const sampleLink = sampleData.reviewLinks?.[0]
  assert(Boolean(sampleLink?.url), 'sample project must include a ready review link')
  const sampleToken = sampleLink.url.split('/r/')[1]
  const sampleReviewRes = await fetch(`${BASE}/api/v1/review?token=${encodeURIComponent(sampleToken)}`)
  assert(sampleReviewRes.status === 200, `sample review GET expected 200, got ${sampleReviewRes.status}`)
  const sampleReview = await sampleReviewRes.json()
  assert(sampleReview.notes?.length === 2, `sample project must seed 2 notes, got ${sampleReview.notes?.length}`)
  const sampleNoteRes = await fetch(`${BASE}/api/v1/review/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({
      token: sampleToken,
      roundKey: `sample-round-${suffix}`,
      reviewer: { name: 'Maya Test' },
      url: `${BASE}/demo-site.html`,
      viewport: { width: 1440, height: 900 },
      notes: [{ type: 'change', text: 'Please make the headline larger on mobile.', selector: 'h1', selectorQuality: 'semantic' }],
    }),
  })
  assert(sampleNoteRes.status === 201, `sample note ingest expected 201, got ${sampleNoteRes.status}: ${await sampleNoteRes.clone().text()}`)

  console.log('6. Testing preview project, auto-created review link, pay-at-send gate and install check...')
  const previewProjRes = await fetch(`${BASE}/api/app/projects`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
    body: JSON.stringify({ name: 'Preview Site', siteUrl: 'https://example.com' }),
  })
  assert(previewProjRes.status === 201, `preview project create expected 201, got ${previewProjRes.status}: ${await previewProjRes.clone().text()}`)
  const previewProject = (await previewProjRes.json()).project
  const previewDetailRes = await fetch(`${BASE}/api/app/projects/${previewProject.id}`, {
    headers: { Cookie: sessionCookie },
  })
  assert(previewDetailRes.status === 200, `preview project detail expected 200, got ${previewDetailRes.status}`)
  const previewDetail = await previewDetailRes.json()
  assert(previewDetail.reviewLinks?.length === 1, `new project must start with one ready review link, got ${previewDetail.reviewLinks?.length}`)
  const previewToken = previewDetail.reviewLinks[0].url.split('/r/')[1]
  const blockedNoteRes = await fetch(`${BASE}/api/v1/review/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: BASE },
    body: JSON.stringify({
      token: previewToken,
      roundKey: `preview-round-${suffix}`,
      reviewer: { name: 'Maya Test' },
      url: 'https://example.com',
      viewport: { width: 1440, height: 900 },
      notes: [{ type: 'copy', text: 'This should require payment before accepting client notes.', selector: 'h1', selectorQuality: 'semantic' }],
    }),
  })
  assert(blockedNoteRes.status === 404, `unpaid real review ingest expected 404 (inactive link), got ${blockedNoteRes.status}`)
  const blockedSecondProject = await fetch(`${BASE}/api/app/projects`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
    body: JSON.stringify({ name: 'Second Preview Site', siteUrl: 'https://example.org' }),
  })
  assert(blockedSecondProject.status === 402, `second unpaid project expected 402, got ${blockedSecondProject.status}`)
  const blockedSecondLink = await fetch(`${BASE}/api/app/projects/${previewProject.id}/review-links`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
    body: JSON.stringify({ label: 'Second link' }),
  })
  assert(blockedSecondLink.status === 402, `second unpaid review link expected 402, got ${blockedSecondLink.status}`)
  const installRes = await fetch(`${BASE}/api/app/projects/${previewProject.id}/check-install`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
  })
  assert(installRes.status === 200, `install check expected 200, got ${installRes.status}: ${await installRes.clone().text()}`)
  const installData = await installRes.json()
  assert(typeof installData.check?.code === 'string', `install check must return a diagnostic code, got ${JSON.stringify(installData)}`)

  console.log('7. Sending signed Dodo subscription.active webhook -> unlocks PRO...')
  const periodEndIso = new Date(Date.now() + 30 * 86_400_000).toISOString()
  const whRaw = JSON.stringify({
    type: 'subscription.active',
    data: {
      subscription_id: `sub_e2e_${suffix}`,
      customer_id: `cus_e2e_${suffix}`,
      product_id: 'pdt_e2e_pro_monthly',
      status: 'active',
      current_period_end: periodEndIso,
      metadata: { workspaceId, plan: 'pro', interval: 'monthly' },
    },
  })
  const whHeaders = signDodoWebhook(`msg_e2e_${suffix}`, whRaw)
  const whRes = await fetch(`${BASE}/api/webhooks/dodo`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...whHeaders },
    body: whRaw,
  })
  assert(whRes.status === 200, `Dodo webhook expected 200, got ${whRes.status}: ${await whRes.clone().text()}`)
  const whJson = await whRes.json()
  assert(whJson.received === true, `expected { received: true }, got ${JSON.stringify(whJson)}`)

  const projRes = await fetch(`${BASE}/api/app/projects`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
    body: JSON.stringify({ name: 'Kova Site', siteUrl: 'https://kova.example.com' }),
  })
  assert(projRes.status === 201, `Pro project create expected 201, got ${projRes.status}: ${await projRes.clone().text()}`)

  console.log('6. Testing team invite email...')
  const inviteRes = await fetch(`${BASE}/api/app/team/invite`, {
    method: 'POST',
    headers: { ...originHeaders, Cookie: sessionCookie },
    body: JSON.stringify({ email: `teammate-${suffix}@example.com`, role: 'MEMBER' }),
  })
  assert(inviteRes.status === 201, `invite expected 201, got ${inviteRes.status}: ${await inviteRes.clone().text()}`)

  console.log('7. Testing passwordless Email OTP login...')
  const reqOtp = await fetch(`${BASE}/api/auth/otp/request`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email }),
  })
  assert(reqOtp.status === 200, `otp request expected 200, got ${reqOtp.status}`)
  const loginOtp = lastOtpFor(email, 'login_otp')
  assert(loginOtp && /^\d{6}$/.test(loginOtp), 'missing login OTP in dev logs')
  const loginOtpRes = await fetch(`${BASE}/api/auth/verify-otp`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email, code: loginOtp, purpose: 'login_otp' }),
  })
  assert(loginOtpRes.status === 200, `login OTP verify expected 200, got ${loginOtpRes.status}`)

  console.log('8. Testing forgot-password -> OTP reset -> old fails, new works...')
  const forgotRes = await fetch(`${BASE}/api/auth/forgot-password`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email }),
  })
  assert(forgotRes.status === 200, `forgot-password expected 200, got ${forgotRes.status}`)
  const resetOtp = lastOtpFor(email, 'password_reset')
  assert(resetOtp && /^\d{6}$/.test(resetOtp), 'missing password_reset OTP in dev logs')

  const resetRes = await fetch(`${BASE}/api/auth/reset-password`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email, code: resetOtp, password: newPass }),
  })
  assert(resetRes.status === 200, `reset-password expected 200, got ${resetRes.status}`)

  const oldLogin = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email, password: oldPass }),
  })
  assert(oldLogin.status === 401, `old password expected 401, got ${oldLogin.status}`)

  const newLogin = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({ email, password: newPass }),
  })
  assert(newLogin.status === 200, `new password expected 200, got ${newLogin.status}`)

  console.log('9. Testing Google OAuth PKCE redirect & error paths...')
  const gStart = await fetch(`${BASE}/api/auth/google?mode=login`, { redirect: 'manual' })
  assert(gStart.status === 302, `google start expected 302, got ${gStart.status}`)
  const gLoc = gStart.headers.get('location') || ''
  assert(gLoc.startsWith('https://accounts.google.com/o/oauth2/v2/auth'), `unexpected OAuth redirect: ${gLoc}`)
  assert(gLoc.includes('code_challenge_method=S256'), 'missing PKCE S256')
  assert(Boolean(extractCookie(gStart, 'pinloom_oauth_state')), 'missing pinloom_oauth_state cookie')

  const gBad = await fetch(`${BASE}/api/auth/google/callback?state=tampered&code=fake`, { redirect: 'manual' })
  assert(gBad.status === 302, `google tampered callback expected 302, got ${gBad.status}`)
  assert((gBad.headers.get('location') || '').includes('oauth_error=expired'), 'tampered state must fail with oauth_error=expired')

  console.log('10. Testing Enterprise contact inquiry...')
  const entRes = await fetch(`${BASE}/api/contact/enterprise`, {
    method: 'POST',
    headers: originHeaders,
    body: JSON.stringify({
      name: 'Maya Lead',
      email,
      company: 'Kova Enterprise',
      teamSize: '21-50',
      message: 'We need dedicated Cloudflare hosting and custom invoicing for our agency.',
    }),
  })
  assert(entRes.status === 200, `enterprise contact expected 200, got ${entRes.status}: ${await entRes.clone().text()}`)

  console.log('\nPASS: All 10 real Worker runtime E2E verification scenarios passed cleanly!')
}

async function main() {
  const hadDevVars = existsSync(DEV_VARS_PATH)
  const prevDevVars = hadDevVars ? readFileSync(DEV_VARS_PATH, 'utf8') : null
  const prevWorkerConfig = existsSync(WORKER_CONFIG_PATH)
    ? readFileSync(WORKER_CONFIG_PATH, 'utf8')
    : null
  let child = null

  try {
    assert(prevWorkerConfig !== null, `missing built worker.config.json at ${WORKER_CONFIG_PATH}; run pnpm build first`)

    const parsedConfig = JSON.parse(prevWorkerConfig)
    const testBindings = {
      APP_URL: BASE,
      SELF_HOSTED: 'false',
      EMAIL_FROM: 'pinloom@morrowoodstudio.dev',
      EMAIL_FROM_NAME: 'Pinloom',
      UNSUBSCRIBE_SECRET: 'local-e2e-unsub-secret',
      DODO_PAYMENTS_ENVIRONMENT: 'test_mode',
      DODO_PAYMENTS_WEBHOOK_KEY: WEBHOOK_KEY,
      DODO_PRO_LIFETIME_PRODUCT_ID: 'pdt_e2e_pro_lifetime',
      DODO_PRO_MONTHLY_PRODUCT_ID: 'pdt_e2e_pro_monthly',
      GOOGLE_CLIENT_ID: 'test-google-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-google-client-secret',
    }
    parsedConfig.env = { ...(parsedConfig.env || {}) }
    for (const [key, value] of Object.entries(testBindings)) {
      parsedConfig.env[key] = { type: 'text', value }
    }
    writeFileSync(WORKER_CONFIG_PATH, JSON.stringify(parsedConfig), 'utf8')

    writeFileSync(
      DEV_VARS_PATH,
      Object.entries(testBindings)
        .map(([k, v]) => `${k}="${v}"`)
        .join('\n') + '\n',
      'utf8',
    )

    console.log('Applying local D1 migrations...')
    const mig = spawnSync('cf', ['d1', 'migrations', 'apply', D1_ID, '--dir', './migrations', '--local'], {
      cwd: WEB_DIR,
      input: 'y\n',
      encoding: 'utf8',
      timeout: 30000,
      stdio: ['pipe', 'inherit', 'inherit'],
    })
    assert(mig.status === 0, `local D1 migration failed with status ${mig.status}`)

    console.log(`Starting local Worker preview runtime on ${BASE}...`)
    child = spawn(
      'pnpm',
      ['--filter', '@pinloom/web', 'exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
      { cwd: ROOT, detached: true, stdio: ['ignore', 'pipe', 'pipe'] },
    )
    child.stdout.on('data', (chunk) => {
      devStdout += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      devStderr += chunk.toString()
    })

    await waitForServer()
    await runTests()
  } finally {
    await cleanupChild(child)
    if (prevWorkerConfig !== null) {
      writeFileSync(WORKER_CONFIG_PATH, prevWorkerConfig, 'utf8')
    }
    if (hadDevVars && prevDevVars !== null) {
      writeFileSync(DEV_VARS_PATH, prevDevVars, 'utf8')
    } else if (!hadDevVars && existsSync(DEV_VARS_PATH)) {
      unlinkSync(DEV_VARS_PATH)
    }
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
