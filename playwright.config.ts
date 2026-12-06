/// <reference types="node" />
import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end and accessibility tests (plan 09 §8.4) against the production build.
 * Run `npm run build` first; `npm run e2e` then serves `dist/` with `vite preview`.
 */
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    locale: 'en-US',
    trace: 'off',
  },
  // portrait only (plan 09 §10.1)
  projects: [{ name: 'mobile', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
