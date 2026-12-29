import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 55_000,
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:5174',
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    // Sin estas banderas Chrome sin ventana dibuja por CPU.
    launchOptions: { args: ['--enable-gpu', '--use-angle=gl', '--ignore-gpu-blocklist'] },
  },
  webServer: { command: 'npm run dev -- --port 5174 --strictPort', url: 'http://localhost:5174', reuseExistingServer: true },
})
