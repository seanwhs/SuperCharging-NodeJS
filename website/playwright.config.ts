import { defineConfig } from '@playwright/test';

// Must match the base the site was built with (see vite.config.ts).
const base = process.env.VITE_BASE ?? '/';
const url = `http://127.0.0.1:4173${base}`;

export default defineConfig({
  testDir: './e2e',
  timeout: 45000,
  expect: { timeout: 10000 },
  fullyParallel: true,
  retries: 1,
  reporter: [['list']],
  use: {
    baseURL: url,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --port 4173 --strictPort --host 127.0.0.1',
    url,
    reuseExistingServer: true,
    timeout: 60000,
  },
});
