#!/usr/bin/env node
// Runtime entrypoint for a native self-hosted Pinloom install (curl installer).
//
// Applies runtime env from the environment / pinloom.env, runs D1 migrations
// against local persisted state, and starts the Worker preview server
// (workerd via @cloudflare/vite-plugin) — no Docker, git clone, or Cloudflare account.

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '..')
const WEB_DIR = resolve(ROOT, 'apps/web')
const WORKER_CONFIG_PATH = resolve(WEB_DIR, '.cloudflare/output/v1/workers/default/worker.config.json')
const DEV_VARS_PATH = resolve(WEB_DIR, '.dev.vars')

const ENV_KEYS = [
  'APP_URL',
  'SELF_HOSTED',
  'EMAIL_FROM',
  'EMAIL_FROM_NAME',
  'RESEND_API_KEY',
  'UNSUBSCRIBE_SECRET',
  'REVIEW_TOKEN_SECRET',
  'INTEGRATION_ENCRYPTION_KEY',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'COMPOSIO_API_KEY',
  'TURNSTILE_SECRET_KEY',
  'TURNSTILE_SITE_KEY',
]

function fail(message) {
  console.error(`[pinloom] ${message}`)
  process.exit(1)
}

if (!existsSync(WORKER_CONFIG_PATH)) {
  fail(`Missing built worker config at ${WORKER_CONFIG_PATH}. Run "pnpm build" first.`)
}

const port = String(process.env.PORT || '3000').trim() || '3000'
const defaultDataDir = resolve(homedir(), '.pinloom/data')
const stateDir = resolve(process.env.PINLOOM_STATE_DIR || process.env.PINLOOM_DATA_DIR || defaultDataDir)
mkdirSync(stateDir, { recursive: true })

// Defaults for a self-hosted single-user install: every Pro feature unlocked,
// and OTP/login codes printed to the log until Resend is configured.
const runtimeEnv = {
  APP_URL: (process.env.APP_URL || `http://localhost:${port}`).trim().replace(/\/+$/, ''),
  SELF_HOSTED: (process.env.SELF_HOSTED || 'true').trim(),
  EMAIL_FROM: (process.env.EMAIL_FROM || '').trim(),
  EMAIL_FROM_NAME: (process.env.EMAIL_FROM_NAME || 'Pinloom').trim(),
}
for (const key of ENV_KEYS) {
  if (key in runtimeEnv) continue
  const value = process.env[key]
  if (typeof value === 'string' && value !== '') runtimeEnv[key] = value
}

// 1. Patch the built Worker config with runtime text bindings and drop the
// Cloudflare-only send_email binding (this host uses Resend or console logs).
const workerConfig = JSON.parse(readFileSync(WORKER_CONFIG_PATH, 'utf8'))
workerConfig.env = workerConfig.env || {}
for (const [key, value] of Object.entries(runtimeEnv)) {
  workerConfig.env[key] = { type: 'text', value }
}
delete workerConfig.env.EMAIL
writeFileSync(WORKER_CONFIG_PATH, JSON.stringify(workerConfig), 'utf8')

// 2. Mirror the same values into .dev.vars (read by the Vite Cloudflare plugin).
const devVars = Object.entries(runtimeEnv)
  .map(([key, value]) => `${key}=${JSON.stringify(value)}`)
  .join('\n')
writeFileSync(DEV_VARS_PATH, `${devVars}\n`, 'utf8')

// 3. Apply D1 migrations against the local persisted database.
const d1Id = workerConfig.env?.DB?.id
if (!d1Id) fail('Built worker config has no D1 binding id.')
const cfBin = resolve(WEB_DIR, 'node_modules/.bin/cf')
console.log('[pinloom] Applying database migrations...')
const migration = spawnSync(
  cfBin,
  ['d1', 'migrations', 'apply', d1Id, '--dir', './migrations', '--local', '--persist-to', stateDir],
  { cwd: WEB_DIR, input: 'y\n', encoding: 'utf8', stdio: ['pipe', 'inherit', 'inherit'] },
)
if (migration.status !== 0) {
  fail(`Database migrations failed (exit ${migration.status}).`)
}

const emailMode =
  runtimeEnv.RESEND_API_KEY && runtimeEnv.EMAIL_FROM ? `Resend (${runtimeEnv.EMAIL_FROM})` : 'log file'
console.log('')
console.log('  Pinloom self-hosted (MIT) is starting')
console.log(`  URL:     ${runtimeEnv.APP_URL}`)
console.log(`  Data:    ${stateDir}`)
console.log(
  `  Plan:    ${runtimeEnv.SELF_HOSTED === 'true' ? 'Self-hosted — every Pro feature unlocked' : runtimeEnv.SELF_HOSTED}`,
)
console.log(`  MCP:     ${runtimeEnv.APP_URL}/api/mcp`)
console.log(`  Agents:  ${runtimeEnv.APP_URL}/agent-instructions.md`)
console.log(`  Email:   ${emailMode}`)
if (emailMode === 'log file') {
  console.log('           Signup / login OTP codes are printed to the Pinloom log file.')
  console.log('           Set RESEND_API_KEY and EMAIL_FROM to send real email.')
}
console.log('')

// 4. Start the Vite preview server backed by workerd (Miniflare) with local bindings.
const viteBin = resolve(WEB_DIR, 'node_modules/.bin/vite')
const child = spawn(viteBin, ['preview', '--host', '0.0.0.0', '--port', port, '--strictPort'], {
  cwd: WEB_DIR,
  stdio: 'inherit',
  env: {
    ...process.env,
    PORT: port,
    PINLOOM_STATE_DIR: stateDir,
    // Hide the dev-only Local Explorer / observability endpoints in production.
    X_LOCAL_EXPLORER: 'false',
    X_LOCAL_OBSERVABILITY: 'false',
  },
})

for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    try {
      child.kill(signal)
    } catch {
      // already exited
    }
  })
}

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  else process.exit(code ?? 0)
})
