import { test, expect, firefox, webkit, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { launchFixture } from './launch-fixture';

// Synthetic browser-only API responses keep screenshots and runs free of real player data.
const sizes = [
  { width: 360, height: 800 }, { width: 390, height: 844 },
  { width: 768, height: 1024 }, { width: 1024, height: 768 },
  { width: 1366, height: 768 }, { width: 1920, height: 1080 },
  { width: 320, height: 800 },
];
const routes = [
  ['/', 'Begin Your'], ['/login', 'Log In'], ['/register', 'Begin Your Bible Journey'],
  ['/dashboard', 'Game Modes'], ['/quiz', 'Bible question 1'],
  ['/matching', 'Connect the related items'], ['/daily', 'Daily Challenge'],
  ['/history', 'History'], ['/leaderboard', 'Leaderboard'],
  ['/achievements', 'Achievements'], ['/settings', 'Settings'],
] as const;

async function checkWidth(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const root = document.documentElement;
    return Math.max(root.scrollWidth, document.body.scrollWidth) - window.innerWidth;
  })).toBeLessThanOrEqual(1);
}

test('responsive route matrix fits mobile, tablet and desktop', async ({ context, page }, testInfo) => {
  test.setTimeout(300000);
  await launchFixture(context, page);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [path, heading] of routes) {
    await page.setViewportSize(sizes[0]);
    await page.goto(path);
    await expect(page.getByRole('heading', { name: new RegExp(heading, 'i') }).first()).toBeVisible({ timeout: 30000 });
    for (const size of sizes) {
      await page.setViewportSize(size);
      await checkWidth(page);
      if (['/', '/dashboard', '/quiz', '/matching'].includes(path) && [390, 768, 1366].includes(size.width)) {
        const name = `${path === '/' ? 'landing' : path.slice(1)}-${size.width}`;
        const screenshot = await page.screenshot({ animations: 'disabled' });
        await testInfo.attach(name, { body: screenshot, contentType: 'image/png' });
        if (process.env.TEYO_CAPTURE_LAUNCH_QA === '1') {
          await mkdir('docs/qa/screenshots', { recursive: true });
          await page.screenshot({ path: `docs/qa/screenshots/${name}.png`, animations: 'disabled' });
        }
      }
    }
  }
  expect(errors).toEqual([]);
});

for (const [name, engine] of [['firefox', firefox], ['webkit', webkit]] as const) {
  test(`${name}: navigation and game controls across viewport sizes`, async () => {
    test.setTimeout(180000);
    // The shared config may point Chromium at system Chrome. Override that
    // executable for these engines so Firefox and WebKit launch their own binaries.
    const browser = await engine.launch({ executablePath: engine.executablePath(), timeout: 30000 });
    try {
      const context = await browser.newContext({ baseURL: 'http://127.0.0.1:3210', reducedMotion: 'reduce', serviceWorkers: 'block' });
      const page = await context.newPage();
      const diagnostics: string[] = [];
      page.on('requestfailed', request => diagnostics.push(request.method() + ' ' + new URL(request.url()).pathname + ': ' + request.failure()?.errorText));
      page.on('response', response => { if (response.status() >= 400) diagnostics.push(response.status() + ' ' + new URL(response.url()).pathname); });
      page.on('pageerror', error => diagnostics.push(error.message));
      await launchFixture(context, page);
      for (const [path, heading] of routes.filter(([path]) => ['/', '/dashboard', '/quiz', '/matching'].includes(path))) {
        await page.goto(path);
        try {
          await expect(page.getByRole('heading', { name: new RegExp(heading, 'i') }).first()).toBeVisible({ timeout: 30000 });
        } catch (error) {
          throw new Error(path + ': ' + String(error) + '\n' + diagnostics.join('\n'));
        }
        for (const size of [sizes[0], sizes[2], sizes[4]]) {
          await page.setViewportSize(size);
          await checkWidth(page);
        }
      }
      await context.close();
    } finally {
      await browser.close();
    }
  });
}
