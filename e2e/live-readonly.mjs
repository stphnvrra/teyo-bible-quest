// Opt-in browser smoke test against a locally served app connected to Supabase.
// Supply one JSON line on stdin. Credentials are never saved or printed.
import { chromium } from '@playwright/test';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';

if (process.env.TEYO_LIVE_READONLY !== '1') throw new Error('Explicit live read-only opt-in required.');
const input = createInterface({ input: process.stdin, terminal: false });
const credentials = await new Promise(resolve => input.once('line', line => resolve(JSON.parse(line))));
input.close();
if (!credentials.username || !credentials.password) throw new Error('Credentials required.');

const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser = await chromium.launch(existsSync(chrome) ? { executablePath: chrome } : {});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('response', response => {
    if (response.url().startsWith('http://127.0.0.1:3220/api/') && response.status() >= 400) {
      failures.push(`${new URL(response.url()).pathname} returned ${response.status()}`);
    }
  });
  await page.goto('http://127.0.0.1:3220/login');
  await page.getByLabel('Username').fill(credentials.username);
  await page.getByLabel('Password', { exact: true }).fill(credentials.password);
  await page.getByRole('button', { name: 'Log In' }).click();
  await page.waitForURL('**/dashboard', { timeout: 30000 });
  const routes = [
    ['/dashboard', /Welcome back/i], ['/daily', /Daily Challenge/i],
    ['/history', /History/i], ['/leaderboard', /Leaderboard/i],
    ['/achievements', /Achievements/i], ['/settings', /Settings/i],
  ];
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, heading] of routes) {
      await page.goto(`http://127.0.0.1:3220${path}`);
      await page.getByRole('heading', { name: heading }).first().waitFor({ timeout: 30000 });
      if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
        failures.push(`${path} overflows at ${width}`);
      }
    }
  }
  if (failures.length) throw new Error(failures.join('; '));
  console.log('Live Supabase browser smoke passed: login and six read-only routes at three widths.');
} finally {
  // Closing the browser removes its local cookies without revoking other sessions.
  await browser.close();
}
