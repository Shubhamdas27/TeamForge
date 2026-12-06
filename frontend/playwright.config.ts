import { defineConfig, devices } from '@playwright/test';

// Ensure local E2E loopback requests go directly to Vite rather than an upstream HTTP proxy
const existingNoProxy = process.env['NO_PROXY'] ?? process.env['no_proxy'] ?? '';
const mergedNoProxy = [existingNoProxy, '127.0.0.1', 'localhost']
  .filter((entry) => entry.length > 0)
  .join(',');
process.env['NO_PROXY'] = mergedNoProxy;
process.env['no_proxy'] = mergedNoProxy;

export default defineConfig({
  testDir: './e2e',
  timeout: 60000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 2 : 0,
  workers: 1,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4179',
    trace: 'on-first-retry',
    launchOptions: {
      args: ['--proxy-bypass-list=127.0.0.1;localhost'],
    },
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command:
      'node node_modules/vite/bin/vite.js --port 4179 --host 127.0.0.1 --strictPort --mode e2e',
    url: 'http://127.0.0.1:4179',
    reuseExistingServer: false,
    timeout: 60000,
    env: {
      VITE_CLERK_PUBLISHABLE_KEY: '',
      NO_PROXY: mergedNoProxy,
      no_proxy: mergedNoProxy,
    },
  },
});
