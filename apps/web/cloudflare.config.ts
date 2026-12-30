import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "pinloom",
		compatibilityDate: "2026-12-28",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "./src/worker.ts",
		domains: ["pinloom.morrowoodstudio.dev"],
		workersDev: false,
		previewUrls: false,
		observability: {
			enabled: true,
		},
		triggers: [triggers.scheduled({ schedule: "0 * * * *" })],
		env: {
			APP_URL: bindings.text("https://pinloom.morrowoodstudio.dev"),
			EMAIL_FROM: bindings.text("pinloom@morrowoodstudio.dev"),
			EMAIL_FROM_NAME: bindings.text("Pinloom"),
			SELF_HOSTED: bindings.text("false"),
			DB: bindings.d1({
				name: "pinloom-db",
				id: "6daf8c8a-49b5-4315-b45f-2015026e7773",
			}),
			FILES: bindings.r2({ name: "pinloom-screenshots" }),
			CACHE: bindings.kv({ id: "7008a1010d44470fac5fdc4b36de5c05" }),
			EMAIL: bindings.sendEmail(),
		},
	},
});
