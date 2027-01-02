import { expect, test } from '@playwright/test';
import { session, user } from './fixture.cjs';

test('mobile navigation and player header use consistent controls', async ({ context, page }) => {
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const data = path === '/api/user' ? {
      profile: { id: user.id, username: 'test_player', displayName: 'Test Player', avatarUrl: null },
      stats: { totalXp: 80, level: 1, currentStreak: 1, accuracy: 80 },
      levelProgress: { progressPercent: 80 }, recentActivity: { quizzes: [], matching: [] },
      achievements: [], dailyChallengeHistory: [],
    } : path === '/api/attempts' ? { modes: [], attempts: [] } : [];
    await route.fulfill({ json: { success: true, data } });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/dashboard');
  const logo = page.getByAltText('TEYO Bible Quest', { exact: true });
  await expect(logo).toBeVisible();
  const box = await logo.boundingBox();
  expect(Math.abs((box!.x + box!.width / 2) - 195)).toBeLessThan(20);
  await page.getByRole('button', { name: 'More' }).click();
  const dialog = page.getByRole('dialog', { name: 'Explore' });
  await expect(dialog.getByRole('button', { name: 'Log out' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close menu' }).click();
  await expect(dialog).not.toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(logo).toBeHidden();
});

test('login footer and game loading remain legible', async ({ context, page }) => {
  await page.goto('/login');
  await expect(page.getByRole('link', { name: 'Create an account' })).toBeVisible();
  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/quiz/preload', async route => {
    await gate;
    await route.fulfill({ status: 400, json: { success: false, error: { message: 'Test complete' } } });
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/quiz');
    const status = page.getByRole('status').filter({ hasText: 'Preparing your questions…' });
    await expect(status).toBeAttached();
    await expect(page.getByLabel('Loading game level')).toBeVisible();
    await expect(page.getByLabel('Bible Trivia, Level 1')).toHaveCount(0);
    await expect(page.locator('[aria-busy=true]')).toBeVisible();
    await expect.poll(() => page.locator('[data-play-frame]').evaluate(el => getComputedStyle(el, '::before').backgroundImage))
      .toContain('jerusalem-mobile-');
  } finally {
    release();
  }
});
