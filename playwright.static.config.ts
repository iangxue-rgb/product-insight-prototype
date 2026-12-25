import { defineConfig, devices } from '@playwright/test'

// Point DG_ADMIN_STATIC_DIR at a directory containing prototype/ (the generated dist).
export default defineConfig({
  testDir: './tests/static',
  use: { baseURL: 'http://127.0.0.1:4180', trace: 'on-first-retry' },
  webServer: {
    command: 'python3 -m http.server 4180 --bind 127.0.0.1',
    cwd: process.env.DG_ADMIN_STATIC_DIR,
    url: 'http://127.0.0.1:4180/prototype/',
    reuseExistingServer: false,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
