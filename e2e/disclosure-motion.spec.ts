import { test, expect } from '@playwright/test';
import { session, user } from './fixture.cjs';

test('mobile navigation and the Explore dialog open and close with motion', async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.click();
  await expect(page.locator('#landing-menu')).toHaveAttribute('data-open', 'true');
  await expect(page.locator('#landing-menu')).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.locator('#landing-menu')).toHaveAttribute('inert', '');
  await expect(page.locator('#landing-menu')).toHaveCSS('opacity', '0');

  await context.addCookies([{ name: 'sb-127-auth-token', value: 'base64-' + Buffer.from(JSON.stringify(session())).toString('base64url'), url: 'http://127.0.0.1:3210' }]);
  await page.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname;
    if (path.startsWith('/api/auth/')) return route.continue();
    const data = path === '/api/user' ? {
      profile: { id: user.id, username: 'test_player', displayName: 'Test Player', avatarUrl: null, createdAt: user.created_at },
      stats: { totalXp: 0, level: 1, currentStreak: 0, longestStreak: 0, totalQuizzes: 0, totalCorrect: 0, totalQuestions: 0, accuracy: 0 },
      levelProgress: { currentLevel: 1, currentXp: 0, xpForNextLevel: 100, xpProgressInLevel: 0, progressPercent: 0 },
      recentActivity: { quizzes: [], matching: [] }, achievements: [],
    } : path === '/api/attempts' ? { modes: [], attempts: [], lastCompletedMode: null } : [];
    return route.fulfill({ json: { success: true, data } });
  });
  await page.goto('/dashboard');
  await expect(page.getByRole('heading', { name: /Welcome back, Test Player/ })).toBeVisible();
  await page.getByRole('button', { name: 'More' }).click();
  const dialog = page.getByRole('dialog', { name: 'Explore' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('opacity', '1');
  await dialog.getByRole('button', { name: 'Close menu' }).click();
  await expect(page.locator('.ui-more-dialog')).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'More' }).click();
  await expect(dialog).toHaveCSS('transition-duration', '0s');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ui-more-dialog')).toBeHidden();
});
