import { defineConfig } from 'vitest/config'

const sandbox = process.env.SANDBOX_TESTS === '1'

export default defineConfig({
  test: {
    include: sandbox ? ['tests/**/*.sandbox.test.ts'] : ['tests/**/*.test.ts'],
    exclude: sandbox ? [] : ['tests/**/*.sandbox.test.ts', 'node_modules/**'],
    testTimeout: sandbox ? 60_000 : 20_000,
    hookTimeout: 60_000,
    maxConcurrency: 6,
  },
})
