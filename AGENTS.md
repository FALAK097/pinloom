# AGENTS.md - Working in the Pinloom repository

Pinloom is an agent-first, open-source visual client feedback tool for web studios. Everything the browser dashboard can do is also available to AI agents through the remote MCP server and the bearer-authenticated REST API.

## Commands

```bash
pnpm install
pnpm dev            # Vite dev server + local workerd on http://localhost:3000
pnpm typecheck      # tsc --noEmit for apps/web
pnpm build          # build widget + Worker bundle
pnpm test           # vitest (apps/web/src/server/__tests__)
pnpm deploy         # build + cf deploy --prebuilt (Cloud mode; push to main auto-deploys)
node scripts/selfhost-start.mjs     # native self-host runtime (curl installer)
```

Run `pnpm typecheck && pnpm build` before finishing changes. If you add or rename a TanStack file route under `apps/web/src/routes`, run `pnpm --filter @pinloom/web build` once so `src/routeTree.gen.ts` regenerates.

## Architecture

- `apps/web` - TanStack Start / React 19 / Vite 8 app running on Cloudflare Workers (`workerd`) via `@cloudflare/vite-plugin` and `cloudflare.config.ts`.
- `packages/widget` - vanilla TypeScript Shadow DOM client widget built with esbuild into `apps/web/public/widget.js`.
- Cloudflare bindings: D1 (`env.DB`), R2 (`env.FILES`), KV (`env.CACHE`), optional Email binding (`env.EMAIL`), all declared in `cloudflare.config.ts`.
- Server modules live in `apps/web/src/server/*.server.ts`. DB helpers are in `db.server.ts`; HTTP helpers are in `http.server.ts`.
- Migrations live in `apps/web/migrations/` and must be additive.
- Marketing pages live in `apps/web/src/routes/` and `src/components/`; landing styles are in `src/styles/landing.css`.

## Self-hosting (native curl installer)

`apps/web/public/install.sh` (served at `https://pinloom.morrowoodstudio.dev/install.sh`) is the primary self-host path:

```bash
curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash
```

It installs natively into `~/.pinloom` (no Docker, no git clone, no sudo):
1. downloads a portable Node.js 22.12+ into `~/.pinloom/node` if the system lacks it,
2. installs pnpm 12.18.0 locally into `~/.pinloom/tools`,
3. downloads the source tarball (GitHub `main`) into `~/.pinloom/app` and builds it,
4. writes `~/.pinloom/pinloom.env` (`SELF_HOSTED="true"`, `APP_URL`, `PORT`, optional keys),
5. installs the `pinloom` CLI into `~/.pinloom/bin/pinloom` (symlinked at `~/.local/bin/pinloom`),
6. starts `scripts/selfhost-start.mjs` in the background with logs at `~/.pinloom/pinloom.log`.

`scripts/selfhost-start.mjs` writes runtime env into the built worker config + `.dev.vars`, applies local D1 migrations into `PINLOOM_STATE_DIR` (`~/.pinloom/data`), strips the Cloudflare `EMAIL` binding, and starts `vite preview` (workerd/Miniflare) with `persistState` pointing at `~/.pinloom/data`.

Without `RESEND_API_KEY` + `EMAIL_FROM`, emails (including OTP codes in the subject) are logged to `~/.pinloom/pinloom.log` via `[pinloom-dev-email]` (`pinloom logs`).

Do not reintroduce Docker or `git clone` as the primary self-hosting path in docs/UI; the curl installer is the default, Cloudflare deploy is optional.

## Agent-first contract (keep this true)

- **One token, whole product.** Workspace-scoped `plm_*` tokens authenticate:
  - `POST /api/mcp` (Streamable HTTP MCP, 28 tools + 3 resources + 3 prompts)
  - every authenticated route under `/api/app/*` and `GET /api/auth/me` (via `requireSession` fallback in `auth.server.ts` → `agent-auth.server.ts`)
  - private screenshots at `/api/app/screenshots?key=...`
- **Bearer tokens act as the workspace owner** and are bound to one workspace. Mutating routes must keep `isSameOrigin` checks for cookie requests, while allowing bearer requests without an `Origin` header (`hasBearerAuth`).
- **MCP tools never accept `workspaceId`.** Scope every query and mutation through `ctx.auth.workspace.id`.
- **Keep the MCP surface in sync with the product.** When you add a feature endpoint in `app-api.server.ts` / `team.server.ts`, add the matching MCP tool in `mcp.server.ts` and update:
  - `apps/web/public/agent-instructions.md`
  - `apps/web/public/openapi.json`
  - `apps/web/public/SKILL.md`
  - `apps/web/public/llms.txt` and `llms-full.txt`
  - `apps/web/public/.well-known/mcp.json`
  - `apps/web/src/routes/api/agent.ts`
  - `apps/web/src/routes/agents.tsx` (`MCP_TOOLS`) and `components/dashboard/AgentAccess.tsx`
- **Discovery must stay current**: `/agent-instructions.md`, `/openapi.json`, `/api/agent`, `/SKILL.md`, `/llms.txt`, `/llms-full.txt`, `/.well-known/mcp.json`, `/install.sh`.
- **Destructive tools** (`delete_project`, `delete_integration`, `remove_team_member`) keep `destructiveHint: true` and clear descriptions.
- **AI discovery / "Ask AI" section**: `src/components/AskAiSection.tsx` + `src/lib/ask-ai.ts` power the “Don't just take our word for it” section on `/`, `/agents`, and `/self-host`. Keep its prompt facts aligned with real pricing, self-host, and MCP capabilities.

## Tests & safety

- Server tests live in `apps/web/src/server/__tests__/` and run with `pnpm --filter @pinloom/web exec vitest run`.
- Any mutation must stay workspace-isolated and validated with Zod (`z.strictObject` for MCP tool args).
- Never commit real tokens, `.dev.vars`, or `.cloudflare/state`.
- The real Worker runtime can be tested locally with `node scripts/test-e2e.mjs` after `pnpm build`.

## Cloudflare Worker performance invariants (2027-01)

- **Review cache**: `apps/web/src/server/review-cache.server.ts` caches `GET /api/v1/review` in the colo Cache API for 20 s. Any new mutation that changes notes, review links, project name/branding, or note messages MUST call `invalidateReviewCacheByToken` or `invalidateReviewCacheForProject` (see `review-api.server.ts`, `app-api.server.ts`, `mcp.server.ts`). Never cache non-200 responses; helper functions are safe no-ops when `caches.default` is unavailable (Node tests / self-host).
- **Delivery**: `deliverRound` on note ingest is scheduled with `waitUntil` (from `cloudflare:workers`) and errors are logged, not thrown; do not re-await it inline in the 201 response. The vitest `cloudflare:workers` mock in `src/server/__tests__/mock-cf-workers.ts` exports a `waitUntil` stub.
- **MCP**: `tools/list`, `resources/list`, `resources/templates/list` and `prompts/list` results are pre-serialised once at module scope in `mcp.server.ts`; update those constants if the list payloads ever become per-caller. `tools/call` and auth stay per-request.
- **Public review endpoints** have best-effort per-isolate limiters (`createRateLimiter` in `review-api.server.ts`, GET 300/min, POST 60/min, screenshot 240/min). These are not global quotas; use a Workers rate-limiting binding or DO token bucket for real limits.
- **`apps/web/public/_headers`** caches `/widget.js` and `/widget-capture.js` for 1 h plus `stale-while-revalidate=86400`. Keep `max-age` short enough that widget releases propagate, or version filenames before making them immutable.
- Verify with `pnpm typecheck`, `pnpm test`, `pnpm build` before finishing.
