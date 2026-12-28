# Security policy

Pinloom handles client feedback, screenshots and OAuth-connected destinations on websites we do not control. We take reports seriously.

## Supported versions

| Version | Supported |
|---|---|
| `main` (pre-1.0) | ✅ Security fixes land on `main` |
| Latest published widget | ✅ until 12 months after a major release |

## Reporting a vulnerability

**Please do not open a public GitHub issue for a vulnerability.**

Email **hello@morrowoodstudio.dev** with `[PINLOOM SECURITY]` in the subject, or use GitHub’s private “Report a vulnerability” (Security → Advisories) on the repository once it is published.

Include:

- affected component (landing site, API, widget, billing, integrations),
- a minimal reproduction or proof of concept,
- impact and the conditions required to exploit it,
- any suggested mitigation.

We aim to acknowledge within 2 business days and to give a remediation plan within 7 days. Please give us a reasonable window to ship a fix before public disclosure; we will credit researchers who want credit.

## In scope

- Public key / review token bypass: reading or mutating another project’s notes, links or settings.
- Cross-site scripting or HTML injection via note text, reviewer name, project metadata, URLs, or integration payloads.
- CSRF, origin-check bypass or CORS misconfiguration on ingest/checkout/auth routes.
- Billing entitlement bypass or Dodo webhook forgery/replay.
- Widget issues that leak host-page input values, cookies, tokens or data outside the documented capture scope.
- Dependency or CI supply-chain compromise in this repository.

## Out of scope

- Self-XSS or attacks requiring the victim to paste code into their console.
- Missing security headers with no demonstrated impact; best-practice hardening reports without a proof of concept.
- Denial of service by very high-volume traffic without a specific bypass.
- Reports against third-party sites (Pastel, Marker.io, etc.).
- Automated scanner output with no reproducible finding.

## Security design notes

- The public project key is submit-only. Review links are signed and revocable.
- The widget never reads input values, passwords, cookies, local storage or keystrokes; screenshots are opt-in and previewed before send.
- API inputs use strict schemas and size/length caps; output escapes client text.
- Dodo webhooks use raw-body Standard Webhooks signature verification and `webhook-id` idempotency receipts.
- Composio tool calls are allow-listed presets with destructive tools disabled; tokens stay at Composio.
- No secrets in the repository. Use `.dev.vars` / Cloudflare secrets.

See [docs/architecture.md](docs/architecture.md) for the full design and Phase 1 security checklist.
