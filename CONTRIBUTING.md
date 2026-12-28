# Contributing to Pinloom

Thanks for being here. Pinloom is early; small, focused pull requests are the fastest way to get merged.

## Before you build

1. Open an issue for anything larger than a typo or one-file fix. Describe the client/studio problem first, then the proposed change.
2. Check the [roadmap](docs/roadmap.md) and [architecture](docs/architecture.md) to see whether the phase is already planned or explicitly out of scope.
3. For UI changes, include before/after screenshots at 1440px and 390px. We review in Ardia/Chromium.

## Local setup

```bash
pnpm install
pnpm dev
pnpm typecheck
pnpm build
```

Node 22.12+ and pnpm 12 are expected. Do not add Next.js or a server-side site proxy; the architecture is TanStack Start on Cloudflare Workers with an embeddable widget.

## Ground rules

- **Don’t fake proof.** No invented customer names, logos, ratings, user counts or performance numbers. If something is not shipped, say so.
- **The widget is a guest.** Any change to `packages/widget` must keep the initial bundle ≤15 kB gzip, use open Shadow DOM, avoid host-page DOM/CSS mutation and never collect input values, cookies or keystrokes.
- **No secrets in the repo.** Use `.dev.vars` / Cloudflare secrets; update `.dev.vars.example` when adding a variable.
- **Validate at boundaries.** Zod for every API/server route input; allowlist origins; cap body/text sizes; sanitize output; never interpolate note text into HTML, Slack mrkdwn or shell commands.
- **Composio is deterministic.** No LLM in the delivery path. Allow-list `(toolkit, tool slug)` pairs, disable destructive tools, keep `manageConnections: false`.
- **Dodo is server-side only.** Product IDs map to plan/interval on the server. Fulfilment comes from verified webhooks, never query params.
- **Accessibility matters.** Keyboard paths, visible focus, `aria-pressed`/tab semantics, 44px touch targets, reduced motion, no colour-only status signals.
- **Keep the stack boring.** TanStack Start + Vite + Tailwind v4 + Cloudflare. Discuss new dependencies in an issue; prefer small, maintained libraries.

## Pull request checklist

- [ ] The change is scoped to one problem and linked to an issue where one exists.
- [ ] `pnpm typecheck` and `pnpm build` pass.
- [ ] Tests added/updated for logic, API contracts or widget behavior as appropriate.
- [ ] Docs updated in the same PR (this README, `docs/*`, `/docs` route, env example) when behaviour or setup changes.
- [ ] UI change has screenshots at desktop and mobile, including keyboard/focus states.
- [ ] No secrets, note text or reviewer PII in logs, fixtures or analytics.
- [ ] No shipped-status claim was changed to “live” before the phase acceptance criteria pass.

## Commit messages

Conventional Commits are preferred: `feat(widget): ...`, `fix(api): ...`, `docs: ...`, `chore: ...`. Keep them imperative and specific.

## Reporting bugs

Open a GitHub issue with: what you expected, what happened, minimal reproduction, browser/device and whether it was the landing demo, hosted Cloud or self-hosted. For security issues, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## License

By contributing, you agree your contributions are licensed under the MIT License.
