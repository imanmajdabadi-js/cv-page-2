import { defineConfig, devices } from '@playwright/test';

const ci = !!process.env.CI;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: ci,
  retries: ci ? 2 : 0,
  reporter: [['html', { open: 'never' }], ['list']],
  use: { baseURL: 'http://localhost:3000', trace: 'on-first-retry' },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'webkit', use: { ...devices['iPhone 14'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
  ],
  webServer: {
    command: ci ? 'pnpm build && pnpm start' : 'pnpm dev',
    // CI serves a production build with no Resend key: CONTACT_E2E_MOCK enables the contact API's
    // mock mode (never honoured when VERCEL_ENV=production or when a key is set; see send.ts).
    env: ci
      ? { NEXT_PUBLIC_SITE_URL: 'http://localhost:3000', CONTACT_E2E_MOCK: '1', RESEND_API_KEY: '' }
      : {},
    url: 'http://localhost:3000',
    reuseExistingServer: !ci,
    timeout: 180_000,
  },
});
