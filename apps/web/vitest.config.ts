import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    alias: {
      'cloudflare:workers': resolve(import.meta.dirname, 'src/server/__tests__/mock-cf-workers.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    // Route files such as integrations.$id.test.ts are URLs (/test), not test suites.
    exclude: ['src/routes/**'],
  },
})
