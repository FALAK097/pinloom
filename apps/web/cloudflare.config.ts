import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "pinloom",
		compatibilityDate: "2026-12-28",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "@tanstack/react-start/server-entry",
		domains: ["pinloom.morrowoodstudio.dev"],
		workersDev: false,
		previewUrls: false,
		observability: {
			enabled: true,
		},
		env: {
			APP_URL: bindings.text("https://pinloom.morrowoodstudio.dev"),
			DB: bindings.d1({
				name: "pinloom-db",
				id: "6daf8c8a-49b5-4315-b45f-2015026e7773",
			}),
			FILES: bindings.r2({ name: "pinloom-screenshots" }),
			CACHE: bindings.kv({ id: "7008a1010d44470fac5fdc4b36de5c05" }),
		},
	},
});
