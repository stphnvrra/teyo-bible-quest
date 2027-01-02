import { test, expect, firefox, webkit, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';
import { launchFixture } from './launch-fixture';

const sizes = [
  { width: 360, height: 800 }, { width: 390, height: 844 },
  { width: 768, height: 1024 }, { width: 1024, height: 768 },
  { width: 1366, height: 768 }, { width: 1920, height: 1080 },
];
const kinds = ['full', 'dashboard', 'trivia', 'matching', 'leaderboard', 'profile', 'history', 'form', 'button'];

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth)).toBeLessThanOrEqual(1);
}

test('loading components fit all sizes and respect reduced motion', async ({ page }) => {
  test.setTimeout(180000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const kind of kinds) {
    await page.goto('/qa-loading?kind=' + kind);
    if (kind === 'button') await expect(page.getByRole('button', { name: 'Save progress' })).toBeDisabled();
    else await expect(page.getByRole('status')).toBeVisible();
    for (const size of sizes) {
      await page.setViewportSize(size);
      await noOverflow(page);
      const animated = await page.locator('[class*="spinner"], [class*="bone"]').evaluateAll(nodes =>
        nodes.map(n => getComputedStyle(n).animationName).filter(n => n !== 'none'));
      expect(animated).toEqual([]);
      if (process.env.TEYO_CAPTURE_LOADING_QA === '1' && [390, 768, 1366].includes(size.width)) {
        await mkdir('docs/loading-qa/screenshots', { recursive: true });
        await page.screenshot({ path: `docs/loading-qa/screenshots/${kind}-${size.width}.png`, animations: 'disabled', style: '[data-qa-control] { visibility: hidden !important }' });
      }
    }
    await page.getByRole('button', { name: 'Release loading state' }).click();
    await expect(page.getByRole('heading', { name: 'Quest ready' })).toBeVisible();
    await expect(page.getByRole('status')).toHaveCount(0);
  }
});

test('loading and loaded states have accessible semantics and keyboard controls', async ({ page }) => {
  await page.goto('/qa-loading?kind=full');
  await expect(page.getByRole('status')).toHaveText('Loading your quest…');
  const scan = await new AxeBuilder({ page }).analyze();
  expect(scan.violations).toEqual([]);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Release loading state' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Quest ready' })).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

const routes = [
  ['/dashboard', '/api/user', 'Preparing your quest…', 'Game Modes'],
  ['/quiz', '/api/quiz/preload', 'Preparing your questions…', 'Bible question 1'],
  ['/matching', '/api/matching/preload', 'Arranging your pairs…', 'Connect the related items'],
  ['/history', '/api/user/history', 'Loading history…', 'History'],
  ['/leaderboard', '/api/leaderboard', 'Loading rankings…', 'Leaderboard'],
  ['/achievements', '/api/user', 'Loading achievements…', 'Achievements'],
  ['/settings', '/api/user', 'Loading settings…', 'Settings'],
  ['/daily', '/api/user', 'Loading challenge status…', 'Daily Challenge'],
] as const;

for (const [path, endpoint, status, heading] of routes) {
  test(`${path} replaces its loading state when the request resolves`, async ({ context, page }) => {
    await launchFixture(context, page);
    let release!: () => void;
    const gate = new Promise<void>(resolve => { release = resolve; });
    await page.route(url => url.pathname === endpoint, async route => {
      await gate;
      await route.fallback();
    });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    try {
      await expect(page.getByRole('status').filter({ hasText: status }).first()).toBeAttached({ timeout: 30000 });
    } finally { release(); }
    await expect(page.getByRole('heading', { name: new RegExp(heading, 'i') }).first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByRole('status').filter({ hasText: status })).toHaveCount(0);
    if (process.env.TEYO_CAPTURE_LOADING_QA === '1' && path === '/dashboard') {
      for (const size of [sizes[1], sizes[2], sizes[4]]) {
        await page.setViewportSize(size);
        await page.screenshot({ path: `docs/loading-qa/screenshots/loaded-dashboard-${size.width}.png`, animations: 'disabled' });
      }
    }
    expect(errors).toEqual([]);
  });
}

test('failed game start can be retried and navigation away remains available', async ({ context, page }) => {
  await launchFixture(context, page);
  let fail = true;
  await page.route('**/api/quiz/preload', async route => {
    if (fail) return route.fulfill({ status: 503, json: { success: false, error: { message: 'Quest unavailable.' } } });
    return route.fallback();
  });
  await page.goto('/quiz');
  await expect(page.getByText('Quest unavailable.')).toBeVisible();
  fail = false;
  await page.getByRole('button', { name: /try again/i }).click();
  await expect(page.getByRole('heading', { name: 'Bible question 1' })).toBeVisible();
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Game Modes' })).toBeVisible();
});

test('navigation away from a pending request and back does not strand the page', async ({ context, page }) => {
  await launchFixture(context, page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/user', async route => { await gate; await route.fallback().catch(() => {}); });
  await page.goto('/dashboard', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('status').filter({ hasText: 'Preparing your quest…' }).first()).toBeAttached();
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Log In' })).toBeVisible();
  release();
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: 'Game Modes' })).toBeVisible();
});

// Baselines cover the shared components at representative breakpoints.
for (const kind of ['full', 'matching', 'history']) {
  for (const size of [sizes[1], sizes[2], sizes[4]]) {
    test(`visual baseline ${kind} at ${size.width}px`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.addInitScript(() => { Math.random = () => .25; });
      await page.goto('/qa-loading?kind=' + kind);
      await expect(page.getByRole('status')).toBeAttached();
      await page.addStyleTag({ content: '[data-qa-control] { visibility: hidden !important }' });
      await expect(page).toHaveScreenshot(`${kind}-${size.width}.png`, { animations: 'disabled', maxDiffPixelRatio: .01 });
    });
  }
}

for (const [name, engine] of [['firefox', firefox], ['webkit', webkit]] as const) {
  test(`${name} renders reduced-motion loading and releases it`, async () => {
    const browser = await engine.launch({ executablePath: engine.executablePath(), timeout: 30000 });
    try {
      const page = await browser.newPage({ baseURL: 'http://127.0.0.1:3210', reducedMotion: 'reduce' });
      await page.goto('/qa-loading?kind=full');
      await expect(page.getByRole('status')).toHaveText('Loading your quest…');
      const animation = await page.locator('[data-size=lg]').evaluate(el => getComputedStyle(el).animationName);
      expect(animation).toBe('none');
      await page.getByRole('button', { name: 'Release loading state' }).click();
      await expect(page.getByRole('heading', { name: 'Quest ready' })).toBeVisible();
    } finally { await browser.close(); }
  });
}
