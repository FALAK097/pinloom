import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "pinloom",
		compatibilityDate: "2026-12-28",
		compatibilityFlags: [
			"nodejs_compat",
		],
		entrypoint: "@tanstack/react-start/server-entry",
		observability: {
			enabled: true,
		},
		env: {
			APP_URL: bindings.text("https://pinloom.dev"),
		},
	},
});
