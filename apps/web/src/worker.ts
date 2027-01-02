import handler from '@tanstack/react-start/server-entry'

import type { AppEnv } from './server/env.server'
import { processDropoffEmails } from './server/dropoff.server'
import {
  handleOAuthAuthorizationServer,
  handleOAuthProtectedResource,
} from './server/oauth.server'
import { processOnboardingEmails } from './server/onboarding.server'
import { processDueReminders, processStudioDigests } from './server/reminders.server'

export default {
  fetch(request: Request) {
    try {
      const pathname = new URL(request.url).pathname.replace(/\/+$/, '') || '/'
      if (
        pathname === '/.well-known/oauth-protected-resource' ||
        pathname === '/.well-known/oauth-protected-resource/api/mcp'
      ) {
        return handleOAuthProtectedResource(request)
      }
      if (pathname === '/.well-known/oauth-authorization-server') {
        return handleOAuthAuthorizationServer(request)
      }
    } catch {
      // Fall through to the app router.
    }
    // Pass only `request` - TanStack Start's 2nd argument is `requestOpts`, not Cloudflare (env, ctx).
    return handler.fetch(request)
  },
  async scheduled(_controller: ScheduledController, workerEnv: AppEnv, ctx: ExecutionContext) {
    ctx.waitUntil(
      Promise.allSettled([
        processOnboardingEmails(workerEnv),
        processDropoffEmails(workerEnv),
        processDueReminders(workerEnv),
        processStudioDigests(workerEnv),
      ]),
    )
  },
}
