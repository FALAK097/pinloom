import { defineConfig } from 'vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// PINLOOM_STATE_DIR lets the native install persist D1 / R2 / KV state on a volume.
const stateDir = process.env.PINLOOM_STATE_DIR || '.cloudflare/state'
const port = Number(process.env.PORT) || 3000

export default defineConfig({
  server: {
    port,
  },
  preview: {
    host: '0.0.0.0',
    port,
    allowedHosts: true,
  },
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    cloudflare({
      viteEnvironment: { name: 'ssr' },
      persistState: { path: stateDir },
      containers: false,
      inspectorPort: false,
    }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
})
