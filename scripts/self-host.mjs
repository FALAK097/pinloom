#!/usr/bin/env node
// Interactive self-hosting wizard for Pinloom (zero external dependencies).
// Usage: pnpm run self-host

import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'

const ROOT = resolve(import.meta.dirname, '..')
const WEB_DIR = resolve(ROOT, 'apps/web')

function run(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, {
    cwd: options.cwd ?? WEB_DIR,
    stdio: options.capture ? 'pipe' : 'inherit',
    encoding: 'utf8',
    input: options.input,
  })
  return result
}

async function main() {
  const rl = createInterface({ input: stdin, output: stdout })
  try {
    console.log('\nPinloom Self-Host Setup Wizard (MIT Edition · $0)\n')
    console.log('This wizard creates Cloudflare resources, writes apps/web/cloudflare.config.ts')
    console.log('with SELF_HOSTED="true" (unlocking all Pro features), applies D1 migrations, and deploys.\n')

    // 1. Check cf CLI
    const cfCheck = run('cf', ['--version'], { capture: true })
    if (cfCheck.status !== 0) {
      console.error('Error: `cf` CLI not found. Install it or run `pnpm install` first.')
      process.exit(1)
    }
    console.log(`Found Cloudflare CLI: ${cfCheck.stdout.trim()}`)

    const workerName = (await rl.question('Worker name [pinloom]: ')).trim() || 'pinloom'
    const domain = (await rl.question('Custom domain (e.g. feedback.example.com): ')).trim()
    if (!domain) {
      console.error('A custom domain is required for cookies, review links, and OAuth callbacks.')
      process.exit(1)
    }
    const emailFrom = (await rl.question(`Sender email on your verified domain [pinloom@${domain}]: `)).trim() || `pinloom@${domain}`
    const emailFromName = (await rl.question('Sender display name [Pinloom]: ')).trim() || 'Pinloom'
    const dbName = (await rl.question('D1 database name [pinloom-db]: ')).trim() || 'pinloom-db'
    const existingDbId = (await rl.question('Existing D1 database ID (leave blank to create): ')).trim()
    const r2Name = (await rl.question('R2 bucket name [pinloom-screenshots]: ')).trim() || 'pinloom-screenshots'
    const existingKvId = (await rl.question('Existing KV namespace ID (leave blank to create): ')).trim()

    let dbId = existingDbId
    if (!dbId) {
      console.log(`\nCreating D1 database "${dbName}"...`)
      const out = run('cf', ['d1', 'databases', 'create', '--name', dbName], { capture: true })
      console.log(out.stdout || out.stderr)
      const match = (out.stdout + out.stderr).match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i)
      dbId = match ? match[0] : (await rl.question('Paste the created D1 database UUID: ')).trim()
    }

    console.log(`\nEnsuring R2 bucket "${r2Name}" exists...`)
    run('cf', ['r2', 'buckets', 'create', '--name', r2Name])

    let kvId = existingKvId
    if (!kvId) {
      console.log('\nCreating KV namespace "pinloom-cache"...')
      const out = run('cf', ['kv', 'namespaces', 'create', '--title', `${workerName}-cache`], { capture: true })
      console.log(out.stdout || out.stderr)
      const match = (out.stdout + out.stderr).match(/[0-9a-f]{32}/i)
      kvId = match ? match[0] : (await rl.question('Paste the created KV namespace ID: ')).trim()
    }

    const appUrl = `https://${domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '')}`
    const cleanDomain = domain.replace(/^https?:\/\//i, '').replace(/\/+$/, '')

    const configContent = `import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: ${JSON.stringify(workerName)},
		compatibilityDate: "2026-12-28",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./src/worker.ts",
		domains: [${JSON.stringify(cleanDomain)}],
		workersDev: false,
		previewUrls: false,
		observability: {
			enabled: true,
		},
		triggers: [triggers.scheduled({ schedule: "0 * * * *" })],
		env: {
			APP_URL: bindings.text(${JSON.stringify(appUrl)}),
			SELF_HOSTED: bindings.text("true"),
			EMAIL_FROM: bindings.text(${JSON.stringify(emailFrom)}),
			EMAIL_FROM_NAME: bindings.text(${JSON.stringify(emailFromName)}),
			DB: bindings.d1({
				name: ${JSON.stringify(dbName)},
				id: ${JSON.stringify(dbId)},
			}),
			FILES: bindings.r2({ name: ${JSON.stringify(r2Name)} }),
			CACHE: bindings.kv({ id: ${JSON.stringify(kvId)} }),
			EMAIL: bindings.sendEmail(),
		},
	},
});
`
    const configPath = resolve(WEB_DIR, 'cloudflare.config.ts')
    writeFileSync(configPath, configContent, 'utf8')
    console.log(`\nWrote ${configPath}`)

    console.log('\nApplying D1 migrations...')
    const mig = run('cf', ['d1', 'migrations', 'apply', dbId, '--dir', './migrations'])
    if (mig.status !== 0) {
      console.error('Migration failed. Fix the issue above and re-run migrations manually.')
      process.exit(1)
    }

    const configureSecrets = (await rl.question('\nSet optional secrets now (Google OAuth / Resend / Composio)? [y/N]: ')).trim().toLowerCase()
    if (configureSecrets === 'y' || configureSecrets === 'yes') {
      for (const [key, prompt] of [
        ['GOOGLE_CLIENT_ID', 'Google OAuth Client ID (blank to skip): '],
        ['GOOGLE_CLIENT_SECRET', 'Google OAuth Client Secret (blank to skip): '],
        ['RESEND_API_KEY', 'Resend API key if not using CF Email Service (blank to skip): '],
        ['COMPOSIO_API_KEY', 'Composio API key (blank to skip): '],
        ['UNSUBSCRIBE_SECRET', 'Random unsubscribe signing secret (blank to skip): '],
      ]) {
        const val = (await rl.question(prompt)).trim()
        if (val) {
          run('cf', ['workers', 'secrets', 'update', key, '--worker', workerName], { input: val })
        }
      }
    }

    const deployNow = (await rl.question('\nBuild and deploy now? [Y/n]: ')).trim().toLowerCase()
    if (deployNow !== 'n' && deployNow !== 'no') {
      const deploy = run('pnpm', ['deploy'], { cwd: ROOT })
      if (deploy.status === 0) {
        console.log(`\nDone! Pinloom is live at ${appUrl} with all Pro features unlocked (MIT self-hosted).`)
      }
    } else {
      console.log(`\nConfiguration ready. Run \`pnpm deploy\` from ${ROOT} whenever you're ready.`)
    }
  } finally {
    rl.close()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
