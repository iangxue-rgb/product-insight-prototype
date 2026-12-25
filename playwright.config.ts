import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  expect: { timeout: 15000 },
  testMatch: ['smoke.spec.ts', 'prototype.spec.ts'],
  testIgnore: '**/static/**',
  use: {
    baseURL: 'http://127.0.0.1:4178',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'node_modules/.bin/vite --mode test',
    url: 'http://127.0.0.1:4178',
    reuseExistingServer: !process.env.CI,
    env: {
      VITE_DEV_PORT: '4178',
      VITE_ENABLE_MOCK: 'true',
      VITE_ENABLE_PERMISSIONS: 'true',
      VITE_ENABLE_SPACES: 'false',
      VITE_ROUTER_MODE: 'history',
    },
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
