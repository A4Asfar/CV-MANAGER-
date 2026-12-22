import { defineConfig } from '@playwright/test';

const port = process.env.E2E_PORT || '3990';
export default defineConfig({
  testDir: './tests',
  workers: 1, // tests share one server/database and run in order
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './global-setup.js',
  use: { baseURL: `http://localhost:${port}`, channel: process.env.PW_CHANNEL || undefined, trace: 'retain-on-failure', screenshot: 'only-on-failure', viewport: { width: 1440, height: 900 } },
  // The UI is served by the backend, so `npm run build` in frontend/ must have run first.
  webServer: { command: 'node start-server.mjs', url: `http://localhost:${port}/api/health`, reuseExistingServer: false, timeout: 30_000 }
});
