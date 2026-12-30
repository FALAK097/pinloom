import handler from '@tanstack/react-start/server-entry'

import type { AppEnv } from './server/env.server'
import { processOnboardingEmails } from './server/onboarding.server'

export default {
  fetch(request: Request) {
    // Pass only `request` — TanStack Start's 2nd argument is `requestOpts`, not Cloudflare (env, ctx).
    return handler.fetch(request)
  },
  async scheduled(_controller: ScheduledController, workerEnv: AppEnv, ctx: ExecutionContext) {
    ctx.waitUntil(processOnboardingEmails(workerEnv))
  },
}
