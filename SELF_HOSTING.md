# Self-Hosting Pinloom (Free Forever · MIT)

Pinloom is 100% open source under the **MIT License**. When you set `SELF_HOSTED="true"`, **every Pro feature is unlocked with no billing paywall, license key, or seat limit**:

- Unlimited client websites & review links
- Unlimited notes & automatic page screenshots (stored in your private R2 bucket)
- Unlimited team members & shared studio inbox
- Direct Email, Slack, Google Chat & Composio OAuth integrations
- Markdown fix packets & remote Streamable HTTP MCP server (`/api/mcp`)
- Badge removal enabled

> Prefer managed hosting? Pinloom Cloud Pro is **$10/month** or **$70/year** (with a **7-day full refund policy** from payment) and handles updates, backups, and support for you.

---

## Option 1: One-Command Setup Wizard (Recommended)

Requires **Node.js 22.12+**, **pnpm 12+**, and a free Cloudflare account.

```bash
git clone https://github.com/FALAK097/pinloom.git
cd pinloom
pnpm install
cf auth login
pnpm run self-host
```

The wizard will:
1. Create (or attach) your Cloudflare **D1** database, **R2** bucket, and **KV** namespace
2. Write `apps/web/cloudflare.config.ts` with `SELF_HOSTED="true"` and Cloudflare Email Service binding
3. Apply SQL migrations `0001`–`0006`
4. Prompt for optional secrets (Google OAuth, Resend fallback, Composio, unsubscribe signing secret)
5. Build the widget + Worker and deploy via `cf deploy --prebuilt`

---

## Option 2: Manual Setup with `cf` CLI

### 1. Provision Cloudflare resources

```bash
cf auth login
cf d1 databases create --name pinloom-db
cf r2 buckets create --name pinloom-screenshots
cf kv namespaces create --title pinloom-cache
```

### 2. Configure `apps/web/cloudflare.config.ts`

```bash
cp apps/web/cloudflare.selfhost.example.ts apps/web/cloudflare.config.ts
```

Fill in:
- `name`: your Worker name
- `domains`: your custom domain (e.g. `feedback.yourdomain.com`)
- `APP_URL`: `https://feedback.yourdomain.com`
- `SELF_HOSTED`: `"true"`
- `EMAIL_FROM`: sender on your verified Cloudflare Email Service or Resend domain
- `DB.id`: your D1 database UUID
- `FILES.name`: your R2 bucket name
- `CACHE.id`: your KV namespace ID

### 3. Apply D1 migrations

```bash
cd apps/web
cf d1 migrations apply <YOUR_D1_DATABASE_ID> --dir ./migrations
```

### 4. Configure email delivery & auth secrets

Email OTP verification, password reset codes, welcome emails, team invites, and the 3-step onboarding drip work out of the box with either:

- **Cloudflare Email Service** (recommended — zero extra vendor): enable Email Sending on your Cloudflare zone and keep `EMAIL: bindings.sendEmail()` in `cloudflare.config.ts`.
- **Resend fallback**: set `RESEND_API_KEY` and `EMAIL_FROM` as Worker secrets.

Optional secrets:

```bash
cf workers secrets update GOOGLE_CLIENT_ID --worker pinloom
cf workers secrets update GOOGLE_CLIENT_SECRET --worker pinloom
cf workers secrets update UNSUBSCRIBE_SECRET --worker pinloom
cf workers secrets update COMPOSIO_API_KEY --worker pinloom
# Only if using Resend instead of Cloudflare Email Service:
cf workers secrets update RESEND_API_KEY --worker pinloom
```

If enabling Google OAuth, add this authorized redirect URI in Google Cloud Console:
- `https://<your-domain>/api/auth/google/callback`

### 5. Build and deploy

```bash
cd ../..
pnpm deploy
```

---

## Upgrading

```bash
git pull origin main
pnpm install
cd apps/web && cf d1 migrations apply <YOUR_D1_DATABASE_ID> --dir ./migrations
cd ../.. && pnpm deploy
```

## Local Development

```bash
cp apps/web/.dev.vars.example apps/web/.dev.vars
# Set SELF_HOSTED="true" in apps/web/.dev.vars if testing self-hosted mode
pnpm dev
```

In local dev without a remote `EMAIL` binding or `RESEND_API_KEY`, emails are logged to the terminal (`[pinloom-dev-email]`) and stored in D1 `email_logs` so you can test OTP signup, login, and password resets without external email quota.
