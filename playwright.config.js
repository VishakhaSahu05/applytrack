import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests run the real stack: Express on an in-memory MongoDB (seeded
 * with the demo account) plus the Vite dev server, driven by the locally
 * installed Google Chrome (no browser download needed).
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.spec.js',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'npm run dev:memory -w server',
      url: 'http://localhost:5050/api/health',
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npm run dev -w client',
      url: 'http://localhost:5173',
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
});
