import { defineConfig } from '@playwright/test';
import { existsSync } from 'node:fs';

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '{testDir}/../docs/loading-qa/baselines/{arg}{ext}',
  testMatch: '**/*.spec.ts',
  timeout: 90000,
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:3210',
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    launchOptions: existsSync(chrome) ? { executablePath: chrome } : undefined,
  },
  webServer: [
    { command: 'node e2e/fixture.cjs', url: 'http://127.0.0.1:3211', reuseExistingServer: false },
    {
      command: process.env.TEYO_E2E_PRODUCTION === '1'
        ? 'npm run start -- --hostname 127.0.0.1 --port 3210'
        : 'npm run dev -- --hostname 127.0.0.1 --port 3210',
      url: 'http://127.0.0.1:3210', reuseExistingServer: false, timeout: 120000,
      env: {
        TEYO_E2E: '1',
        NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:3211',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'fixture-anon-key',
        SUPABASE_SERVICE_ROLE_KEY: 'fixture-service-key',
      },
    },
  ],
});
