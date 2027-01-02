import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { publicImage } from '../src/lib/public-image';
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
test.use({ launchOptions: { args: ['--mute-audio'], ...(existsSync(chrome) ? { executablePath: chrome } : {}) } });

test('landing scene and community action work across screen sizes', async ({ page }) => {
  test.setTimeout(120000);
  for (const width of [390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const hero = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Begin Your Bible Quest' }) }).first();
    const art = hero.locator('img');
    await expect(art).toBeVisible();
    await expect.poll(() => art.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    await expect.poll(async () => new URL((await art.getAttribute('src'))!, 'http://localhost').searchParams.get('url'))
      .toBe(publicImage('/assets/landing/bible-quest-hero.webp'));
    if (width === 390) {
      const link = page.getByRole('link', { name: /View Leaderboard/ });
      await link.scrollIntoViewIfNeeded();
      const box = await link.boundingBox();
      expect(Math.abs(box!.x + box!.width / 2 - width / 2)).toBeLessThan(16);
    }
    if (process.env.TEYO_REWARD_SCREENSHOTS === '1') {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: '/tmp/teyo-landing-' + width + '.png', animations: 'disabled' });
    }
  }
});

test('introduction uses a white border', async ({ page }) => {
  await page.goto('/register');
  const card = page.getByRole('region', { name: 'Bible journey introduction' });
  await expect(card).toBeVisible();
  await expect(card).toHaveCSS('border-top-color', 'rgb(255, 255, 255)');
});

test('leaderboard uses transparent trophy artwork and white XP labels', async ({ context, page }) => {
  const { session, user } = await import('./fixture.cjs');
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/leaderboard') {
      const entries = [1, 2, 3, 4].map(rank => ({ rank, displayName: 'Player ' + rank, avatarUrl: null, totalXp: rank * 10, level: 1, isCurrentUser: false }));
      return route.fulfill({ json: { success: true, data: entries, meta: { total: 4, hasMore: false } } });
    }
    if (path === '/api/user') return route.fulfill({ json: { success: true, data: { profile: { id: user.id, avatarUrl: null } } } });
    return route.fulfill({ json: { success: false } });
  });
  await page.goto('/leaderboard');
  const art = page.locator('header img[alt=""]:visible');
  await expect.poll(async () => new URL((await art.getAttribute('src'))!, 'http://localhost').searchParams.get('url'))
    .toBe(publicImage('/assets/landing/leaderboard-trophy.webp'));
  const xp = page.getByText('40 XP', { exact: true });
  await expect(xp).toHaveCSS('color', 'rgb(255, 255, 255)');
});
