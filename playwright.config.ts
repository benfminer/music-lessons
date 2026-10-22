import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  use: { baseURL: 'http://localhost:5182', viewport: { width: 1280, height: 900 } },
  webServer: { command: 'npx vite --port 5182 --strictPort', port: 5182, reuseExistingServer: true },
})
