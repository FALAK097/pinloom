# Self-Hosting Pinloom (Free Forever · MIT)

Pinloom is 100% open source under the **MIT License**. Self-hosted mode sets `SELF_HOSTED="true"`, which **unlocks every Pro feature with no billing paywall, license key, or seat limit**:

- Unlimited client websites & review links
- Unlimited notes & automatic page screenshots (stored in private object storage)
- Unlimited team members & shared studio inbox
- Direct Email, Slack, Google Chat & Composio OAuth integrations
- Markdown fix packets, 23-tool Streamable HTTP MCP server (`/api/mcp`), MCP resources + prompts, and full bearer-authenticated REST API (`/api/app/*`)
- Badge removal enabled

> Prefer managed hosting? Pinloom Cloud Pro is **$10/month** or **$70/year** (with a **7-day full refund policy** from payment) and handles updates, backups, and support for you.

---

## Option 1: One curl command (Recommended · no Docker, no git clone)

Requires **macOS or Linux** with `curl` and `tar`. No Docker, no git clone, no Cloudflare account, no sudo, and no manual Node/pnpm setup — the installer downloads Node.js 22.12+ locally if your system doesn't already have it.

```bash
curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | bash
```

Open **http://localhost:3000**, sign up, and create a workspace token in **Settings → Agent access**.

The installer:
- downloads Pinloom into `~/.pinloom/app` and builds it (no `git clone`)
- downloads a portable Node.js into `~/.pinloom/node` if your machine has no Node.js 22.12+
- installs pnpm 12.18.0 into `~/.pinloom/tools` without sudo
- writes config to `~/.pinloom/pinloom.env` with `SELF_HOSTED="true"` (all Pro features unlocked)
- stores the database, screenshots, and KV state in `~/.pinloom/data`
- applies all SQL migrations automatically on every start
- starts in the background on port 3000 and waits until health check passes
- installs the `pinloom` CLI at `~/.pinloom/bin/pinloom` (symlinked to `~/.local/bin/pinloom`)
- serves the full MCP server at `/api/mcp`, REST API at `/api/app/*`, OpenAPI at `/openapi.json`, and agent guide at `/agent-instructions.md`

### Manage it

```bash
pinloom status     # running state + health check
pinloom logs       # follow logs (OTP codes appear here until Resend is set)
pinloom restart    # restart after editing ~/.pinloom/pinloom.env
pinloom stop
pinloom start
pinloom url
pinloom env        # prints ~/.pinloom/pinloom.env
pinloom upgrade    # re-run the installer, keeping data + config
```

If `~/.local/bin` isn't on your `PATH`, run `~/.pinloom/bin/pinloom` directly or add `export PATH="$HOME/.local/bin:$PATH"` to your shell profile.

### Custom port or public URL

Pass env vars on the first install:

```bash
curl -fsSL https://pinloom.morrowoodstudio.dev/install.sh | \
  PINLOOM_PORT=8080 PINLOOM_APP_URL=http://localhost:8080 bash
```

Or edit `~/.pinloom/pinloom.env` later and run `pinloom restart`:

```ini
APP_URL="https://feedback.yourdomain.com"
PORT="3000"
SELF_HOSTED="true"
```

### Email & OTP

Signup requires 6-digit email OTP verification. With no email provider configured, Pinloom prints every email — including the OTP code in the subject line — to the log:

```bash
pinloom logs
```

To send real email, put these in `~/.pinloom/pinloom.env` (or pass them on first install) and run `pinloom restart`:

```ini
RESEND_API_KEY="re_your_key"
EMAIL_FROM="Pinloom <pinloom@yourdomain.com>"
EMAIL_FROM_NAME="Pinloom"
```

### Custom domain & HTTPS

Put Caddy, Nginx, Traefik, or any reverse proxy in front of `127.0.0.1:3000` and set `APP_URL` to the public https URL, then `pinloom restart`:

```
feedback.yourdomain.com {
  reverse_proxy 127.0.0.1:3000
}
```

If you enable Google sign-in, add `https://<your-domain>/api/auth/google/callback` as an authorized redirect URI in Google Cloud Console.

### Configuration reference (`~/.pinloom/pinloom.env`)

| Variable | Default | Purpose |
|---|---|---|
| `APP_URL` | `http://localhost:3000` | Public origin used in review links, OAuth callbacks, email links, and widget snippets |
| `PORT` | `3000` | HTTP listen port |
| `SELF_HOSTED` | `true` | Unlocks every Pro feature with no billing |
| `RESEND_API_KEY` | — | Optional Resend API key for real email delivery |
| `EMAIL_FROM` | — | Verified sender address (required for Resend) |
| `EMAIL_FROM_NAME` | `Pinloom` | Sender display name |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | — | Optional Google OAuth PKCE sign-in |
| `COMPOSIO_API_KEY` | — | Optional Composio OAuth app connections |
| `UNSUBSCRIBE_SECRET` | fallback | Optional HMAC secret for unsubscribe links |

### Upgrading

```bash
pinloom upgrade
```

Or re-run the install command. It rebuilds the latest source into `~/.pinloom/app`, preserves `~/.pinloom/data` and `~/.pinloom/pinloom.env`, runs migrations, and restarts automatically.

Install locations:

| Path | Purpose |
|---|---|
| `~/.pinloom/app` | Built Pinloom application |
| `~/.pinloom/data` | Persisted D1 database, R2 screenshots, KV state |
| `~/.pinloom/pinloom.env` | Runtime configuration |
| `~/.pinloom/pinloom.log` | Server logs (including OTP emails when Resend is not configured) |
| `~/.pinloom/bin/pinloom` | CLI (`start`, `stop`, `restart`, `status`, `logs`, `url`, `env`, `upgrade`) |

---

## Option 2: Deploy to your own Cloudflare account

Prefer Cloudflare Workers, D1, R2, and KV at the edge? Requires **Node.js 22.12+**, **pnpm 12+**, and a free Cloudflare account.

```bash
git clone https://github.com/FALAK097/pinloom.git
cd pinloom
pnpm install
cf auth login
pnpm run self-host
```

The wizard creates D1, R2, and KV resources, writes `apps/web/cloudflare.config.ts` with `SELF_HOSTED="true"`, applies migrations, prompts for optional secrets (Google OAuth, Resend, Composio), and deploys the widget + Worker.

Manual Cloudflare setup is documented in [`apps/web/cloudflare.selfhost.example.ts`](apps/web/cloudflare.selfhost.example.ts).

---

## Agent Access on Self-Hosted Instances

Every self-hosted instance exposes the same agent surface as Pinloom Cloud:

- MCP: `POST http://localhost:3000/api/mcp` — Streamable HTTP, 23 tools, 3 resources, 3 prompts
- REST API: `/api/app/*` with `Authorization: Bearer plm_*`
- Discovery: `/agent-instructions.md`, `/openapi.json`, `/api/agent`, `/SKILL.md`, `/llms.txt`, `/llms-full.txt`, `/.well-known/mcp.json`
- Installer itself: `https://pinloom.morrowoodstudio.dev/install.sh`

Create a token in **Settings → Agent access** and use it everywhere.

---

## Local Development

```bash
cp apps/web/.dev.vars.example apps/web/.dev.vars
# Set SELF_HOSTED="true" in apps/web/.dev.vars if testing self-hosted mode
pnpm dev
```

In local dev without an `EMAIL` binding or `RESEND_API_KEY`, emails are logged to the terminal (`[pinloom-dev-email]`) and stored in D1 `email_logs` so you can test OTP signup, login, and password resets without external email quota.
