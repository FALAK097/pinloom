// Example Cloudflare configuration for self-hosting Pinloom (MIT, all Pro features unlocked).
// Copy to apps/web/cloudflare.config.ts and fill in your Worker name, domain, and resource IDs.
// Or run `pnpm run self-host` from the repo root for an interactive guided setup.

import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "pinloom-selfhosted",
		compatibilityDate: "2026-12-28",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./src/worker.ts",
		domains: ["feedback.yourdomain.com"],
		workersDev: false,
		previewUrls: false,
		observability: {
			enabled: true,
		},
		triggers: [triggers.scheduled({ schedule: "0 * * * *" })],
		env: {
			APP_URL: bindings.text("https://feedback.yourdomain.com"),
			// Unlocks every Pro feature with no billing paywall.
			SELF_HOSTED: bindings.text("true"),
			// Replace with an address on your verified Cloudflare Email Service or Resend domain.
			EMAIL_FROM: bindings.text("pinloom@yourdomain.com"),
			EMAIL_FROM_NAME: bindings.text("Pinloom"),
			DB: bindings.d1({
				name: "pinloom-db",
				id: "<YOUR_D1_DATABASE_ID>",
			}),
			FILES: bindings.r2({ name: "pinloom-screenshots" }),
			CACHE: bindings.kv({ id: "<YOUR_KV_NAMESPACE_ID>" }),
			EMAIL: bindings.sendEmail(),
		},
	},
});
